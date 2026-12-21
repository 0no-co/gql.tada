---
'@gql.tada/cli-utils': minor
---

Support `gql.tada generate persisted`, `gql.tada scan`, `gql.tada turbo` and `gql.tada doctor` on TypeScript 7.1 and tsrs. Like `gql.tada check`, these commands run on TypeScript's new programmatic API with `typescript@>=7` installed, or only `tsrs`, and accept `--compiler` and `--runExternalCode`. This requires `@0no-co/graphqlsp@>=1.20.0`.

On TypeScript 7.1, `.vue` and `.svelte` files are read through the project's content mappers (e.g. `@vue/content-mapper`), which run with `--runExternalCode`. The commands now note when content-mapped files are skipped, and `gql.tada doctor` warns about `.vue` and `.svelte` files without a content mapper.

The turbo cache's document hashes now include the compiler options that change documents' types, since `strict` defaults to `true` from TypeScript 6 on, so existing turbo caches are regenerated once.
