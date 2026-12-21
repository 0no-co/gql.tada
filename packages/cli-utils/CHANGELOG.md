# @gql.tada/cli-utils

## 1.10.0

### Minor Changes

- Support `gql.tada check` on TypeScript 7.1 and tsrs. With `typescript@>=7` installed, or only `tsrs`, documents are checked with `@0no-co/graphqlsp/check` on TypeScript's new programmatic API, since TypeScript 7 doesn't expose the compiler API. Use `--compiler tsrs` to check with tsrs when both are installed. This requires `@0no-co/graphqlsp@>=1.20.0`.
  Pass `--runExternalCode` to run the project's content mappers (e.g. `@gql.tada/content-mapper` for `.graphql` files) while checking, like `tsc --runExternalCode`, so documents imported from mapped files are resolved
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#616](https://github.com/0no-co/gql.tada/pull/616))
- Support `gql.tada generate persisted`, `gql.tada scan`, `gql.tada turbo` and `gql.tada doctor` on TypeScript 7.1 and tsrs. Like `gql.tada check`, these commands run on TypeScript's new programmatic API with `typescript@>=7` installed, or only `tsrs`, and accept `--compiler` and `--runExternalCode`. This requires `@0no-co/graphqlsp@>=1.20.0`.
  On TypeScript 7.1, `.vue` and `.svelte` files are read through the project's content mappers (e.g. `@vue/content-mapper`), which run with `--runExternalCode`. The commands now note when content-mapped files are skipped, and `gql.tada doctor` warns about `.vue` and `.svelte` files without a content mapper.
  The turbo cache's document hashes now include the compiler options that change documents' types, since `strict` defaults to `true` from TypeScript 6 on, so existing turbo caches are regenerated once
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#625](https://github.com/0no-co/gql.tada/pull/625))

### Patch Changes

- Report that `gql.tada turbo`, `generate persisted` and `scan` don't support TypeScript 7 yet, instead of crashing with a `TypeError`. `gql.tada doctor` now notes that TypeScript 7 doesn't load the GraphQLSP plugin. Unexpected errors now exit with a non-zero exit code
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#616](https://github.com/0no-co/gql.tada/pull/616))
- Allow TypeScript 7.1 prereleases (e.g. `typescript@7.1.0-beta`) as peer dependencies, which `^7.0.0` doesn't match, and make the `typescript` peer dependency optional for projects that only use tsrs
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#616](https://github.com/0no-co/gql.tada/pull/616))
- Updated dependencies (See [#616](https://github.com/0no-co/gql.tada/pull/616) and [#616](https://github.com/0no-co/gql.tada/pull/616))
  - @gql.tada/internal@1.3.1
  - @gql.tada/vue-support@1.0.4
  - @gql.tada/svelte-support@1.0.4

## 1.9.6

### Patch Changes

- Preserve recursive input types in Turbo caches using shared named input aliases instead of emitting `any` at circular references. The cache file will change once for every document with input object variables, since these now reference the shared aliases
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#608](https://github.com/0no-co/gql.tada/pull/608))

## 1.9.5

### Patch Changes

- Ignore CRLF line endings in the `tadaOutputLocation` file when fingerprinting the schema for `turbo` document hashes, so that Windows and Unix checkouts of the same output file no longer invalidate each other's cached document types
  Submitted by [@aliassar](https://github.com/aliassar) (See [#620](https://github.com/0no-co/gql.tada/pull/620))
- Parse `tsconfig.json` files without relying on the TypeScript compiler API so schema output generation works with the TypeScript 7 package
  Submitted by [@byrnehollander](https://github.com/byrnehollander) (See [#573](https://github.com/0no-co/gql.tada/pull/573))
- Scale turbo's soft heap limit with V8's configured heap budget so that larger
  TypeScript programs can use an explicitly increased Node heap without rebuilding
  the checker before every file
  Submitted by [@solon](https://github.com/solon) (See [#603](https://github.com/0no-co/gql.tada/pull/603))
- Include the `initGraphQLTada` setup in `turbo` document hashes, so changing a scalar mapping (including what an imported scalar type resolves to) or `disableMasking` invalidates the affected cached document types instead of reusing stale ones
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#605](https://github.com/0no-co/gql.tada/pull/605))
- Updated dependencies (See [#610](https://github.com/0no-co/gql.tada/pull/610) and [#573](https://github.com/0no-co/gql.tada/pull/573))
  - @gql.tada/internal@1.3.0

## 1.9.4

### Patch Changes

- ⚠️ Fix `createExternalFiles()` resolving its `"."` scan directory (from a synthetic file with no directory component) against the calling process's `cwd` instead of the project directory, which could scan unrelated directories and add significant overhead when `generateTurbo`/`generateOutput` are invoked as a library from a different working directory
  Submitted by [@coogie](https://github.com/coogie) (See [#589](https://github.com/0no-co/gql.tada/pull/589))
- ⚠️ Fix `check` and `generate-persisted` finding no files when a project's `tsconfig.json` lives in a subdirectory of the files it includes. Both commands filtered the program's source files to those nested inside the config's directory, which excluded every file of generated configs like Nuxt's `.nuxt/tsconfig.app.json`. The project's root file names are now taken into account as well
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#593](https://github.com/0no-co/gql.tada/pull/593))
- Skip rewriting the output file when its contents are unchanged. `writeOutput()` always performed an atomic write and then forced `fs.utimes()` on the target to guarantee a change event, so file watchers reloaded even when `generate-output` and `turbo` produced no changes. The file is now left untouched when the generated contents match what is already on disk
  Submitted by [@jonjomckay](https://github.com/jonjomckay) (See [#597](https://github.com/0no-co/gql.tada/pull/597))

## 1.9.3

### Patch Changes

- Emit `turbo` cache entries and imports in a stable sorted order. The cache file's contents now only depend on the set of discovered documents rather than file traversal order, which keeps the output stable across refactors and reduces merge conflicts in committed cache files. Existing cache files will be reordered once when `gql-tada turbo` is next run
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#579](https://github.com/0no-co/gql.tada/pull/579))
- Prevent non-interactive stdin and Ctrl-D/EOF bytes from terminating CLI commands with exit code 130
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#578](https://github.com/0no-co/gql.tada/pull/578))
- Updated dependencies (See [#575](https://github.com/0no-co/gql.tada/pull/575))
  - @gql.tada/internal@1.2.2

## 1.9.2

### Patch Changes

- Bump to `@0no-co/graphqlsp@^1.17.3` to include go-to-definition support
  Submitted by [@kitten](https://github.com/kitten) (See [#569](https://github.com/0no-co/gql.tada/pull/569))
- ⚠️ Fix teardown of interactive CLI keyhandlers on Node 24 with non-interactive stdin stream
  Submitted by [@kitten](https://github.com/kitten) (See [#566](https://github.com/0no-co/gql.tada/pull/566))
- Refine how `references` are walked and when they conflict. We should only check references if we haven't yet found a plugin entry, and allow duplicate entries, if their output locations don't conflict
  Submitted by [@kitten](https://github.com/kitten) (See [#568](https://github.com/0no-co/gql.tada/pull/568))
- Updated dependencies (See [#568](https://github.com/0no-co/gql.tada/pull/568))
  - @gql.tada/internal@1.2.1

## 1.9.1

### Patch Changes

- Update to `@0no-co/graphqlsp@^1.17.2`
  Submitted by [@kitten](https://github.com/kitten) (See [#558](https://github.com/0no-co/gql.tada/pull/558))

## 1.9.0

### Minor Changes

- Implement experimental `scan` command to either output an analysis to the terminal (or a JSON file) or a graph of relationships between TypeScript and GraphQL usage
  Submitted by [@kitten](https://github.com/kitten) (See [#554](https://github.com/0no-co/gql.tada/pull/554))

### Patch Changes

- Preserve preamble headers in turbo and output introspection file
  Submitted by [@kitten](https://github.com/kitten) (See [#556](https://github.com/0no-co/gql.tada/pull/556))
- Updated dependencies (See [#556](https://github.com/0no-co/gql.tada/pull/556))
  - @gql.tada/internal@1.2.0

## 1.8.2

### Patch Changes

- Update to `@0no-co/graphqlsp@^1.17.1`
  Submitted by [@kitten](https://github.com/kitten) (See [#553](https://github.com/0no-co/gql.tada/pull/553))

## 1.8.1

### Patch Changes

- Upgrade `@0no-co/graphqlsp`
  Submitted by [@kitten](https://github.com/kitten) (See [#549](https://github.com/0no-co/gql.tada/pull/549))

## 1.8.0

### Minor Changes

- Implement `turbo` change hashing and skip re-computing types of documents that haven't changed
  Submitted by [@kitten](https://github.com/kitten) (See [#535](https://github.com/0no-co/gql.tada/pull/535))
- Support TypeScript project `references` in `tsconfig.json` files across `check`, `turbo`, `generate-output`, `generate-persisted`, `generate-schema`, `doctor`, and `init`, running for every resolved project
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#538](https://github.com/0no-co/gql.tada/pull/538))
- Add `silent` option to public API functions
  Submitted by [@kitten](https://github.com/kitten) (See [#546](https://github.com/0no-co/gql.tada/pull/546))
- Bump minor version
  Submitted by [@kitten](https://github.com/kitten) (See [`97cc2c7`](https://github.com/0no-co/gql.tada/commit/97cc2c79830ba3651bc585d67e03e1c7361da76e))

### Patch Changes

- Upgrade `@0no-co/graphqlsp` to `^1.16.0` and use `findAllCallExpressions`' new `collectFragments: false` option in the `turbo` command, replacing the plugin-info proxy that previously disabled fragment definition lookups. This also picks up graphqlsp's memoized gql.tada type probe, which reduces type checker work for non-GraphQL calls during call discovery
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#539](https://github.com/0no-co/gql.tada/pull/539))
- Speed up `turbo` call discovery by caching module resolution for `graphql()` import-source tracing (one compiler host and resolution cache per run, memoized per file and identifier) and by skipping fragment definition lookups in `findAllCallExpressions`, whose output the `turbo` command discards
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#537](https://github.com/0no-co/gql.tada/pull/537))
- Scope TypeScript program creation to the originally requested project tsconfig when the GraphQLSP plugin is inherited from a shared monorepo config
  Submitted by [@kitten](https://github.com/kitten) (See [#545](https://github.com/0no-co/gql.tada/pull/545))
- ⚠️ Fix multi-schema introspections being confused in turbo output, leading to multiple introspection outputs being referenced in the turbo output
  Submitted by [@kitten](https://github.com/kitten) (See [#547](https://github.com/0no-co/gql.tada/pull/547))
- In `turbo`, skip TypeScript files whose ASTs don't contain calls with string literal arguments that vaguely resemble GraphQL
  Submitted by [@kitten](https://github.com/kitten) (See [#540](https://github.com/0no-co/gql.tada/pull/540))
- Updated dependencies (See [#538](https://github.com/0no-co/gql.tada/pull/538), [#541](https://github.com/0no-co/gql.tada/pull/541), [#548](https://github.com/0no-co/gql.tada/pull/548), [`97cc2c7`](https://github.com/0no-co/gql.tada/commit/97cc2c79830ba3651bc585d67e03e1c7361da76e), and [#545](https://github.com/0no-co/gql.tada/pull/545))
  - @gql.tada/internal@1.1.0

## 1.7.4

### Patch Changes

- ⚠️ Fix turbo false warnings for subpath imports when moduleResolution is inherited from an extended tsconfig
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#516](https://github.com/0no-co/gql.tada/pull/516))
- Prepare TypeScript compatibility checks for TS 6 latest and the native `tsgo` preview by modernizing tsconfig module resolution and widening TypeScript peer ranges through TS 8
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#522](https://github.com/0no-co/gql.tada/pull/522))
- Prevent OOM on `turbo` run of TypeScript evaluations, by reinstantiating the type checker and program when the heap is close to reaching a memory limit
  Submitted by [@kitten](https://github.com/kitten) (See [#531](https://github.com/0no-co/gql.tada/pull/531))
- ⚠️ Fix SIGTERM/SIGINT being ignored
  Submitted by [@kitten](https://github.com/kitten) (See [#534](https://github.com/0no-co/gql.tada/pull/534))
- Surface worker thread errors and unexpected exits during turbo generation instead of allowing pending work to resolve silently
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#529](https://github.com/0no-co/gql.tada/pull/529))
- ⚠️ Fix spinner flicker in CLI commands
  Submitted by [@kitten](https://github.com/kitten) (See [#533](https://github.com/0no-co/gql.tada/pull/533))
- Updated dependencies (See [#525](https://github.com/0no-co/gql.tada/pull/525) and [#522](https://github.com/0no-co/gql.tada/pull/522))
  - @gql.tada/vue-support@1.0.3
  - @gql.tada/internal@1.0.10
  - @gql.tada/svelte-support@1.0.3

## 1.7.3

### Patch Changes

- Add support for TS v6 in peer-deps
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#514](https://github.com/0no-co/gql.tada/pull/514))
- Updated dependencies (See [#514](https://github.com/0no-co/gql.tada/pull/514))
  - @gql.tada/svelte-support@1.0.2
  - @gql.tada/vue-support@1.0.2
  - @gql.tada/internal@1.0.9

## 1.7.2

### Patch Changes

- Retain the import-extension when resolving from a NodeNext or Node16 tsconfig
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#481](https://github.com/0no-co/gql.tada/pull/481))

## 1.7.1

### Patch Changes

- ⚠️ Fix external scalars in the `graphql` definition files,
  we will collect the imports and rewrite them into the
  cached file
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#472](https://github.com/0no-co/gql.tada/pull/472))

## 1.7.0

### Minor Changes

- Add support for pnpm workspace catalog version resolution to `gql-tada doctor`
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#460](https://github.com/0no-co/gql.tada/pull/460))

### Patch Changes

- Remove alias outside of current scope flag for the stringification of types, this adds support for external scalar files in the Tada setup file
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#461](https://github.com/0no-co/gql.tada/pull/461))

## 1.6.3

### Patch Changes

- ⚠️ Fix `turbo` command's cache disabling override not being effective. This was a regression that meant the cached outputs would be reused during the next run of the `turbo` command
  Submitted by [@kitten](https://github.com/kitten) (See [#409](https://github.com/0no-co/gql.tada/pull/409))
- Create target directories if they don't exist and the CLI is trying to write to them
  Submitted by [@kitten](https://github.com/kitten) (See [#401](https://github.com/0no-co/gql.tada/pull/401))

## 1.6.2

### Patch Changes

- Strip our internal `@_unmask` directive from fragment-definitions during persisted-operations generation
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#388](https://github.com/0no-co/gql.tada/pull/388))
- Updated dependencies (See [#386](https://github.com/0no-co/gql.tada/pull/386))
  - @gql.tada/internal@1.0.8

## 1.6.1

### Patch Changes

- Upgrade dependencies
  Submitted by [@kitten](https://github.com/kitten) (See [#373](https://github.com/0no-co/gql.tada/pull/373))
- Updated dependencies (See [#373](https://github.com/0no-co/gql.tada/pull/373))
  - @gql.tada/internal@1.0.7

## 1.6.0

### Minor Changes

- Split `.vue` and `.svelte` SFC file support out into support packages. If you need Vue support, you must now install `@gql.tada/vue-support` alongside `gql.tada`, and if you need Svelte support, you must now install `@gql.tada/svelte-support` alongside `gql.tada`
  Submitted by [@kitten](https://github.com/kitten) (See [#361](https://github.com/0no-co/gql.tada/pull/361))

### Patch Changes

- Add fallback version checks to `doctor` command
  Submitted by [@kitten](https://github.com/kitten) (See [#358](https://github.com/0no-co/gql.tada/pull/358))
- When threading, transfer error properties to thread host
  Submitted by [@kitten](https://github.com/kitten) (See [#359](https://github.com/0no-co/gql.tada/pull/359))
- Add per-package readme files
  Submitted by [@kitten](https://github.com/kitten) (See [#363](https://github.com/0no-co/gql.tada/pull/363))
- Updated dependencies (See [#363](https://github.com/0no-co/gql.tada/pull/363))
  - @gql.tada/internal@1.0.6
  - @gql.tada/svelte-support@1.0.1
  - @gql.tada/vue-support@1.0.1

## 1.5.3

### Patch Changes

- Prevent `NodeNext` module resolution from being used over `Bundler` mode, since this is almost always a mistake
  Submitted by [@kitten](https://github.com/kitten) (See [#356](https://github.com/0no-co/gql.tada/pull/356))
- Support breaking changes in `@vue/language-core@2.0.28` (`getBasePlugins` renamed to `createPlugins`)
  Submitted by [@kitten](https://github.com/kitten) (See [#353](https://github.com/0no-co/gql.tada/pull/353))
- Bump stack trace limit to 25 when TypeScript is used, which requires a larger stack depths to debug properly
  Submitted by [@kitten](https://github.com/kitten) (See [#355](https://github.com/0no-co/gql.tada/pull/355))

## 1.5.2

### Patch Changes

- Updated dependencies (See [#350](https://github.com/0no-co/gql.tada/pull/350))
  - @gql.tada/internal@1.0.5

## 1.5.1

### Patch Changes

- Updated dependencies (See [#340](https://github.com/0no-co/gql.tada/pull/340))
  - @gql.tada/internal@1.0.4

## 1.5.0

### Minor Changes

- Disable field-usage tracking and the co-located fragment checking for vue/svelte
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#334](https://github.com/0no-co/gql.tada/pull/334))

### Patch Changes

- Updated dependencies (See [#334](https://github.com/0no-co/gql.tada/pull/334))
  - @gql.tada/internal@1.0.3

## 1.4.0

### Minor Changes

- Add `gql.tada/ts-plugin` to the init and doctor command
  Submitted by [@kitten](https://github.com/kitten) (See [#62](https://github.com/0no-co/gql.tada/pull/62))

### Patch Changes

- ⚠️ Fix regression omitting the exit status code from the CLI. Failing commands will now correctly output exit code `1` instead of `0` again
  Submitted by [@kitten](https://github.com/kitten) (See [#329](https://github.com/0no-co/gql.tada/pull/329))
- Updated dependencies (See [#62](https://github.com/0no-co/gql.tada/pull/62))
  - @gql.tada/internal@1.0.2

## 1.3.10

### Patch Changes

- Bump `@0no-co/graphqlsp` to `^1.12.8`
  Submitted by [@kitten](https://github.com/kitten) (See [`e6f8dbc`](https://github.com/0no-co/gql.tada/commit/e6f8dbc333e98f7f0c787941b592131a217cdb6c))
- Updated dependencies (See [#317](https://github.com/0no-co/gql.tada/pull/317))
  - @gql.tada/internal@1.0.1

## 1.3.9

### Patch Changes

- ⚠️ Fix Vue not transpiling to `.tsx` files properly due to missing SFC plugin
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#305](https://github.com/0no-co/gql.tada/pull/305))

## 1.3.8

### Patch Changes

- ⚠️ Fix typo on VSCode Syntax extension detection in `doctor` command
  Submitted by [@kitten](https://github.com/kitten) (See [#303](https://github.com/0no-co/gql.tada/pull/303))

## 1.3.7

### Patch Changes

- Support `@vue/language-core@^2.0.1`'s updated public API
  Submitted by [@kitten](https://github.com/kitten) (See [#301](https://github.com/0no-co/gql.tada/pull/301))

## 1.3.6

### Patch Changes

- ⚠️ Fix modules not being resolved correctly when using `turbo` with `pnpm`-installed `gql.tada`
  Submitted by [@kitten](https://github.com/kitten) (See [#298](https://github.com/0no-co/gql.tada/pull/298))

## 1.3.5

### Patch Changes

- Updated dependencies (See [#296](https://github.com/0no-co/gql.tada/pull/296) and [#295](https://github.com/0no-co/gql.tada/pull/295))
  - @gql.tada/internal@1.0.0

## 1.3.4

### Patch Changes

- Update CLI and `@gql.tada/internal` to variably support graphql `^15.5.0` in addition to the preferred v16, and include future support for v17
  Submitted by [@kitten](https://github.com/kitten) (See [#282](https://github.com/0no-co/gql.tada/pull/282))
- Disable output piping on GitHub CI, as it can't reliably be detected
  Submitted by [@kitten](https://github.com/kitten) (See [#286](https://github.com/0no-co/gql.tada/pull/286))
- Updated dependencies (See [#284](https://github.com/0no-co/gql.tada/pull/284) and [#282](https://github.com/0no-co/gql.tada/pull/282))
  - @gql.tada/internal@0.4.0

## 1.3.3

### Patch Changes

- Add missing fragment deduplication to `generate persisted` command's output and add document normalization, which can be disabled using the `--disable-normalization` argument
  Submitted by [@kitten](https://github.com/kitten) (See [#275](https://github.com/0no-co/gql.tada/pull/275))

## 1.3.2

### Patch Changes

- Updated dependencies (See [#270](https://github.com/0no-co/gql.tada/pull/270))
  - @gql.tada/internal@0.3.3

## 1.3.1

### Patch Changes

- Add missing default compiler options when instantiating TypeScript in `check`, `generate persisted`, and `turbo` commands
  Submitted by [@kitten](https://github.com/kitten) (See [#266](https://github.com/0no-co/gql.tada/pull/266))
- Updated dependencies (See [#268](https://github.com/0no-co/gql.tada/pull/268))
  - @gql.tada/internal@0.3.2

## 1.3.0

### Minor Changes

- Add multi-schema support to the CLI (See [RFC](https://github.com/0no-co/gql.tada/issues/248) for more details.) With multi-schema support, the configuration now accepts `schemas` as an option to set up multiple schemas that can be instantiated with `initGraphQLTada()` in parallel in the same codebase
  Submitted by [@kitten](https://github.com/kitten) (See [#261](https://github.com/0no-co/gql.tada/pull/261))
- Implement multi-schema support. Read more about it [in the v1.6.0 Devlog post](https://gql-tada.0no.co/devlog/2024-04-26).
  Submitted by undefined (See https://github.com/0no-co/gql.tada/pull/261)

### Patch Changes

- Upgrade to `@0no-co/graphqlsp@^0.12.0`
  Submitted by [@kitten](https://github.com/kitten) (See [#264](https://github.com/0no-co/gql.tada/pull/264))
- Updated dependencies (See https://github.com/0no-co/gql.tada/pull/261)
  - @gql.tada/internal@0.3.1

## 1.2.2

### Patch Changes

- Upgrade `@vue/language-core` and maintain backwards-compatibility
  Submitted by [@kitten](https://github.com/kitten) (See [#253](https://github.com/0no-co/gql.tada/pull/253))
- Instantiate TypeScript from project root rather than config path
  Submitted by [@kitten](https://github.com/kitten) (See [#254](https://github.com/0no-co/gql.tada/pull/254))
- Updated dependencies (See [#255](https://github.com/0no-co/gql.tada/pull/255))
  - @gql.tada/internal@0.2.4

## 1.2.1

### Patch Changes

- Refactor internal TypeScript instantiation (affects `turbo`, `check`, and `generate-persisted` commands)
  Submitted by [@kitten](https://github.com/kitten) (See [#247](https://github.com/0no-co/gql.tada/pull/247))
- ⚠️ Fix resolution of default lib path when libs aren't in standard location
  Submitted by [@kitten](https://github.com/kitten) (See [#251](https://github.com/0no-co/gql.tada/pull/251))
- ⚠️ Fix ESM build output file to be properly loadable
  Submitted by [@kitten](https://github.com/kitten) (See [#247](https://github.com/0no-co/gql.tada/pull/247))
- ⚠️ Fix log message of `generate schema` to correctly display schema rather than output
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#249](https://github.com/0no-co/gql.tada/pull/249))
- Updated dependencies (See [#247](https://github.com/0no-co/gql.tada/pull/247) and [#251](https://github.com/0no-co/gql.tada/pull/251))
  - @gql.tada/internal@0.2.3

## 1.2.0

### Minor Changes

- Add experimental support for `.svelte` files for the `turbo`, `generate-persisted`, and `check` commands. (Note: `@0no-co/graphqlsp` does not yet have support for Svelte, Vue & Volar)
  Submitted by [@kitten](https://github.com/kitten) (See [#241](https://github.com/0no-co/gql.tada/pull/241))
- Add support for `${configDir}` to directory path configs. When used in paths in our configuration, `${configDir}` will be substituted with the location of the main `tsconfig.json`
  Submitted by [@kitten](https://github.com/kitten) (See [#239](https://github.com/0no-co/gql.tada/pull/239))

### Patch Changes

- Updated dependencies (See [#239](https://github.com/0no-co/gql.tada/pull/239))
  - @gql.tada/internal@0.2.2

## 1.1.1

### Patch Changes

- Use the Vue SFC compiler's source-maps when looking up positions in its TypeScript file output
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#236](https://github.com/0no-co/gql.tada/pull/236))

## 1.1.0

### Minor Changes

- Add experimental support for `.vue` SFC files for the `turbo`, `generate-persisted`, and `check` commands. (**Note:** `@0no-co/graphqlsp` does not yet have support for Vue & Volar)
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#232](https://github.com/0no-co/gql.tada/pull/232))

### Patch Changes

- Add checks for VSCode extensions to `doctor` command. The command now outputs a warning if the GraphQL syntax plugin is missing or if the GraphQL Language service is installed and misconfigured
  Submitted by [@kitten](https://github.com/kitten) (See [#230](https://github.com/0no-co/gql.tada/pull/230))

## 1.0.3

### Patch Changes

- Add missing argument to `generate-output` command to force output the `.ts` format instead
  Submitted by [@kitten](https://github.com/kitten) (See [#227](https://github.com/0no-co/gql.tada/pull/227))
- ⚠️ Fix `generate-output` command outputting the `.d.ts` format when `.ts` extension was specified instead
  Submitted by [@llllvvuu](https://github.com/llllvvuu) (See [#225](https://github.com/0no-co/gql.tada/pull/225))

## 1.0.2

### Patch Changes

- Remove `null` cases from schema loaders, simplifying error handling in the CLI
  Submitted by [@kitten](https://github.com/kitten) (See [#214](https://github.com/0no-co/gql.tada/pull/214))
- Updated dependencies (See [#222](https://github.com/0no-co/gql.tada/pull/222) and [#214](https://github.com/0no-co/gql.tada/pull/214))
  - @gql.tada/internal@0.2.1

## 1.0.1

### Patch Changes

- ⚠️ Fix hash parsing in `generate-persisted` command
  Submitted by [@kitten](https://github.com/kitten) (See [#212](https://github.com/0no-co/gql.tada/pull/212))

## 1.0.0

**Read the full release announcement post at: https://gql-tada.0no.co/devlog/2024-04-15**

### Major Changes

- Add stdout-piping support in some commands and adjust command arguments for consistency
  Submitted by [@kitten](https://github.com/kitten) (See [#197](https://github.com/0no-co/gql.tada/pull/197))
- Add stylised log output and threading to commands
  Submitted by [@kitten](https://github.com/kitten) (See [#200](https://github.com/0no-co/gql.tada/pull/200))

### Minor Changes

- Add `gql-tada turbo` which will calculate all the types from `graphql()` calls so subsequent
  clones, ... won't have to calculate all the types
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#183](https://github.com/0no-co/gql.tada/pull/183))
- Implement `generate-persisted` as a way to go through all of the codebase and generate a persisted operations manifest
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#176](https://github.com/0no-co/gql.tada/pull/176))
- Support a second argument in `graphql.persisted` which accepts a `TadaDocumentNode` rather than passing a generic. This allows the document node to not be hidden, to still generate `documentId` via `gql.tada` without having to hide the document during runtime
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#188](https://github.com/0no-co/gql.tada/pull/188))
- Expose internal generate commands as functions exported by `@gql.tada/cli-utils` (restoring prior functionality)
  Submitted by [@kitten](https://github.com/kitten) (See [#207](https://github.com/0no-co/gql.tada/pull/207))
- Add `check` as a way to run the GraphQLSP diagnostics as part of our CLI
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#170](https://github.com/0no-co/gql.tada/pull/170))
- Add `doctor` command to diagnose common issues with the LSP and gql.tada
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#169](https://github.com/0no-co/gql.tada/pull/169))
- Add the `init` command for the CLI
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#182](https://github.com/0no-co/gql.tada/pull/182))
- Add `--tsconfig` option to the `check` command, update its log output, and add support for GitHub Actions annotations to it
  Submitted by [@kitten](https://github.com/kitten) (See [#199](https://github.com/0no-co/gql.tada/pull/199))
- Add annotations for GitHub actions to command outputs that report diagnostics
  Submitted by [@kitten](https://github.com/kitten) (See [#200](https://github.com/0no-co/gql.tada/pull/200))

### Patch Changes

- Remove interactive output in non-interactive environments
  Submitted by [@kitten](https://github.com/kitten) (See [#203](https://github.com/0no-co/gql.tada/pull/203))
- ⚠️ Fix `turbo` command reusing previously cached turbo typings. Instead, we now set a flag to disable the cache temporarily inside the command
  Submitted by [@kitten](https://github.com/kitten) (See [#208](https://github.com/0no-co/gql.tada/pull/208))
- Add bundled licenses of internalized modules
  Submitted by [@kitten](https://github.com/kitten) (See [#175](https://github.com/0no-co/gql.tada/pull/175))
- ⚠️ Fix crash in `generate turbo` command when `returnType.symbol` is undefined
  Submitted by [@kitten](https://github.com/kitten) (See [#205](https://github.com/0no-co/gql.tada/pull/205))
- Improve log output of `doctor` command
  Submitted by [@kitten](https://github.com/kitten) (See [#193](https://github.com/0no-co/gql.tada/pull/193))
- Updated dependencies (See [#184](https://github.com/0no-co/gql.tada/pull/184), [#175](https://github.com/0no-co/gql.tada/pull/175), [#170](https://github.com/0no-co/gql.tada/pull/170), [#192](https://github.com/0no-co/gql.tada/pull/192), [#185](https://github.com/0no-co/gql.tada/pull/185), and [#200](https://github.com/0no-co/gql.tada/pull/200))
  - @gql.tada/internal@0.2.0

## 0.3.3

### Patch Changes

- Updated dependencies (See [#172](https://github.com/0no-co/gql.tada/pull/172))
  - @gql.tada/internal@0.1.3

## 0.3.2

### Patch Changes

- Update CLI with new schema loaders
  Submitted by [@kitten](https://github.com/kitten) (See [#163](https://github.com/0no-co/gql.tada/pull/163))
- Update internal loader to merge them into one and incorporate `SchemaOrigin` parsing
  Submitted by [@kitten](https://github.com/kitten) (See [#165](https://github.com/0no-co/gql.tada/pull/165))
- Updated dependencies (See [#163](https://github.com/0no-co/gql.tada/pull/163), [#168](https://github.com/0no-co/gql.tada/pull/168), and [#165](https://github.com/0no-co/gql.tada/pull/165))
  - @gql.tada/internal@0.1.2

## 0.3.1

### Patch Changes

- Add `typescript` to `peerDependencies`
  Submitted by [@kitten](https://github.com/kitten) (See [#156](https://github.com/0no-co/gql.tada/pull/156))
- Updated dependencies (See [#156](https://github.com/0no-co/gql.tada/pull/156))
  - @gql.tada/internal@0.1.1

## 0.3.0

### Minor Changes

- Enable pre-processed introspection output by default (since it only applies to `d.ts` outputs)
  Submitted by [@kitten](https://github.com/kitten) (See [#155](https://github.com/0no-co/gql.tada/pull/155))
- Expose introspection output format generation from `@gql.tada/internal` and implement a new pre-processed output format, which pre-computes the output of the `mapIntrospection` type
  Submitted by [@kitten](https://github.com/kitten) (See [#150](https://github.com/0no-co/gql.tada/pull/150))
- Add `@gql.tada/internal` package to extract common logic between the CLI and the LSP
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#149](https://github.com/0no-co/gql.tada/pull/149))

### Patch Changes

- Updated dependencies (See [#150](https://github.com/0no-co/gql.tada/pull/150) and [#149](https://github.com/0no-co/gql.tada/pull/149))
  - @gql.tada/internal@0.1.0

## 0.2.0

### Minor Changes

- Abstract core logic for `generate-schema` and `generate-output` CLI commands into importable Node.js API's
  Submitted by [@matthewvolk](https://github.com/matthewvolk) (See [#135](https://github.com/0no-co/gql.tada/pull/135))

## 0.1.2

### Patch Changes

- ⚠️ Fix generate-schema not forwarding single header
  Submitted by [@deini](https://github.com/deini) (See [#131](https://github.com/0no-co/gql.tada/pull/131))

## 0.1.1

### Patch Changes

- Add `generate-schema` command which takes a URL | path to a JSON file and outputs a graphql schema. Example: `gql-tada generate-schema https://example.com ./schema.graphql --header 'authorization: bearer token'`
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#120](https://github.com/0no-co/gql.tada/pull/120))

## 0.1.0

### Minor Changes

- Add CLI entrypoint `gql-tada` capable of generating the types file without the LSP running
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#58](https://github.com/0no-co/gql.tada/pull/58))
