import type ts from 'typescript';
import type * as GraphQLSPAPI from '@0no-co/graphqlsp/api';

import type { CandidateTS } from '../turbo/scan';
import { hasGraphQLDocumentCandidate } from '../turbo/scan';
import type { RawScanDocument, ScanWarning } from './types';

/** What scanning a file needs from a TypeScript project.
 *
 * @remarks
 * This runs on the TypeScript 5/6 compiler API (`./thread`) as well as on the
 * TypeScript 7.1 API (`./ts7`), so the `typescript` namespace and GraphQLSP's
 * functions are passed in rather than imported.
 */
export interface ScanContext {
  ts: CandidateTS & Pick<typeof ts, 'isImportDeclaration' | 'isStringLiteral'>;
  /** The GraphQLSP host (or `PluginCreateInfo`) the API functions take. */
  info: any;
  graphqlsp: Pick<typeof GraphQLSPAPI, 'findAllCallExpressions'>;
  schemaNames: Set<string | null>;
  getSourcePosition(
    sourceFile: ts.SourceFile,
    position: number
  ): { fileName: string; line: number; col: number };
  /** Resolves an import of `fromPath` to the imported file's path. */
  resolveModulePath(
    importSpecifier: string,
    fromPath: string,
    node: ts.StringLiteral
  ): string | undefined;
}

export interface ScanFileResult {
  filePath: string;
  documents: RawScanDocument[];
  imports: string[];
  warnings: ScanWarning[];
}

export function shouldScanFile(fileName: string): boolean {
  if (fileName.endsWith('.d.ts') || fileName.endsWith('.d.mts') || fileName.endsWith('.d.cts')) {
    return false;
  }
  return !/(^|[/\\])node_modules([/\\]|$)/.test(fileName);
}

function collectModuleImports(ctx: ScanContext, sourceFile: ts.SourceFile): string[] {
  const { ts } = ctx;
  const imports: string[] = [];
  for (const node of sourceFile.statements) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const resolved = ctx.resolveModulePath(
        node.moduleSpecifier.text,
        sourceFile.fileName,
        node.moduleSpecifier
      );
      if (resolved && shouldScanFile(resolved)) imports.push(resolved);
    }
  }
  return imports;
}

/** Collects a source file's documents and imports. */
export function scanSourceFile(ctx: ScanContext, sourceFile: ts.SourceFile): ScanFileResult {
  const { ts } = ctx;
  let filePath = sourceFile.fileName;
  const documents: RawScanDocument[] = [];
  const warnings: ScanWarning[] = [];

  // The full import graph is emitted for every project file (not just those
  // with documents), so the analysis layer can compute reachability.
  const imports = collectModuleImports(ctx, sourceFile);

  if (!hasGraphQLDocumentCandidate(sourceFile, ts)) {
    return { filePath, documents, imports, warnings };
  }

  const calls = ctx.graphqlsp.findAllCallExpressions(sourceFile, ctx.info, {
    searchExternal: false,
    collectFragments: false,
  }).nodes;

  for (const call of calls) {
    // NOTE: Documents with interpolations (template expressions) have no static text
    if (!ts.isStringLiteralLike(call.node)) continue;
    const callExpression = call.node.parent;
    if (!ts.isCallExpression(callExpression)) continue;

    const position = ctx.getSourcePosition(sourceFile, callExpression.getStart());
    filePath = position.fileName;

    if (!ctx.schemaNames.has(call.schema)) {
      warnings.push({
        message: call.schema
          ? `The '${call.schema}' schema is not in the configuration but was referenced by a document.`
          : ctx.schemaNames.size > 1
            ? 'The document is not for a known schema. Have you re-generated the output file?'
            : 'Multiple schemas are configured, but the document is not for a specific schema.',
        file: position.fileName,
        line: position.line,
        col: position.col,
      });
      continue;
    }

    documents.push({
      schemaName: call.schema,
      document: call.node.text,
      filePath: position.fileName,
      line: position.line,
      col: position.col,
    });
  }

  return { filePath, documents, imports, warnings };
}
