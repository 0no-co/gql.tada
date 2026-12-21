import type ts from 'typescript';
import { Kind, parse, print } from '@0no-co/graphql.web';
import type { FragmentDefinitionNode } from '@0no-co/graphql.web';
import type * as GraphQLSPAPI from '@0no-co/graphqlsp/api';

import type { PersistedWarning, PersistedDocument } from './types';

/** What collecting a file's persisted documents needs from a TypeScript project.
 *
 * @remarks
 * This runs on the TypeScript 5/6 compiler API (`./thread`) as well as on the
 * TypeScript 7.1 API (`./ts7`), so the `typescript` namespace and GraphQLSP's
 * functions are passed in rather than imported.
 */
export interface PersistedContext {
  ts: Pick<
    typeof ts,
    | 'isStringLiteral'
    | 'isCallExpression'
    | 'isIdentifier'
    | 'isTypeQueryNode'
    | 'isNoSubstitutionTemplateLiteral'
    | 'isArrayLiteralExpression'
  >;
  /** The GraphQLSP host (or `PluginCreateInfo`) the API functions take. */
  info: any;
  graphqlsp: Pick<
    typeof GraphQLSPAPI,
    | 'findAllPersistedCallExpressions'
    | 'getDocumentReferenceFromTypeQuery'
    | 'getDocumentReferenceFromDocumentNode'
    | 'unrollTadaFragments'
  >;
  schemaNames: Set<string | null>;
  disableNormalization: boolean;
  getSourcePosition(
    sourceFile: ts.SourceFile,
    position: number
  ): { fileName: string; line: number; col: number };
}

export interface PersistedFileResult {
  filePath: string;
  documents: PersistedDocument[];
  warnings: PersistedWarning[];
}

/** Collects the `graphql.persisted()` documents of a source file. */
export function collectPersistedDocuments(
  ctx: PersistedContext,
  sourceFile: ts.SourceFile
): PersistedFileResult {
  const { ts, info, graphqlsp } = ctx;
  let filePath = sourceFile.fileName;
  const documents: PersistedDocument[] = [];
  const warnings: PersistedWarning[] = [];

  const calls = graphqlsp.findAllPersistedCallExpressions(sourceFile, info);
  for (const call of calls) {
    const position = ctx.getSourcePosition(sourceFile, call.node.getStart());
    filePath = position.fileName;

    if (!ctx.schemaNames.has(call.schema)) {
      warnings.push({
        message: call.schema
          ? `The '${call.schema}' schema is not in the configuration but was referenced by "graphql.persisted".`
          : ctx.schemaNames.size > 1
            ? 'The document is not for a known schema. Have you re-generated the output file?'
            : 'Multiple schemas are configured, but the document is not for a specific schema.',
        file: position.fileName,
        line: position.line,
        col: position.col,
      });
      continue;
    }

    const hashArg = call.node.arguments[0];
    const docArg = call.node.arguments[1];
    const typeQuery = call.node.typeArguments && call.node.typeArguments[0];
    if (!hashArg || !ts.isStringLiteral(hashArg)) {
      warnings.push({
        message: '"graphql.persisted" must be called with a string literal as the first argument.',
        file: position.fileName,
        line: position.line,
        col: position.col,
      });
      continue;
    } else if (!docArg && !typeQuery) {
      warnings.push({
        message:
          '"graphql.persisted" is missing a document.\n' +
          'This may be passed as a generic such as `graphql.persisted<typeof document>` or as the second argument.',
        file: position.fileName,
        line: position.line,
        col: position.col,
      });
      continue;
    }

    let foundNode: ts.CallExpression | null = null;
    let referencingNode: ts.Node = call.node;
    if (docArg && (ts.isCallExpression(docArg) || ts.isIdentifier(docArg))) {
      const result = graphqlsp.getDocumentReferenceFromDocumentNode(
        docArg,
        sourceFile.fileName,
        info
      );
      foundNode = result.node;
      referencingNode = docArg;
    } else if (typeQuery && ts.isTypeQueryNode(typeQuery)) {
      const result = graphqlsp.getDocumentReferenceFromTypeQuery(
        typeQuery,
        sourceFile.fileName,
        info
      );
      foundNode = result.node;
      referencingNode = typeQuery;
    }

    if (!foundNode) {
      warnings.push({
        message:
          `Could not find reference for "${referencingNode.getText()}".\n` +
          'If this is unexpected, please file an issue describing your case.',
        file: position.fileName,
        line: position.line,
        col: position.col,
      });
      continue;
    }

    if (
      !foundNode ||
      !ts.isCallExpression(foundNode) ||
      (!ts.isNoSubstitutionTemplateLiteral(foundNode.arguments[0]) &&
        !ts.isStringLiteral(foundNode.arguments[0]))
    ) {
      warnings.push({
        message:
          `The referenced document of "${referencingNode.getText()}" contains no document string literal.\n` +
          'If this is unexpected, please file an issue describing your case.',
        file: position.fileName,
        line: position.line,
        col: position.col,
      });
      continue;
    }

    const fragmentDefs: FragmentDefinitionNode[] = [];
    const operation = foundNode.arguments[0].getText().slice(1, -1);
    if (foundNode.arguments[1] && ts.isArrayLiteralExpression(foundNode.arguments[1])) {
      graphqlsp.unrollTadaFragments(foundNode.arguments[1], fragmentDefs as any, info);
    }

    const seen = new Set<string>();
    let document: string;
    if (ctx.disableNormalization) {
      document = operation;
    } else {
      try {
        const parsed = parse(operation);
        const seen = new Set<unknown>();
        for (const definition of parsed.definitions) {
          if (definition.kind === Kind.FRAGMENT_DEFINITION && !seen.has(definition)) {
            stripUnmaskDirectivesFromDefinition(definition);
          }
        }
        document = print(parsed);
      } catch (_error) {
        warnings.push({
          message:
            `The referenced document of "${referencingNode.getText()}" could not be parsed.\n` +
            'Run `check` to see specific validation errors.',
          file: position.fileName,
          line: position.line,
          col: position.col,
        });
        continue;
      }
    }

    // NOTE: Update graphqlsp not to pre-parse fragments, which also swallows errors
    for (const fragmentDef of fragmentDefs) {
      stripUnmaskDirectivesFromDefinition(fragmentDef);
      const printedFragmentDef = print(fragmentDef);
      if (!seen.has(printedFragmentDef)) {
        document += '\n\n' + print(fragmentDef);
        seen.add(printedFragmentDef);
      }
    }

    documents.push({
      schemaName: call.schema,
      hashKey: hashArg.getText().slice(1, -1),
      document,
    });
  }

  return { filePath, documents, warnings };
}

type writable<T> = { -readonly [K in keyof T]: T[K] };

const stripUnmaskDirectivesFromDefinition = (definition: FragmentDefinitionNode) => {
  (definition as writable<FragmentDefinitionNode>).directives = definition.directives?.filter(
    (directive) => directive.name.value !== '_unmask'
  );
};
