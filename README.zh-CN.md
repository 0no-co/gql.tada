[English](README.md) | 简体中文

<div align="center">
  <h2>gql.tada 🪄</h2>
  <strong>面向 TypeScript 的魔法级 GraphQL 查询引擎</strong>
  <br />
  <br />
  <a href="https://github.com/0no-co/gql.tada/actions/workflows/release.yml"><img alt="CI Status" src="https://github.com/0no-co/gql.tada/actions/workflows/release.yml/badge.svg?branch=main" /></a>
  <a href="https://urql.dev/discord"><img alt="Discord" src="https://img.shields.io/discord/1082378892523864074?color=7389D8&label&logo=discord&logoColor=ffffff" /></a>
  <br />
  <br />
</div>

`gql.tada` 是一个 GraphQL 文档编写库，它在 TypeScript 类型系统中推断 GraphQL 查询与片段的结果类型和变量类型。它会实时推导你的 GraphQL 查询的类型，让你能够快速编写类型安全的 GraphQL 文档。

简而言之，`gql.tada` 可以：

- 在 TypeScript 类型系统中解析你的 GraphQL 文档
- 使用内省得到的 schema 和标量配置来推导 schema
- 结合 schema 将你的 GraphQL 查询与片段映射为结果类型和变量类型
- 创建片段掩码（fragment mask），并逐步强制解包片段

由于这一切都在 TypeScript 类型系统和类型检查器中完成，因此它会在你编辑 GraphQL 前端代码的同时进行，并且始终准确。

简而言之，**有了 `gql.tada` 和 [GraphQLSP](https://github.com/0no-co/graphqlsp)，你就能获得即时、自动推导类型的 GraphQL 文档，并享有完整的编辑器反馈、自动补全和类型提示！**

## 📃 [文档](https://gql-tada.0no.co)

请查看文档中的[“入门”部分安装页面](https://gql-tada.0no.co/get-started/installation/)。

- 入门
  - **[简介](https://gql-tada.0no.co)** —— 你需要了解的一切
  - **[安装](https://gql-tada.0no.co/get-started/installation)** —— 安装指南
  - **[编写 GraphQL](https://gql-tada.0no.co/get-started/writing-graphql/)** —— 如何编写 GraphQL 文档
- API 参考
  - **[`gql.tada` API](https://gql-tada.0no.co/reference/gql-tada-api/)** —— `gql.tada` API 参考文档
  - **[`gql.tada` CLI](https://gql-tada.0no.co/reference/gql-tada-cli/)** —— `gql.tada` CLI 参考文档
  - **[配置格式](https://gql-tada.0no.co/reference/config-format/)** —— 配置参考文档

此外，所有 API 和包都通过 TSDoc 自带文档说明。如果你使用的是 TypeScript 语言服务器，将鼠标悬停在 `gql.tada` 的代码和 API 上时，编辑器中就会弹出每个 API 的文档。

## 🔎 来看看吧！

<img width="100%" alt="Code Editor showing GraphQL queries being edited with gql.tada and GraphLSP" src="https://github.com/0no-co/gql.tada/blob/277ce424a747522ef2ca0d398b113f4f285eb595/website/public/demo-code.png?raw=true" />

## 📦 [发布版本](https://github.com/0no-co/gql.tada/releases)

如果你想参与其中，请[查看我们的贡献者指南。](https://github.com/0no-co/gql.tada/blob/main/CONTRIBUTING.md)

所有新版本和更新都会在 GitHub 上连同完整变更日志一起列出。
[`CHANGELOG.md` 文件](https://github.com/0no-co/gql.tada/blob/main/CHANGELOG.md)进一步记录了 `gql.tada` 的全部历史变更。

新版本通过
[changesets](https://github.com/0no-co/gql.tada/blob/main/CONTRIBUTING.md#how-do-i-document-a-change-for-the-changelog)
发布，它们是为每个 PR 添加的变更日志条目；我们还有“Version Packages” PR，一旦合并
就会发布 `gql.tada` 包的新版本。如果你想预览已合并的变更，可以使用 `npm` 上的 `@canary` 版本。
