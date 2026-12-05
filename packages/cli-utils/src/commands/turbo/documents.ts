import type ts from 'typescript';

type TypeScript = typeof import('typescript');
import * as path from 'node:path';
import type { GraphQLSPConfig } from '@gql.tada/internal';
import type * as GraphQLSPAPI from '@0no-co/graphqlsp/api';

import type { TurboWarning, TurboDocument, GraphQLSourceImport } from './types';
import type { CachedTurboDocuments } from './cache';
import type { DocumentHasher, TurboChecker, TurboTS } from './hash';
import { getBuilderFlags } from './hash';
import { serializeDocumentType } from './input';
import type { CandidateTS } from './scan';
import { hasGraphQLDocumentCandidate } from './scan';

/** The `typescript` namespace values the turbo core uses. */
export type TurboCoreTS = TurboTS &
  CandidateTS &
  Pick<typeof ts, 'isIdentifier' | 'isPropertyAccessExpression' | 'isImportDeclaration'>;

/** Resolves an import's module specifier to the imported file's path. */
export type ResolveImport = (
  importSpecifier: string,
  fromPath: string,
  node: ts.StringLiteral
) => string | undefined;

/** What turbo needs from a TypeScript project, per file.
 *
 * @remarks
 * This runs on the TypeScript 5/6 compiler API (`./thread`) as well as on the
 * TypeScript 7.1 API (`./ts7`), so the `typescript` namespace and GraphQLSP's
 * functions are passed in rather than imported.
 */
export interface TurboContext {
  ts: TurboCoreTS;
  /** The GraphQLSP host (or `PluginCreateInfo`) the API functions take. */
  info: any;
  graphqlsp: Pick<typeof GraphQLSPAPI, 'findAllCallExpressions'>;
  readonly checker: TurboChecker;
  schemaNames: Set<string | null>;
  documentHasher: DocumentHasher;
  getCachedDocuments(schemaName: string | null): CachedTurboDocuments;
  getSourcePosition(
    sourceFile: ts.SourceFile,
    position: number
  ): { fileName: string; line: number; col: number };
  resolveImport: ResolveImport;
  /** Called with the file each document's `graphql()` function is imported from. */
  onGraphQLSource(graphqlSourcePath: string, schemaName: string | null): void;
}

export interface TurboFileResult {
  filePath: string;
  documents: TurboDocument[];
  warnings: TurboWarning[];
}

/** Collects the documents of a source file, with their types. */
export function collectTurboDocuments(
  ctx: TurboContext,
  sourceFile: ts.SourceFile,
  traces: Map<string, string | undefined>
): TurboFileResult {
  const { ts } = ctx;
  let filePath = sourceFile.fileName;
  const documents: TurboDocument[] = [];
  const warnings: TurboWarning[] = [];

  if (!hasGraphQLDocumentCandidate(sourceFile, ts)) {
    return { filePath, documents, warnings };
  }

  // NOTE: Turbo only consumes the discovered call nodes, so fragment definitions
  // aren't collected and external fragment documents aren't searched for
  const calls = ctx.graphqlsp.findAllCallExpressions(sourceFile, ctx.info, {
    searchExternal: false,
    collectFragments: false,
  }).nodes;
  for (const call of calls) {
    // NOTE: Documents with interpolations (template expressions) have no static text to cache
    if (!ts.isStringLiteralLike(call.node)) continue;
    const callExpression = call.node.parent;
    if (!ts.isCallExpression(callExpression)) {
      continue;
    }

    const position = ctx.getSourcePosition(sourceFile, callExpression.getStart());
    filePath = position.fileName;
    if (!ctx.schemaNames.has(call.schema)) {
      warnings.push({
        message: call.schema
          ? `The '${call.schema}' schema is not in the configuration but was referenced by document.`
          : ctx.schemaNames.size > 1
            ? 'The document is not for a known schema. Have you re-generated the output file?'
            : 'Multiple schemas are configured, but the document is not for a specific schema.',
        file: position.fileName,
        line: position.line,
        col: position.col,
      });
      continue;
    }

    const graphqlSourcePath = traceCallToImportSource(ctx, callExpression, sourceFile, traces);
    if (graphqlSourcePath) ctx.onGraphQLSource(graphqlSourcePath, call.schema);

    const argumentKey = JSON.stringify(call.node.text);

    const documentHash = ctx.documentHasher.hashCallExpression(callExpression, call.schema);
    const cachedDocument =
      documentHash.hashable && documentHash.documentHash
        ? ctx.getCachedDocuments(call.schema).get(argumentKey)
        : undefined;

    let documentType: string;
    let inputTypes: Record<string, string> | undefined;
    let isCached = false;
    if (cachedDocument && cachedDocument.documentHash === documentHash.documentHash) {
      documentType = cachedDocument.documentType;
      inputTypes = cachedDocument.inputTypes;
      isCached = true;
    } else {
      const { checker } = ctx;
      const returnType = checker.getTypeAtLocation(callExpression);
      // NOTE: `returnType.symbol` is incorrectly typed and is in fact
      // optional and not always present
      if (!returnType.symbol || returnType.symbol.getEscapedName() !== 'TadaDocumentNode') {
        warnings.push({
          message:
            `The discovered document is not of type "TadaDocumentNode".\n` +
            'If this is unexpected, please file an issue describing your case.',
          file: position.fileName,
          line: position.line,
          col: position.col,
        });
        continue;
      }

      const serialized = serializeDocumentType(
        ts,
        checker,
        callExpression,
        call.node.text,
        returnType,
        getBuilderFlags(ts)
      );
      documentType = serialized.documentType;
      inputTypes = serialized.inputTypes;
    }

    documents.push({
      schemaName: call.schema,
      argumentKey,
      documentType,
      documentHash: documentHash.documentHash,
      isCached,
      inputTypes,
    });
  }

  return { filePath, documents, warnings };
}

/** Finds the file a document's `graphql()` function is imported from. */
function traceCallToImportSource(
  ctx: TurboContext,
  callExpression: ts.CallExpression,
  sourceFile: ts.SourceFile,
  traces: Map<string, string | undefined>
): string | undefined {
  const { ts } = ctx;
  const expression = callExpression.expression;

  let identifier: ts.Identifier | undefined;
  if (ts.isIdentifier(expression)) {
    identifier = expression;
  } else if (ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.expression)) {
    identifier = expression.expression;
  }

  if (!identifier) return undefined;

  // NOTE: All calls of the same identifier in a file resolve to the same import
  // source, so the resolution is cached per file and identifier name
  const traceKey = `${sourceFile.fileName}\0${identifier.text}`;
  if (traces.has(traceKey)) return traces.get(traceKey);

  let result: string | undefined;
  const symbol = ctx.checker.getSymbolAtLocation(identifier);
  if (symbol && symbol.declarations) {
    for (const declaration of symbol.declarations) {
      const importDeclaration = findImportDeclaration(ts, declaration);
      if (importDeclaration && ts.isStringLiteral(importDeclaration.moduleSpecifier)) {
        const moduleSpecifier = importDeclaration.moduleSpecifier;
        result = ctx.resolveImport(moduleSpecifier.text, sourceFile.fileName, moduleSpecifier);
        break;
      }
    }
  }

  traces.set(traceKey, result);
  return result;
}

function findImportDeclaration(
  ts: Pick<TypeScript, 'isImportDeclaration'>,
  node: ts.Node
): ts.ImportDeclaration | undefined {
  let current: ts.Node | undefined = node;
  while (current) {
    if (ts.isImportDeclaration(current)) return current;
    current = current.parent;
  }
  return undefined;
}

export interface CollectImportsParams {
  ts: Pick<TypeScript, 'isImportDeclaration' | 'isStringLiteral'>;
  pluginConfig: GraphQLSPConfig;
  resolveImport: ResolveImport;
  rootPath: string;
  turboOutputPath?: string;
  shouldTreatImportsAsNodeNext?: boolean;
}

/** Collects the imports of the file a `graphql()` function is defined in, for the turbo cache. */
export function collectImports(
  params: CollectImportsParams,
  sourceFile: ts.SourceFile
): GraphQLSourceImport[] {
  const { ts, turboOutputPath } = params;
  const imports: GraphQLSourceImport[] = [];
  const tadaImportPaths = getTadaOutputPaths(params.pluginConfig, params.rootPath);

  // NOTE: Import declarations may only appear as top-level statements
  for (const node of sourceFile.statements) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const specifier = node.moduleSpecifier.text;
      const resolved = params.resolveImport(specifier, sourceFile.fileName, node.moduleSpecifier);
      if (isTadaImport(specifier, sourceFile.fileName, tadaImportPaths, resolved)) continue;

      const importClause = node.getFullText().trim();
      if (turboOutputPath) {
        // Adjust the import specifier to point to the turbo output path
        let adjustedSpecifier = toTurboSpecifier(
          specifier,
          sourceFile.fileName,
          turboOutputPath,
          resolved
        );

        if (params.shouldTreatImportsAsNodeNext) {
          if (adjustedSpecifier.endsWith('.ts') || adjustedSpecifier.endsWith('.tsx')) {
            adjustedSpecifier = adjustedSpecifier.replace(/\.ts$/, '.js').replace(/\.tsx$/, '.js');
          }
        } else {
          adjustedSpecifier = adjustedSpecifier.replace(/\.ts$/, '').replace(/\.tsx$/, '');
        }

        if (adjustedSpecifier && !adjustedSpecifier.includes('gql.tada')) {
          imports.push({
            specifier: adjustedSpecifier,
            importClause: importClause.replace(specifier, adjustedSpecifier),
          });
        }
      } else {
        imports.push({ specifier, importClause });
      }
    }
  }

  return imports;
}

/** Rewrites a relative import of `fromPath` so it can be written to `toPath`. */
export function toTurboSpecifier(
  importSpecifier: string,
  fromPath: string,
  toPath: string,
  resolvedFileName: string | undefined
): string {
  // For absolute imports (including path-mapped ones), keep them as-is
  if (!importSpecifier.startsWith('.')) return importSpecifier;
  // Fall back to simple path resolution if TypeScript's resolution failed
  const target = resolvedFileName || path.resolve(path.dirname(fromPath), importSpecifier);
  let relativePath = path.relative(path.dirname(toPath), target);
  if (!relativePath.startsWith('.')) relativePath = './' + relativePath;
  // Convert Windows backslashes to forward slashes for imports
  return relativePath.replace(/\\/g, '/');
}

function getTadaOutputPaths(pluginConfig: GraphQLSPConfig, rootPath: string): string[] {
  const paths: string[] = [];
  if ('schema' in pluginConfig && pluginConfig.tadaOutputLocation) {
    paths.push(path.resolve(rootPath, pluginConfig.tadaOutputLocation));
  } else if ('schemas' in pluginConfig) {
    for (const schemaConfig of pluginConfig.schemas) {
      if (schemaConfig.tadaOutputLocation) {
        paths.push(path.resolve(rootPath, schemaConfig.tadaOutputLocation));
      }
    }
  }
  return paths;
}

function isTadaImport(
  importSpecifier: string,
  sourceFilePath: string,
  tadaOutputLocationPaths: string[],
  resolvedImportPath: string | undefined
): boolean {
  if (resolvedImportPath) {
    return tadaOutputLocationPaths.some(
      (tadaOutputLocationPath) => resolvedImportPath === tadaOutputLocationPath
    );
  }

  if (importSpecifier.startsWith('.')) {
    const absoluteImportPath = path.resolve(path.dirname(sourceFilePath), importSpecifier);
    return tadaOutputLocationPaths.some((tadaOutputLocationPath) => {
      return absoluteImportPath === tadaOutputLocationPath;
    });
  }

  return tadaOutputLocationPaths.some(
    (tadaPath) => importSpecifier === tadaPath || importSpecifier.startsWith(tadaPath + '/')
  );
}
