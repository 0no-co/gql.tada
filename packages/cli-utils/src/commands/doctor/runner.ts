import type ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';

import type { LoadConfigResult } from '@gql.tada/internal';
import {
  loadRef,
  loadConfigs,
  parseConfig,
  validateUniqueOutputLocations,
} from '@gql.tada/internal';

import type { ComposeInput } from '../../term';
import type { CompilerName, ProjectContext } from '../shared';
import { MINIMUM_VERSIONS, semverComply } from '../../utils/semver';
import { findGraphQLConfig } from './helpers/graphqlConfig';
import * as versions from './helpers/versions';
import * as vscode from './helpers/vscode';
import {
  detectCompiler,
  loadGraphQLSPCheck,
  readContentMapperExtensions,
  describeMappedFiles,
  runsContentMappers,
} from '../shared';
import * as logger from './logger';

// NOTE: Currently, most tasks in this command complete too quickly
// We slow them down to make the CLI output easier to follow along to
const delay = (ms = 700) => {
  if (process.env.CI) {
    return Promise.resolve();
  } else {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }
};

const enum Messages {
  TITLE = 'Doctor',
  DESCRIPTION = 'Detects problems with your setup',
  CHECK_TS_VERSION = 'Checking TypeScript version',
  CHECK_DEPENDENCIES = 'Checking installed dependencies',
  CHECK_TSCONFIG = 'Checking tsconfig.json',
  CHECK_EXTERNAL_FILES = 'Checking external files support',
  CHECK_VSCODE = 'Checking VSCode setup',
  CHECK_SCHEMA = 'Checking schema',
}

export async function* run(): AsyncIterable<ComposeInput> {
  yield logger.title(Messages.TITLE, Messages.DESCRIPTION);
  yield logger.runningTask(Messages.CHECK_TS_VERSION);
  await delay();

  // Check TypeScript version
  let packageJson: versions.PackageJson;
  try {
    packageJson = await versions.readPackageJson();
  } catch (_error) {
    yield logger.failedTask(Messages.CHECK_TS_VERSION);
    throw logger.errorMessage(
      `A ${logger.code('package.json')} file was not found in the current working directory.\n` +
        logger.hint('Try running the doctor command in your workspace folder.')
    );
  }

  const typeScriptVersion = await versions.getTypeScriptVersion(packageJson);
  // NOTE: tsrs implements TypeScript 7, and may be installed instead of `typescript`
  const tsrsVersion = typeScriptVersion ? null : await versions.getTsrsVersion(packageJson);
  if (!typeScriptVersion && !tsrsVersion) {
    yield logger.failedTask(Messages.CHECK_TS_VERSION);
    throw logger.errorMessage(
      `A version of ${logger.code('typescript')} was not found in your dependencies.\n` +
        logger.hint(
          `Is ${logger.code('typescript')} (or ${logger.code('tsrs')}) installed in this package?`
        )
    );
  } else if (typeScriptVersion && !semverComply(typeScriptVersion, MINIMUM_VERSIONS.typescript)) {
    // TypeScript version lower than v4.1 which is when they introduced template lits
    yield logger.failedTask(Messages.CHECK_TS_VERSION);
    throw logger.errorMessage(
      `The version of ${logger.code('typescript')} in your dependencies is out of date.\n` +
        logger.hint(
          `${logger.code('gql.tada')} requires at least ${logger.bold(MINIMUM_VERSIONS.typescript)}`
        )
    );
  }

  yield logger.completedTask(Messages.CHECK_TS_VERSION);
  yield logger.runningTask(Messages.CHECK_DEPENDENCIES);
  await delay();

  // TypeScript 7 and tsrs don't load the plugin, and the CLI runs `@0no-co/graphqlsp/check` instead
  const nativeCompiler = detectCompiler({ rootPath: process.cwd() });
  const supportsEmbeddedLsp =
    !!typeScriptVersion && semverComply(typeScriptVersion, MINIMUM_VERSIONS.typescript_embed_lsp);
  if (nativeCompiler) {
    try {
      await loadGraphQLSPCheck(`${logger.code('gql.tada')}`);
    } catch (error: any) {
      yield logger.failedTask(Messages.CHECK_DEPENDENCIES);
      throw logger.errorMessage(
        `${error.message}\n` +
          logger.hint(`Install or upgrade ${logger.code('@0no-co/graphqlsp')} in this package.`)
      );
    }
  } else if (!supportsEmbeddedLsp) {
    const gqlspVersion = await versions.getGraphQLSPVersion(packageJson);
    if (!gqlspVersion) {
      yield logger.failedTask(Messages.CHECK_DEPENDENCIES);
      throw logger.errorMessage(
        `A version of ${logger.code('@0no-co/graphqlsp')} was not found in your dependencies.\n` +
          logger.hint(`Is ${logger.code('@0no-co/graphqlsp')} installed?`)
      );
    } else if (!semverComply(gqlspVersion, MINIMUM_VERSIONS.lsp)) {
      yield logger.failedTask(Messages.CHECK_DEPENDENCIES);
      throw logger.errorMessage(
        `The version of ${logger.code(
          '@0no-co/graphqlsp'
        )} in your dependencies is out of date.\n` +
          logger.hint(
            `${logger.code('gql.tada')} requires at least ${logger.bold(MINIMUM_VERSIONS.lsp)}`
          )
      );
    }
  }

  const gqlTadaVersion = await versions.getGqlTadaVersion(packageJson);
  if (!gqlTadaVersion) {
    yield logger.failedTask(Messages.CHECK_DEPENDENCIES);
    throw logger.errorMessage(
      `A version of ${logger.code('gql.tada')} was not found in your dependencies.\n` +
        logger.hint(`Is ${logger.code('gql.tada')} installed?`)
    );
  } else if (!semverComply(gqlTadaVersion, '1.0.0')) {
    yield logger.failedTask(Messages.CHECK_DEPENDENCIES);
    throw logger.errorMessage(
      `The version of ${logger.code('gql.tada')} in your dependencies is out of date.\n` +
        logger.hint(
          `It's recommended to upgrade ${logger.code('gql.tada')} to at least ${logger.bold(
            MINIMUM_VERSIONS.lsp
          )}`
        )
    );
  }

  yield logger.completedTask(Messages.CHECK_DEPENDENCIES);
  yield logger.runningTask(Messages.CHECK_TSCONFIG);
  await delay();

  let configResults: LoadConfigResult[];
  try {
    configResults = await loadConfigs();
  } catch (error) {
    yield logger.failedTask(Messages.CHECK_TSCONFIG);
    throw logger.externalError(
      `A ${logger.code('tsconfig.json')} file was not found in the current working directory.`,
      error
    );
  }

  const projects: ProjectContext[] = [];
  for (const configResult of configResults) {
    const label =
      path.relative(process.cwd(), configResult.tsconfigPath) || configResult.tsconfigPath;
    try {
      projects.push({
        configResult,
        pluginConfig: parseConfig(configResult.pluginConfig, configResult.rootPath),
        projectPath: path.dirname(configResult.tsconfigPath),
        label,
      });
    } catch (error) {
      yield logger.failedTask(Messages.CHECK_TSCONFIG);
      throw logger.externalError(
        `The plugin configuration for ${logger.code(
          supportsEmbeddedLsp ? '"gql.tada/ts-plugin"' : '"@0no-co/graphqlsp"'
        )} in ${logger.code(label)} seems to be invalid.`,
        error
      );
    }
  }

  try {
    validateUniqueOutputLocations(
      projects.map((project) => ({
        projectPath: project.projectPath,
        config: project.pluginConfig,
        label: project.label,
      }))
    );
  } catch (error) {
    yield logger.failedTask(Messages.CHECK_TSCONFIG);
    throw logger.externalError('The output locations of your configured projects overlap.', error);
  }

  yield logger.completedTask(Messages.CHECK_TSCONFIG);
  if (projects.length > 1) {
    yield logger.hintMessage(
      `Found ${projects.length} ${logger.code('gql.tada')} projects through ${logger.code(
        '"references"'
      )} in your ${logger.code('tsconfig.json')} files.\n`
    );
  }

  const legacyProjects: ProjectContext[] = [];
  const nativeProjects: NativeProject[] = [];
  for (const project of projects) {
    const compiler = detectCompiler({
      rootPath: project.configResult.rootPath,
      tsconfigPath: project.configResult.tsconfigPath,
    });
    if (compiler) {
      nativeProjects.push({ project, compiler });
    } else {
      legacyProjects.push(project);
    }
  }

  if (nativeProjects.length) {
    // TypeScript 7 doesn't load language service plugins, so the plugin config
    // above only configures GraphQLSP for the CLI and editor extensions
    const hasTsrs = nativeProjects.some((native) => native.compiler === 'tsrs');
    yield logger.hintMessage(
      `${hasTsrs ? "tsrs and TypeScript 7 don't" : "TypeScript 7 doesn't"} load language service plugins, so GraphQLSP won't report diagnostics in your editor through ${logger.code('tsconfig.json')}.\n` +
        `Use ${logger.code('gql.tada check')} to check your documents, and the ${logger.code('0no-co.vscode-graphqlsp')} extension for diagnostics in VSCode.\n`
    );
  }

  if (legacyProjects.length) yield* runExternalFilesChecks(legacyProjects, packageJson);
  if (nativeProjects.length) yield* runContentMapperChecks(nativeProjects);

  yield* runVSCodeChecks();

  yield logger.runningTask(Messages.CHECK_SCHEMA);
  await delay();

  for (const project of projects) {
    try {
      await loadRef(project.pluginConfig).load({ rootPath: project.projectPath });
    } catch (error) {
      yield logger.failedTask(Messages.CHECK_SCHEMA);
      throw logger.externalError(
        projects.length > 1
          ? `Failed to load schema for project ${logger.code(project.label)}.`
          : 'Failed to load schema.',
        error
      );
    }
  }

  yield logger.completedTask(Messages.CHECK_SCHEMA, true);
  await delay();

  yield logger.success();
}

async function* runVSCodeChecks(): AsyncIterable<ComposeInput> {
  const suggestedExtensions = await vscode.loadSuggestedExtensionsList();
  const isVSCodeInstalled = await vscode.isVSCodeInstalled();
  if (suggestedExtensions.length || isVSCodeInstalled) {
    yield logger.runningTask(Messages.CHECK_VSCODE);
    await delay();

    let hasEndedTask = false;
    let userExtensions: readonly string[] = [];
    if (isVSCodeInstalled) {
      userExtensions = await vscode.loadExtensionsList();
      if (!userExtensions.includes('graphql.vscode-graphql-syntax')) {
        if (!hasEndedTask) {
          hasEndedTask = true;
          yield logger.warningTask(Messages.CHECK_VSCODE);
        }
        yield logger.hintMessage(
          `We recommend you to install the ${logger.code(
            '"GraphQL: Syntax Highlighting"'
          )} extension for VSCode.\n` +
            'See: https://marketplace.visualstudio.com/items?itemName=GraphQL.vscode-graphql-syntax\n'
        );
      }
    }

    const hasProblemExtension =
      userExtensions.includes('graphql.vscode-graphql') ||
      suggestedExtensions.includes('graphql.vscode-graphql');
    const graphqlConfig = await findGraphQLConfig();
    if (hasProblemExtension && !!graphqlConfig) {
      if (!hasEndedTask) {
        hasEndedTask = true;
        yield logger.warningTask(Messages.CHECK_VSCODE);
      }
      const fileName = path.basename(graphqlConfig);
      yield logger.hintMessage(
        `The ${logger.code(
          '"GraphQL: Language Feature Support"'
        )} VSCode extension can cause problems!\n` +
          `When enabled it may display invalid diagnostic errors for ${logger.code(
            'gql.tada'
          )} code.\n` +
          `Check whether your ${logger.code(fileName)} config only targets ${logger.code(
            '.graphql'
          )} documents.\n`
      );
    }

    if (!hasEndedTask) {
      yield logger.completedTask(Messages.CHECK_VSCODE);
    }
  }
}

async function* runExternalFilesChecks(
  projects: readonly ProjectContext[],
  packageJson: versions.PackageJson
): AsyncIterable<ComposeInput> {
  // NOTE: The compiler API is only imported for TypeScript 5/6 projects
  const { programFactory } = await import('../../ts');
  const externalFiles: ts.SourceFile[] = [];
  for (const project of projects) {
    try {
      const factory = programFactory({
        rootPath: project.configResult.rootPath,
        configPath: project.configResult.tsconfigPath,
      });
      externalFiles.push(...factory.createExternalFiles());
    } catch (_error) {
      // NOTE: If a project fails to load, we currently just ignore this check and move on
    }
  }

  if (externalFiles.length) {
    yield logger.runningTask(Messages.CHECK_EXTERNAL_FILES);
    await delay();

    const extensions = new Set(
      externalFiles.map((sourceFile) => path.extname(sourceFile.fileName))
    );

    if (extensions.has('.svelte') && !(await versions.hasSvelteSupport(packageJson))) {
      yield logger.failedTask(Messages.CHECK_EXTERNAL_FILES);
      throw logger.errorMessage(
        `A version of ${logger.code(
          '@gql.tada/svelte-support'
        )} must be installed for Svelte file support.\n` +
          logger.hint(`Have you installed ${logger.code('@gql.tada/svelte-support')}?`)
      );
    }

    if (extensions.has('.vue') && !(await versions.hasVueSupport(packageJson))) {
      yield logger.failedTask(Messages.CHECK_EXTERNAL_FILES);
      throw logger.errorMessage(
        `A version of ${logger.code(
          '@gql.tada/vue-support'
        )} must be installed for Vue file support.\n` +
          logger.hint(`Have you installed ${logger.code('@gql.tada/vue-support')}?`)
      );
    }

    yield logger.completedTask(Messages.CHECK_EXTERNAL_FILES);
  }
}

interface NativeProject {
  project: ProjectContext;
  compiler: CompilerName;
}

/** File extensions of components that `@gql.tada/vue-support` and `@gql.tada/svelte-support` support on TypeScript 5/6. */
const COMPONENT_EXTENSIONS = ['.vue', '.svelte'];

// NOTE: Large projects are only partially searched, to keep the doctor quick
const MAX_SEARCHED_ENTRIES = 20_000;

/** Finds which component file extensions (e.g. `.vue`) a project's directory contains. */
const findComponentExtensions = (projectPath: string): Set<string> => {
  const found = new Set<string>();
  const queue = [projectPath];
  let searched = 0;
  while (
    queue.length &&
    found.size < COMPONENT_EXTENSIONS.length &&
    searched < MAX_SEARCHED_ENTRIES
  ) {
    const directory = queue.shift()!;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(directory, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      searched++;
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      if (entry.isDirectory()) {
        queue.push(path.join(directory, entry.name));
      } else {
        const extension = path.extname(entry.name).toLowerCase();
        if (COMPONENT_EXTENSIONS.includes(extension)) found.add(extension);
      }
    }
  }
  return found;
};

const CONTENT_MAPPER_EXAMPLES: Record<string, string> = {
  '.vue': '@vue/content-mapper',
};

/** Checks that `.vue` and `.svelte` files are content-mapped on TypeScript 7.1 and tsrs.
 *
 * @remarks
 * TypeScript 7 only reads non-TypeScript files through content mappers, which
 * replace `@gql.tada/vue-support` and `@gql.tada/svelte-support`. The CLI runs
 * them with `--runExternalCode`.
 */
async function* runContentMapperChecks(
  projects: readonly NativeProject[]
): AsyncIterable<ComposeInput> {
  const warnings: string[] = [];
  const hints: string[] = [];
  let hasMappedFiles = false;
  for (const { project, compiler } of projects) {
    const extensions = await readContentMapperExtensions(project);
    const inProject = projects.length > 1 ? ` in ${logger.code(project.label)}` : '';
    for (const extension of findComponentExtensions(project.projectPath)) {
      if (extensions && extensions.includes(extension)) continue;
      const example = CONTENT_MAPPER_EXAMPLES[extension];
      warnings.push(
        `${logger.code(extension)} files were found${inProject}, but no content mapper is configured for them.\n` +
          `TypeScript 7 only reads them through a content mapper, so their documents are skipped.\n` +
          logger.hint(
            `Add a content mapper${example ? ` (e.g. ${logger.code(example)})` : ''} for ${logger.code(extension)} files to ${logger.code('"contentMappers"')} in your ${logger.code('tsconfig.json')},\n` +
              `and pass ${logger.code('--runExternalCode')} to ${logger.code('gql.tada')} commands.`
          )
      );
    }
    if (!extensions) continue;
    hasMappedFiles = true;
    const files = describeMappedFiles(extensions);
    if (!runsContentMappers(compiler, project.configResult)) {
      warnings.push(
        `${logger.code('"contentMappers"')} are configured${inProject}, which tsrs only runs through its API since 7.1.0.\n` +
          `Documents in ${files}, and documents imported from them, are skipped.\n` +
          logger.hint(
            `Upgrade ${logger.code('tsrs')} to 7.1.0 or newer, or install ${logger.code('typescript@>=7.1')}, to run content mappers.`
          )
      );
    } else {
      hints.push(
        `${logger.code('"contentMappers"')} are configured${inProject} for ${files}.\n` +
          `Pass ${logger.code('--runExternalCode')} to ${logger.code('gql.tada')} commands to run them, like ${logger.code('tsc --runExternalCode')}.\n`
      );
    }
  }

  if (!warnings.length && !hasMappedFiles) return;
  yield logger.runningTask(Messages.CHECK_EXTERNAL_FILES);
  await delay();
  if (warnings.length) {
    yield logger.warningTask(Messages.CHECK_EXTERNAL_FILES);
    for (const warning of warnings) yield logger.hintMessage(warning + '\n');
  } else {
    yield logger.completedTask(Messages.CHECK_EXTERNAL_FILES);
  }
  for (const hint of hints) yield logger.hintMessage(hint);
}
