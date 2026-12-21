# gql.tada

## 1.11.7

### Patch Changes

- Allow TypeScript 7.1 prereleases (e.g. `typescript@7.1.0-beta`) as peer dependencies, which `^7.0.0` doesn't match, and make the `typescript` peer dependency optional for projects that only use tsrs
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#616](https://github.com/0no-co/gql.tada/pull/616))
- Updated dependencies (See [#616](https://github.com/0no-co/gql.tada/pull/616), [#625](https://github.com/0no-co/gql.tada/pull/625), [#616](https://github.com/0no-co/gql.tada/pull/616), [#616](https://github.com/0no-co/gql.tada/pull/616), and [#616](https://github.com/0no-co/gql.tada/pull/616))
  - @gql.tada/cli-utils@1.10.0
  - @gql.tada/internal@1.3.1

## 1.11.6

### Patch Changes

- Updated dependencies (See [#608](https://github.com/0no-co/gql.tada/pull/608))
  - @gql.tada/cli-utils@1.9.6

## 1.11.5

### Patch Changes

- ⚠️ Fix the type-level tokenizer treating a string's closing quote as escaped when it follows an escaped backslash (e.g. `"C:\\"`), which made the whole document's result type `never`
  Submitted by [@aliassar](https://github.com/aliassar) (See [#623](https://github.com/0no-co/gql.tada/pull/623))
- Parse `tsconfig.json` files without relying on the TypeScript compiler API so schema output generation works with the TypeScript 7 package
  Submitted by [@byrnehollander](https://github.com/byrnehollander) (See [#573](https://github.com/0no-co/gql.tada/pull/573))
- Updated dependencies (See [#620](https://github.com/0no-co/gql.tada/pull/620), [#610](https://github.com/0no-co/gql.tada/pull/610), [#573](https://github.com/0no-co/gql.tada/pull/573), [#603](https://github.com/0no-co/gql.tada/pull/603), and [#605](https://github.com/0no-co/gql.tada/pull/605))
  - @gql.tada/cli-utils@1.9.5
  - @gql.tada/internal@1.3.0

## 1.11.4

### Patch Changes

- Updated dependencies (See [#589](https://github.com/0no-co/gql.tada/pull/589), [#593](https://github.com/0no-co/gql.tada/pull/593), and [#597](https://github.com/0no-co/gql.tada/pull/597))
  - @gql.tada/cli-utils@1.9.4

## 1.11.3

### Patch Changes

- Updated dependencies (See [#575](https://github.com/0no-co/gql.tada/pull/575), [#579](https://github.com/0no-co/gql.tada/pull/579), and [#578](https://github.com/0no-co/gql.tada/pull/578))
  - @gql.tada/internal@1.2.2
  - @gql.tada/cli-utils@1.9.3

## 1.11.2

### Patch Changes

- Bump to `@0no-co/graphqlsp@^1.17.3` to include go-to-definition support
  Submitted by [@kitten](https://github.com/kitten) (See [#569](https://github.com/0no-co/gql.tada/pull/569))
- Updated dependencies (See [#569](https://github.com/0no-co/gql.tada/pull/569), [#566](https://github.com/0no-co/gql.tada/pull/566), and [#568](https://github.com/0no-co/gql.tada/pull/568))
  - @gql.tada/cli-utils@1.9.2
  - @gql.tada/internal@1.2.1

## 1.11.1

### Patch Changes

- Update to `@0no-co/graphqlsp@^1.17.2`
  Submitted by [@kitten](https://github.com/kitten) (See [#558](https://github.com/0no-co/gql.tada/pull/558))
- Updated dependencies (See [#558](https://github.com/0no-co/gql.tada/pull/558))
  - @gql.tada/cli-utils@1.9.1

## 1.11.0

### Minor Changes

- Add typed `readResult` testing utility, which, unlike `unsafe_readResult`, accepts fragments as an array and then becomes fully typed
  Submitted by [@kitten](https://github.com/kitten) (See [#555](https://github.com/0no-co/gql.tada/pull/555))
- Move testing functions API to `gql.tada/testing`, increasing separation. This isn't a breaking change as `maskFragments` and `unsafe_readResult` are (for now) re-exported from the main entrypoint
  Submitted by [@kitten](https://github.com/kitten) (See [#555](https://github.com/0no-co/gql.tada/pull/555))

### Patch Changes

- Updated dependencies (See [#556](https://github.com/0no-co/gql.tada/pull/556), [#554](https://github.com/0no-co/gql.tada/pull/554), and [#556](https://github.com/0no-co/gql.tada/pull/556))
  - @gql.tada/cli-utils@1.9.0
  - @gql.tada/internal@1.2.0

## 1.10.2

### Patch Changes

- Unroll tokenizer type into batch of 4 steps, which extends its range. This allows us to parse slightly longer documents with a very slight impact on parser performance. This means we're now bound by the parser/selection type depth, instead of by the tokenizer
  Submitted by [@kitten](https://github.com/kitten) (See [#551](https://github.com/0no-co/gql.tada/pull/551))
- Update to `@0no-co/graphqlsp@^1.17.1`
  Submitted by [@kitten](https://github.com/kitten) (See [#553](https://github.com/0no-co/gql.tada/pull/553))
- Updated dependencies (See [#553](https://github.com/0no-co/gql.tada/pull/553))
  - @gql.tada/cli-utils@1.8.2

## 1.10.1

### Patch Changes

- Upgrade `@0no-co/graphqlsp`
  Submitted by [@kitten](https://github.com/kitten) (See [#549](https://github.com/0no-co/gql.tada/pull/549))
- Updated dependencies (See [#549](https://github.com/0no-co/gql.tada/pull/549))
  - @gql.tada/cli-utils@1.8.1

## 1.10.0

### Minor Changes

- Bump minor version
  Submitted by [@kitten](https://github.com/kitten) (See [`97cc2c7`](https://github.com/0no-co/gql.tada/commit/97cc2c79830ba3651bc585d67e03e1c7361da76e))

### Patch Changes

- Upgrade `@0no-co/graphqlsp` to `^1.16.0` and use `findAllCallExpressions`' new `collectFragments: false` option in the `turbo` command, replacing the plugin-info proxy that previously disabled fragment definition lookups. This also picks up graphqlsp's memoized gql.tada type probe, which reduces type checker work for non-GraphQL calls during call discovery
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#539](https://github.com/0no-co/gql.tada/pull/539))
- Upgrade graphql.web
  Submitted by [@kitten](https://github.com/kitten) (See [#548](https://github.com/0no-co/gql.tada/pull/548))
- Improve the type-level GraphQL parser's TypeScript checker performance by dispatching from leading tokens and skipping parser branches that cannot match
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#542](https://github.com/0no-co/gql.tada/pull/542))
- Updated dependencies (See [#535](https://github.com/0no-co/gql.tada/pull/535), [#539](https://github.com/0no-co/gql.tada/pull/539), [#538](https://github.com/0no-co/gql.tada/pull/538), [#541](https://github.com/0no-co/gql.tada/pull/541), [#546](https://github.com/0no-co/gql.tada/pull/546), [#548](https://github.com/0no-co/gql.tada/pull/548), [`97cc2c7`](https://github.com/0no-co/gql.tada/commit/97cc2c79830ba3651bc585d67e03e1c7361da76e), [#537](https://github.com/0no-co/gql.tada/pull/537), [#545](https://github.com/0no-co/gql.tada/pull/545), [#547](https://github.com/0no-co/gql.tada/pull/547), and [#540](https://github.com/0no-co/gql.tada/pull/540))
  - @gql.tada/cli-utils@1.8.0
  - @gql.tada/internal@1.1.0

## 1.9.3

### Patch Changes

- Prepare TypeScript compatibility checks for TS 6 latest and the native `tsgo` preview by modernizing tsconfig module resolution and widening TypeScript peer ranges through TS 8
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#522](https://github.com/0no-co/gql.tada/pull/522))
- Reduce type instantiations in tokenizer types
  Submitted by [@kitten](https://github.com/kitten) (See [#532](https://github.com/0no-co/gql.tada/pull/532))
- Updated dependencies (See [#516](https://github.com/0no-co/gql.tada/pull/516), [#522](https://github.com/0no-co/gql.tada/pull/522), [#531](https://github.com/0no-co/gql.tada/pull/531), [#534](https://github.com/0no-co/gql.tada/pull/534), [#529](https://github.com/0no-co/gql.tada/pull/529), and [#533](https://github.com/0no-co/gql.tada/pull/533))
  - @gql.tada/cli-utils@1.7.4
  - @gql.tada/internal@1.0.10

## 1.9.2

### Patch Changes

- Add support for TS v6 in peer-deps
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#514](https://github.com/0no-co/gql.tada/pull/514))
- Updated dependencies (See [#514](https://github.com/0no-co/gql.tada/pull/514))
  - @gql.tada/cli-utils@1.7.3
  - @gql.tada/internal@1.0.9

## 1.9.1

### Patch Changes

- Use function overloads for the turbo cache to skip `parseDocument` during batch typechecking
  Submitted by [@EDjur](https://github.com/EDjur) (See [#511](https://github.com/0no-co/gql.tada/pull/511))

## 1.9.0

### Minor Changes

- Support parsing executable descriptions
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#479](https://github.com/0no-co/gql.tada/pull/479))

### Patch Changes

- Updated dependencies (See [#481](https://github.com/0no-co/gql.tada/pull/481))
  - @gql.tada/cli-utils@1.7.2

## 1.8.13

### Patch Changes

- Updated dependencies (See [#472](https://github.com/0no-co/gql.tada/pull/472))
  - @gql.tada/cli-utils@1.7.1

## 1.8.12

### Patch Changes

- Updated dependencies (See [#461](https://github.com/0no-co/gql.tada/pull/461) and [#460](https://github.com/0no-co/gql.tada/pull/460))
  - @gql.tada/cli-utils@1.7.0

## 1.8.11

### Patch Changes

- ⚠️ Fix in-type tokenizer to support trailing comments
  Submitted by [@kitten](https://github.com/kitten) (See [#449](https://github.com/0no-co/gql.tada/pull/449))

## 1.8.10

### Patch Changes

- Updated dependencies (See [#409](https://github.com/0no-co/gql.tada/pull/409) and [#401](https://github.com/0no-co/gql.tada/pull/401))
  - @gql.tada/cli-utils@1.6.3

## 1.8.9

### Patch Changes

- Add missing setter to `loc` property
  Submitted by [@kitten](https://github.com/kitten) (See [#400](https://github.com/0no-co/gql.tada/pull/400))

## 1.8.8

### Patch Changes

- Add `loc` getter to parsed `DocumentNode` fragment outputs to ensure that using fragments created by `gql.tada`'s `graphql()` function with `graphql-tag` doesn't crash. `graphql-tag` does not treat the `DocumentNode.loc` property as optional on interpolations, which leads to intercompatibility issues
  Submitted by [@kitten](https://github.com/kitten) (See [#396](https://github.com/0no-co/gql.tada/pull/396))

## 1.8.7

### Patch Changes

- Update internal type signature of `initGraphQLTada<>()` function and include `initGraphQLTada<Setup>` alias type. This alias type makes it more intuitive to declare types the return type of `initGraphQLTada()`, since it mirrors the same name
  Submitted by [@kitten](https://github.com/kitten) (See [#377](https://github.com/0no-co/gql.tada/pull/377))
- Updated dependencies (See [#386](https://github.com/0no-co/gql.tada/pull/386) and [#388](https://github.com/0no-co/gql.tada/pull/388))
  - @gql.tada/internal@1.0.8
  - @gql.tada/cli-utils@1.6.2

## 1.8.6

### Patch Changes

- Remove redundant `never` default on `readFragment<Document>()` signature (explicit generic passed)
  Submitted by [@kitten](https://github.com/kitten) (See [#371](https://github.com/0no-co/gql.tada/pull/371))
- Upgrade dependencies
  Submitted by [@kitten](https://github.com/kitten) (See [#373](https://github.com/0no-co/gql.tada/pull/373))
- Allow `readFragment(doc, data)` to narrow output's `__typename`s by the input type
  Submitted by [@kitten](https://github.com/kitten) (See [#372](https://github.com/0no-co/gql.tada/pull/372))
- Add `__typename` narrowing of unmasked interface fragment spreads, which could otherwise lead to confusion. This usually is relevant when the parent selection set forgets to include a `__typename` selection
  Submitted by [@kitten](https://github.com/kitten) (See [#368](https://github.com/0no-co/gql.tada/pull/368))
- Improve type output readability for interfaces with narrowed types
  Submitted by [@kitten](https://github.com/kitten) (See [#370](https://github.com/0no-co/gql.tada/pull/370))
- Updated dependencies (See [#373](https://github.com/0no-co/gql.tada/pull/373))
  - @gql.tada/cli-utils@1.6.1
  - @gql.tada/internal@1.0.7

## 1.8.5

### Patch Changes

- Updated dependencies (See [#361](https://github.com/0no-co/gql.tada/pull/361), [#358](https://github.com/0no-co/gql.tada/pull/358), [#359](https://github.com/0no-co/gql.tada/pull/359), and [#363](https://github.com/0no-co/gql.tada/pull/363))
  - @gql.tada/cli-utils@1.6.0
  - @gql.tada/internal@1.0.6

## 1.8.4

### Patch Changes

- Updated dependencies (See [#356](https://github.com/0no-co/gql.tada/pull/356), [#353](https://github.com/0no-co/gql.tada/pull/353), and [#355](https://github.com/0no-co/gql.tada/pull/355))
  - @gql.tada/cli-utils@1.5.3

## 1.8.3

### Patch Changes

- Extend `readFragment` types to allow `| {}` optional fragments to be matched. When a fragment is annotated with a directive making it optional (such as `@include`, `@skip`, or `@defer`) then its typed as optional. `readFragment` previously didn't know how to match these types, but it will now match `T | {}` and infer the type as such
  Submitted by [@kitten](https://github.com/kitten) (See [#349](https://github.com/0no-co/gql.tada/pull/349))
- Updated dependencies (See [#350](https://github.com/0no-co/gql.tada/pull/350))
  - @gql.tada/internal@1.0.5
  - @gql.tada/cli-utils@1.5.2

## 1.8.2

### Patch Changes

- Updated dependencies (See [#340](https://github.com/0no-co/gql.tada/pull/340))
  - @gql.tada/internal@1.0.4
  - @gql.tada/cli-utils@1.5.1

## 1.8.1

### Patch Changes

- Updated dependencies (See [#334](https://github.com/0no-co/gql.tada/pull/334) and [#334](https://github.com/0no-co/gql.tada/pull/334))
  - @gql.tada/internal@1.0.3
  - @gql.tada/cli-utils@1.5.0

## 1.8.0

### Minor Changes

- Add `gql.tada/ts-plugin` alias for `@0no-co/graphqlsp`
  Submitted by [@kitten](https://github.com/kitten) (See [#62](https://github.com/0no-co/gql.tada/pull/62))

### Patch Changes

- ⚠️ Fix `@defer`, `@skip`, and `@include` optional fragments causing types to become exponentially more complex to evaluate, causing a recursive type error. Instead, merging field types and sub-selections from fragments is now separated, as needed
  Submitted by [@kitten](https://github.com/kitten) (See [#319](https://github.com/0no-co/gql.tada/pull/319))
- Updated dependencies (See [#62](https://github.com/0no-co/gql.tada/pull/62), [#329](https://github.com/0no-co/gql.tada/pull/329), and [#62](https://github.com/0no-co/gql.tada/pull/62))
  - @gql.tada/cli-utils@1.4.0
  - @gql.tada/internal@1.0.2

## 1.7.6

### Patch Changes

- Updated dependencies (See [`e6f8dbc`](https://github.com/0no-co/gql.tada/commit/e6f8dbc333e98f7f0c787941b592131a217cdb6c) and [#317](https://github.com/0no-co/gql.tada/pull/317))
  - @gql.tada/cli-utils@1.3.10
  - @gql.tada/internal@1.0.1

## 1.7.5

### Patch Changes

- ⚠️ Fix Vue not transpiling to `.tsx` files properly due to missing SFC plugin
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#305](https://github.com/0no-co/gql.tada/pull/305))
- Updated dependencies (See [#305](https://github.com/0no-co/gql.tada/pull/305))
  - @gql.tada/cli-utils@1.3.9

## 1.7.4

### Patch Changes

- Updated dependencies (See [#303](https://github.com/0no-co/gql.tada/pull/303))
  - @gql.tada/cli-utils@1.3.8

## 1.7.3

### Patch Changes

- Updated dependencies (See [#301](https://github.com/0no-co/gql.tada/pull/301))
  - @gql.tada/cli-utils@1.3.7

## 1.7.2

### Patch Changes

- Updated dependencies (See [#298](https://github.com/0no-co/gql.tada/pull/298))
  - @gql.tada/cli-utils@1.3.6

## 1.7.1

### Patch Changes

- Updated dependencies (See [#296](https://github.com/0no-co/gql.tada/pull/296) and [#295](https://github.com/0no-co/gql.tada/pull/295))
  - @gql.tada/internal@1.0.0
  - @gql.tada/cli-utils@1.3.5

## 1.7.0

### Minor Changes

- Add support for `oneOf` input objects as specified in [the RFC](https://github.com/graphql/graphql-spec/pull/825)
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#284](https://github.com/0no-co/gql.tada/pull/284))

### Patch Changes

- Updated dependencies (See [#284](https://github.com/0no-co/gql.tada/pull/284), [#282](https://github.com/0no-co/gql.tada/pull/282), and [#286](https://github.com/0no-co/gql.tada/pull/286))
  - @gql.tada/internal@0.4.0
  - @gql.tada/cli-utils@1.3.4

## 1.6.3

### Patch Changes

- Updated dependencies (See [#275](https://github.com/0no-co/gql.tada/pull/275))
  - @gql.tada/cli-utils@1.3.3

## 1.6.2

### Patch Changes

- Updated dependencies (See [#270](https://github.com/0no-co/gql.tada/pull/270))
  - @gql.tada/internal@0.3.3
  - @gql.tada/cli-utils@1.3.2

## 1.6.1

### Patch Changes

- Updated dependencies (See [#266](https://github.com/0no-co/gql.tada/pull/266) and [#268](https://github.com/0no-co/gql.tada/pull/268))
  - @gql.tada/cli-utils@1.3.1
  - @gql.tada/internal@0.3.2

## 1.6.0

### Minor Changes

- Implement multi-schema support. Read more about it [in the v1.6.0 Devlog post](https://gql-tada.0no.co/devlog/2024-04-26).
  Submitted by undefined (See https://github.com/0no-co/gql.tada/pull/261)

### Patch Changes

- Updated dependencies (See [#264](https://github.com/0no-co/gql.tada/pull/264), [#261](https://github.com/0no-co/gql.tada/pull/261), and https://github.com/0no-co/gql.tada/pull/261)
  - @gql.tada/cli-utils@1.3.0
  - @gql.tada/internal@0.3.1

## 1.5.8

### Patch Changes

- Updated dependencies (See [#255](https://github.com/0no-co/gql.tada/pull/255), [#253](https://github.com/0no-co/gql.tada/pull/253), and [#254](https://github.com/0no-co/gql.tada/pull/254))
  - @gql.tada/internal@0.2.4
  - @gql.tada/cli-utils@1.2.2

## 1.5.7

### Patch Changes

- Switch between ESM and CJS when running CLI
  Submitted by [@kitten](https://github.com/kitten) (See [#252](https://github.com/0no-co/gql.tada/pull/252))
- Updated dependencies (See [#247](https://github.com/0no-co/gql.tada/pull/247), [#251](https://github.com/0no-co/gql.tada/pull/251), [#247](https://github.com/0no-co/gql.tada/pull/247), [#249](https://github.com/0no-co/gql.tada/pull/249), and [#251](https://github.com/0no-co/gql.tada/pull/251))
  - @gql.tada/cli-utils@1.2.1
  - @gql.tada/internal@0.2.3

## 1.5.6

### Patch Changes

- Ensure that `graphql.scalar()` accepts value arguments as-is, so excess properties trigger an error
  Submitted by [@kitten](https://github.com/kitten) (See [#243](https://github.com/0no-co/gql.tada/pull/243))
- Updated dependencies (See [#241](https://github.com/0no-co/gql.tada/pull/241), [#239](https://github.com/0no-co/gql.tada/pull/239), and [#239](https://github.com/0no-co/gql.tada/pull/239))
  - @gql.tada/cli-utils@1.2.0
  - @gql.tada/internal@0.2.2

## 1.5.5

### Patch Changes

- Updated dependencies (See [#236](https://github.com/0no-co/gql.tada/pull/236))
  - @gql.tada/cli-utils@1.1.1

## 1.5.4

### Patch Changes

- Updated dependencies (See [#232](https://github.com/0no-co/gql.tada/pull/232) and [#230](https://github.com/0no-co/gql.tada/pull/230))
  - @gql.tada/cli-utils@1.1.0

## 1.5.3

### Patch Changes

- Updated dependencies (See [#227](https://github.com/0no-co/gql.tada/pull/227) and [#225](https://github.com/0no-co/gql.tada/pull/225))
  - @gql.tada/cli-utils@1.0.3

## 1.5.2

### Patch Changes

- ⚠️ Fix `readFragment` falling back to `any` type when called with invalid data or invalid type
  Submitted by [@kitten](https://github.com/kitten) (See [#216](https://github.com/0no-co/gql.tada/pull/216))
- Updated dependencies (See [#222](https://github.com/0no-co/gql.tada/pull/222) and [#214](https://github.com/0no-co/gql.tada/pull/214))
  - @gql.tada/internal@0.2.1
  - @gql.tada/cli-utils@1.0.2

## 1.5.1

### Patch Changes

- Updated dependencies (See [#212](https://github.com/0no-co/gql.tada/pull/212))
  - @gql.tada/cli-utils@1.0.1

## 1.5.0

**Read the full release announcement post at: https://gql-tada.0no.co/devlog/2024-04-15**

### Minor Changes

- Allow GraphQL enum types to be remapped with the `scalars` configuration option
  Submitted by [@kitten](https://github.com/kitten) (See [#184](https://github.com/0no-co/gql.tada/pull/184))
- Support a second argument in `graphql.persisted` which accepts a `TadaDocumentNode` rather than passing a generic. This allows the document node to not be hidden, to still generate `documentId` via `gql.tada` without having to hide the document during runtime
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#188](https://github.com/0no-co/gql.tada/pull/188))

### Patch Changes

- ⚠️ Fix `turbo` command reusing previously cached turbo typings. Instead, we now set a flag to disable the cache temporarily inside the command
  Submitted by [@kitten](https://github.com/kitten) (See [#208](https://github.com/0no-co/gql.tada/pull/208))
- Updated dependencies (See [#203](https://github.com/0no-co/gql.tada/pull/203), [#208](https://github.com/0no-co/gql.tada/pull/208), [#184](https://github.com/0no-co/gql.tada/pull/184), [#197](https://github.com/0no-co/gql.tada/pull/197), [#183](https://github.com/0no-co/gql.tada/pull/183), [#175](https://github.com/0no-co/gql.tada/pull/175), [#176](https://github.com/0no-co/gql.tada/pull/176), [#188](https://github.com/0no-co/gql.tada/pull/188), [#207](https://github.com/0no-co/gql.tada/pull/207), [#205](https://github.com/0no-co/gql.tada/pull/205), [#200](https://github.com/0no-co/gql.tada/pull/200), [#170](https://github.com/0no-co/gql.tada/pull/170), [#169](https://github.com/0no-co/gql.tada/pull/169), [#192](https://github.com/0no-co/gql.tada/pull/192), [#185](https://github.com/0no-co/gql.tada/pull/185), [#182](https://github.com/0no-co/gql.tada/pull/182), [#193](https://github.com/0no-co/gql.tada/pull/193), [#199](https://github.com/0no-co/gql.tada/pull/199), [#200](https://github.com/0no-co/gql.tada/pull/200), and [#200](https://github.com/0no-co/gql.tada/pull/200))
  - @gql.tada/cli-utils@1.0.0
  - @gql.tada/internal@0.2.0

## 1.4.3

### Patch Changes

- Updated dependencies (See [#172](https://github.com/0no-co/gql.tada/pull/172))
  - @gql.tada/internal@0.1.3
  - @gql.tada/cli-utils@0.3.3

## 1.4.2

### Patch Changes

- Upgrade `@0no-co/graphql.web` to `1.0.5`
  Submitted by [@kitten](https://github.com/kitten) (See [#168](https://github.com/0no-co/gql.tada/pull/168))
- Updated dependencies (See [#163](https://github.com/0no-co/gql.tada/pull/163), [#168](https://github.com/0no-co/gql.tada/pull/168), [#163](https://github.com/0no-co/gql.tada/pull/163), and [#165](https://github.com/0no-co/gql.tada/pull/165))
  - @gql.tada/internal@0.1.2
  - @gql.tada/cli-utils@0.3.2

## 1.4.1

### Patch Changes

- Improve type inference performance of hot-path that computes fragment spreads. The `getFragmentsOfDocuments` type has been refactored and will now have a lower impact on performance
  Submitted by [@kitten](https://github.com/kitten) (See [#159](https://github.com/0no-co/gql.tada/pull/159))
- Add `typescript` to `peerDependencies`
  Submitted by [@kitten](https://github.com/kitten) (See [#156](https://github.com/0no-co/gql.tada/pull/156))
- Updated dependencies (See [#156](https://github.com/0no-co/gql.tada/pull/156))
  - @gql.tada/cli-utils@0.3.1
  - @gql.tada/internal@0.1.1

## 1.4.0

### Minor Changes

- Accept a pre-processed schema when setting up `gql.tada` for the `AbstractSetupSchema.introspection` option. This allows us to map an `IntrospectionQuery` ahead of time
  Submitted by [@kitten](https://github.com/kitten) (See [#147](https://github.com/0no-co/gql.tada/pull/147))
- Add `@gql.tada/internal` package to extract common logic between the CLI and the LSP
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#149](https://github.com/0no-co/gql.tada/pull/149))
- Change the default scalar type of `ID` to be `string`, as [the GraphQL spec](https://spec.graphql.org/October2021/#sec-ID) recommends it to serialize to a string
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#146](https://github.com/0no-co/gql.tada/pull/146))

### Patch Changes

- Remove `stringLiteral` generic constraint, causing errors depending on TypeScript version
  Submitted by [@kitten](https://github.com/kitten) (See [#151](https://github.com/0no-co/gql.tada/pull/151))
- Updated dependencies (See [#155](https://github.com/0no-co/gql.tada/pull/155), [#150](https://github.com/0no-co/gql.tada/pull/150), and [#149](https://github.com/0no-co/gql.tada/pull/149))
  - @gql.tada/cli-utils@0.3.0
  - @gql.tada/internal@0.1.0

## 1.3.6

### Patch Changes

- ⚠️ Fix tokenizer not handling repeated digits for floats
  Submitted by [@kitten](https://github.com/kitten) (See [#140](https://github.com/0no-co/gql.tada/pull/140))

## 1.3.5

### Patch Changes

- Updated dependencies (See [#135](https://github.com/0no-co/gql.tada/pull/135))
  - @gql.tada/cli-utils@0.2.0

## 1.3.4

### Patch Changes

- Updated dependencies (See [#131](https://github.com/0no-co/gql.tada/pull/131))
  - @gql.tada/cli-utils@0.1.2

## 1.3.3

### Patch Changes

- Replace redundant `$tada.ref` value on `$tada.fragmentRefs` definitions for masked fragments with typename string literal. The record for fragment masks is already namespaced, so there wasn't a need to use a symbol value here, and this further increases readability and usefulness
  Submitted by [@kitten](https://github.com/kitten) (See [#126](https://github.com/0no-co/gql.tada/pull/126))
- Allow `readFragment()` to accept the document as a generic rather than a (runtime value) argument. This replaces the complex mapping type for input arguments, and hence drops the (undocumented) support for nested arrays being passed to it
  Submitted by [@kitten](https://github.com/kitten) (See [#128](https://github.com/0no-co/gql.tada/pull/128))

## 1.3.2

### Patch Changes

- ⚠️ Fix tokenizer hitting tail recursion limit by recursing on each ignored token
  Submitted by [@kitten](https://github.com/kitten) (See [#125](https://github.com/0no-co/gql.tada/pull/125))
- Allow `readFragment` to be called again on an already unmasked fragment
  Submitted by [@kitten](https://github.com/kitten) (See [#124](https://github.com/0no-co/gql.tada/pull/124))
- Re-export `DocumentDecoration`
  Submitted by [@kitten](https://github.com/kitten) (See [#113](https://github.com/0no-co/gql.tada/pull/113))
- Updated dependencies (See [#120](https://github.com/0no-co/gql.tada/pull/120))
  - @gql.tada/cli-utils@0.1.1

## 1.3.1

### Patch Changes

- Refactor internal GraphQL document parser to use a tokenizer phase, which further utilizes TypeScript’s tail recursion optimization. This should help to further improve type inference performance
  Submitted by [@kitten](https://github.com/kitten) (See [#111](https://github.com/0no-co/gql.tada/pull/111))

## 1.3.0

### Minor Changes

- Add CLI entrypoint `gql-tada` capable of generating the types file without the LSP running
  Submitted by [@JoviDeCroock](https://github.com/JoviDeCroock) (See [#58](https://github.com/0no-co/gql.tada/pull/58))
- Add `graphql.persisted()` to create an API for persisted documents that omits a query’s definitions from the output bundle
  Submitted by [@kitten](https://github.com/kitten) (See [#98](https://github.com/0no-co/gql.tada/pull/98))

### Patch Changes

- Allow `graphql.scalar` to resolve types for input objects
  Submitted by [@kitten](https://github.com/kitten) (See [#97](https://github.com/0no-co/gql.tada/pull/97))
- Address performance cliff for `getDocumentNode` inference and object-flattening utilities
  Submitted by [@kitten](https://github.com/kitten) (See [#107](https://github.com/0no-co/gql.tada/pull/107))
- Refactor type unwrapping for `NON_NULL` field types (with `@_optional` and `@_required`), input types, and variable types
  Submitted by [@kitten](https://github.com/kitten) (See [#104](https://github.com/0no-co/gql.tada/pull/104))
- ⚠️ Fix `$tada` not being exported, which can cause projects with `isolatedModules: true` set from building
  Submitted by [@kitten](https://github.com/kitten) (See [#99](https://github.com/0no-co/gql.tada/pull/99))
- ⚠️ Fix schema pathname resolution in CLI
  Submitted by [@wyattades](https://github.com/wyattades) (See [#82](https://github.com/0no-co/gql.tada/pull/82))
- Add `disableMasking` flag to allow fragment masking to be disabled. When this is set to `true` on the `setupSchema` interface, fragments won’t be masked, which imitates the behaviour you’d see when adding `@_unmask` to every single one of your fragments. This is currently considered a preview feature
  Submitted by [@kitten](https://github.com/kitten) (See [#69](https://github.com/0no-co/gql.tada/pull/69))
- Keep the possible types that are iterated through narrow through repeated abstract type fragment spreads, and provide an optional `__typename?: PossibleType` field by default so the type checker has an exact property to merge types on
  Submitted by [@kitten](https://github.com/kitten) (See [#102](https://github.com/0no-co/gql.tada/pull/102))
- Handle inference of input object fields with missing `defaultValue` properties in introspection
  Submitted by [@llllvvuu](https://github.com/llllvvuu) (See [#101](https://github.com/0no-co/gql.tada/pull/101))
- Add missing support for input object fields with default values. Previously, input object fields with default values were still marked as required in variables
  Submitted by [@kitten](https://github.com/kitten) (See [#73](https://github.com/0no-co/gql.tada/pull/73))
- Refactor several internal utility types
  Submitted by [@kitten](https://github.com/kitten) (See [#68](https://github.com/0no-co/gql.tada/pull/68))
- Updated dependencies (See [#58](https://github.com/0no-co/gql.tada/pull/58))
  - @gql.tada/cli-utils@0.1.0

## 1.2.1

### Patch Changes

- Remove type name constraint from `graphql.scalar`’s type name to improve type checking performance
  Submitted by [@kitten](https://github.com/kitten) (See [#53](https://github.com/0no-co/gql.tada/pull/53))
- Improve performance of several smaller types (Thank you, [@deathemperor](https://github.com/deathemperor) & [@HaiNNT](https://github.com/HaiNNT))
  Submitted by [@kitten](https://github.com/kitten) (See [#51](https://github.com/0no-co/gql.tada/pull/51))

## 1.2.0

### Minor Changes

- Add `maskFragments` to cast data to fragment masks of a given set of fragments
  Submitted by [@kitten](https://github.com/kitten) (See [#43](https://github.com/0no-co/gql.tada/pull/43))
- Add `graphql.scalar()` utility to retrieve or type check the type of scalars and enums
  Submitted by [@kitten](https://github.com/kitten) (See [#45](https://github.com/0no-co/gql.tada/pull/45))
- Add `unsafe_readResult` to unsafely cast data to the result data of a given document
  Submitted by [@kitten](https://github.com/kitten) (See [#43](https://github.com/0no-co/gql.tada/pull/43))

### Patch Changes

- Tighten up type strictness to not accept operation documents where fragment documents are expected
  Submitted by [@kitten](https://github.com/kitten) (See [#41](https://github.com/0no-co/gql.tada/pull/41))

## 1.1.0

### Minor Changes

- Support `@_optional` and `@_required` directives on fields overriding the field types.
  When used, `@_required` can turn a nullable type into a non-nullable, and `@_optional`
  can turn non-nullable fields into nullable ones. (See [“Client-Controlled Nullability” in Graphcache for an example of a client implementing this.](https://formidable.com/open-source/urql/docs/graphcache/local-directives/#client-controlled-nullability))
  Submitted by [@kitten](https://github.com/kitten) (See [#32](https://github.com/0no-co/gql.tada/pull/32))
- Add support for `@_unmask` directive on fragments causing the fragment type to not be masked. `FragmentOf<>` will return the full result type of fragments when they’re annotated with `@_unmask` and spreading these unmasked fragments into parent documents will use their full type
  Submitted by [@kitten](https://github.com/kitten) (See [#31](https://github.com/0no-co/gql.tada/pull/31))

### Patch Changes

- Format `TadaDocumentNode` output’s third generic differently. The output of fragment definitions will now be more readable (e.g. `{ fragment: 'Name', on: 'Type', masked: true }`)
  Submitted by [@kitten](https://github.com/kitten) (See [#31](https://github.com/0no-co/gql.tada/pull/31))
- Improve performance of selection and variables inference
  Submitted by [@kitten](https://github.com/kitten) (See [#35](https://github.com/0no-co/gql.tada/pull/35))
- Improve performance of GraphQL document parser
  Submitted by [@kitten](https://github.com/kitten) (See [#34](https://github.com/0no-co/gql.tada/pull/34))

## 1.0.3

### Patch Changes

- Prevent type inference for schemas with “huge” root types (i.e. types with an excessive amount of fields) from failing introspection mapping
  Submitted by [@kitten](https://github.com/kitten) (See [#25](https://github.com/0no-co/gql.tada/pull/25))
- Remove redundant constraint on `IntrospectionQuery` data. When the full type is used as an `extends`, the input type (which can be a huge schema), is checked against this type, which forces a full evaluation. This means that TypeScript may spend multiple seconds in `recursiveTypeRelatedTo`. This work has been eliminated and should help performance
  Submitted by [@kitten](https://github.com/kitten) (See [#26](https://github.com/0no-co/gql.tada/pull/26))

## 1.0.2

### Patch Changes

- ⚠️ Fix `readFragment()` not inferring the types of complex fragments, i.e. fragments that derive with a union type
  Submitted by [@kitten](https://github.com/kitten) (See [#15](https://github.com/0no-co/gql.tada/pull/15))
- Make `$tada.fragmentRefs` property required. Previously, this was optional (to mirror what GCG’s client-preset does). However, this can lead to invalid checks in `readFragment`, as it would be able to match types that don’t actually match the fragment refs
  Submitted by [@kitten](https://github.com/kitten) (See [#18](https://github.com/0no-co/gql.tada/pull/18))

## 1.0.1

### Patch Changes

- ⚠️ Fix `__typename` literal string not being exact and instead a union of possible types, when the `__typename` field is put onto an abstract type’s selection set
  Submitted by [@kitten](https://github.com/kitten) (See [#11](https://github.com/0no-co/gql.tada/pull/11))

## 1.0.0

**Initial Release**

`gql.tada` is a GraphQL document authoring library, inferring the result and variables types
of GraphQL queries and fragments in the TypeScript type system. It derives the types for your
GraphQL queries on the fly allowing you to write type-safe GraphQL documents quickly.

To get started, check out the [documentation’s “Get Started” section.](https://gql-tada.0no.co/)
