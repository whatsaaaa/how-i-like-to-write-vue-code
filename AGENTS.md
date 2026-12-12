# how-i-like-to-write-vue-code

A Nuxt app that shows how I like to write Vue code

This file is for coding agents. `CLAUDE.md` imports it.

## Commands

Node.js and pnpm, at the version `packageManager` names in `package.json`. Run `pnpm install` first.

- `pnpm lint`: oxlint, then ESLint, then stylelint. It fixes what it can, so commit what it changes.
- `pnpm format`: formats everything with oxfmt. `pnpm format:check` only checks.
- `pnpm type-check`: type-checks everything.
- `pnpm test`: the unit tests, with Vitest.
- `pnpm test:browser`: builds the app and tests it in a browser, with Playwright.
- `pnpm build`: builds the app.

## Layout

- `app/`: the source, Nuxt's app directory
- `public/`: the files served as they are, the favicon among them
- `tests/browser/`: the browser tests

## House rules

- Never use the em dash. Use a plain dash (-) instead.
- Never edit a generated file by hand: `.copier-answers.yml`, `pnpm-lock.yaml` and anything else a tool writes. Change its source and run the tool instead.
- The shared files come from the template, [whatsaaaa/template](https://github.com/whatsaaaa/template), and `copier update` brings its changes. A change that every project should have goes to the template.
- Commits are signed. No commit or pull request carries an AI or agent attribution line.

## This project

What an agent should know about this project that the code does not say.

### Writing a demo

- A demo's files go in a folder of their own, `app/demos/<name>/`, and import each other with plain imports. Its page is `app/pages/demos/<page>.vue`.
- The page is one `DemoShowcase`: the running example in `#example`, a paragraph in `#lead` and the explanation, as plain HTML, in the default slot. Its `sources` are the files the Code view shows, each from a `?source` import of the same path the page runs it from.
- Server logic goes in a file under `server/` outside `server/api`, `server/routes`, `server/middleware` and `server/plugins`, such as `server/demos/<name>.ts`: Nuxt refuses an import of those four folders from the app. The route stays a thin handler that only calls it.
- A demo of a request or a store may give `DemoShowcase` its `scenarios`, the ways its server answers: the first is the usual answer, which every load starts on, and the server plays out `slow`, `empty` and `fails`. Its routes go under `server/api/demos/`: only requests there carry the scenario.
- Code in the explanation is a `DemoSnippet`, never typed into the template: a whole file, or a region of it marked with `// #region <name>` and `// #endregion` comments (`<!-- #region <name> -->` in a template). A file shown only as a snippet, such as a version to avoid, goes in the demo's `snippets/` folder.
- A note, a tip, a warning or a danger is a `DemoCallout`, with an optional `title`.
- Every `h2` and `h3` of the explanation has an `id` of its own, set in the page: the outline of a long text links to it.
- Two curly braces in running text start an interpolation: put them in `<code v-pre>`.
- `tests/nuxt/demo-pages.test.ts` renders every page under `/demos/` and fails on an error, a warning of Vue, a region that does not exist or a heading without an id.
