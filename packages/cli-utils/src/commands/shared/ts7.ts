import type * as GraphQLSPCheck from '@0no-co/graphqlsp/check';
import type { CompilerName } from './compiler';

/** The `@0no-co/graphqlsp/check` module, which runs GraphQLSP on TypeScript 7.1+ and tsrs. */
export type GraphQLSPCheckModule = typeof GraphQLSPCheck;
export type TS7Project = GraphQLSPCheck.GraphQLSPProject;

export interface TS7ProjectParams {
  /** The project's own `tsconfig.json`. */
  tsconfigPath: string;
  compiler: CompilerName;
  /** Whether to run the project's content mappers, like `tsc --runExternalCode`. */
  runExternalCode?: boolean;
  /** Contents to read files as, instead of their contents on disk, keyed by absolute path. */
  fileOverrides?: Record<string, string>;
}

/** A source position, with 1-based lines and columns. */
export interface TS7SourcePosition {
  fileName: string;
  line: number;
  col: number;
}

const GRAPHQLSP_VERSION = '>=1.20.0';

let checkModule: Promise<GraphQLSPCheckModule> | undefined;

/** Loads `@0no-co/graphqlsp/check`, which is only imported on TypeScript 7.1+ and tsrs. */
export const loadGraphQLSPCheck = (feature: string): Promise<GraphQLSPCheckModule> =>
  (checkModule ||= (async () => {
    let mod: any;
    try {
      // NOTE: The specifier is held in a variable, so it's not bundled or resolved eagerly
      const specifier = '@0no-co/graphqlsp/check';
      mod = await import(specifier);
    } catch (error) {
      checkModule = undefined;
      throw new Error(
        `${feature} on TypeScript 7 requires \`@0no-co/graphqlsp@${GRAPHQLSP_VERSION}\`, which provides \`@0no-co/graphqlsp/check\`.`,
        { cause: error }
      );
    }
    mod = typeof mod.withProject === 'function' ? mod : mod.default;
    if (!mod || typeof mod.withProject !== 'function') {
      checkModule = undefined;
      throw new Error(
        `${feature} on TypeScript 7 requires \`@0no-co/graphqlsp@${GRAPHQLSP_VERSION}\`, which provides \`withProject\`.`
      );
    }
    return mod as GraphQLSPCheckModule;
  })());

/** Loads a project on the TypeScript 7.1 API (`typescript@>=7.1` or tsrs) for the duration of `callback`. */
export const withTS7Project = async <T>(
  feature: string,
  params: TS7ProjectParams,
  callback: (project: TS7Project, graphqlsp: GraphQLSPCheckModule) => T | Promise<T>
): Promise<T> => {
  const graphqlsp = await loadGraphQLSPCheck(feature);
  return graphqlsp.withProject(
    {
      tsconfigPath: params.tsconfigPath,
      compiler: params.compiler,
      runExternalCode: params.runExternalCode,
      fileOverrides: params.fileOverrides,
    },
    (project) => callback(project, graphqlsp)
  );
};

/** Converts an offset in a TypeScript 7.1 API source file to a 1-based position. */
export const getTS7SourcePosition = (
  sourceFile: { fileName: string; getLineAndCharacterOfPosition(pos: number): any },
  position: number
): TS7SourcePosition => {
  const { line, character } = sourceFile.getLineAndCharacterOfPosition(position);
  return { fileName: sourceFile.fileName, line: line + 1, col: character + 1 };
};
