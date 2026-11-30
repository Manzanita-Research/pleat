# Agent notes

Pleat is a styling library for Effect UI and Effect v4. Read `README.md` first.

## Framework references and skills

- Effect UI documents itself for agents inside its package. Read `site/node_modules/@effect/ui/AGENTS.md` and the annotated examples in `site/node_modules/@effect/ui/ai-docs/src/10_ui` before writing a component, a view function, a server entry, or a Scene. They match the installed version; web pages and memory may not.
- Each `@effect/ui-kit` component documents its parts and the data attributes it sets at the top of its source file, in `site/node_modules/@effect/ui-kit/src`. `When`'s state conditions select those attributes.
- Effect UI is installed from snapshots pinned by commit, the same one in every workspace. Upgrade them together, then rerun the kit tests in `packages/ui/test` and the browser test: a renamed attribute shows up there.
- `.agents/skills` has the Effect skill. `.claude/skills` links to it.
- Effect UI's conventions apply to `site`, including its displayed snippets. The core styling algebra and browser harness are libraries and test infrastructure, not components.

## Layout

- `packages/core`: the algebra. Depends only on `effect` (peer) and `csstype` (types).
- `packages/ui`: the Effect UI adapter. It reads and writes a builder's attributes and never imports `@effect/ui`, so it has no runtime dependency on the framework. `src/server.ts` and `src/testing.ts` are separate entries, so server and test code stay out of client bundles.
- `packages/store`: the theme store. `src/index.ts` (catalog, versions, routes, client) depends on `@pleat/core` and Effect; `src/cloudflare.ts`, the Worker and Durable Object, also on Alchemy, an optional peer. `demo/` runs it locally with `alchemy dev`.
- `site`: the docs site, an Effect UI app prerendered to static pages and styled only with Pleat. Snippets shown on the site live in `site/src/snippet` and are typechecked; import them with `?raw`.
- `site/alchemy.run.ts`: the Alchemy stack that deploys the docs to Cloudflare. Deployment dependencies are devDependencies of `site`, sharing its Effect version and the root lockfile.
- `test/browser`: a private workspace for the Chromium tests: that the compiled cascade matches `Style.resolve`, that `@effect/ui-kit` components set what `When` selects, and that the built docs site hydrates and answers clicks. The last one reads `site/dist/client`, so it runs after `pnpm site:build`, and it leaves screenshots of every page in `test/browser/screenshots`.
- `bench`: a private workspace for the render benchmark and its comparison dependencies. Update `bench/RESULTS.md` when the numbers move.

## Conventions

- Capitalized Schema literals, `is` prefixes for booleans, `Readonly<{...}>`, `Array<T>` over `T[]`, no em dashes in prose, TSDoc on every public export.
- Workspace packages resolve to source through the `@pleat/source` export condition. Vite, Vitest, TypeScript, and the benchmark all set it.
- Class names are a contract between server and client. A change to hashing, atom keys, or condition keys changes every class name; treat it as breaking. A `When` state condition's selector is its key.
- `css` is a monoid action on builders: `.pipe(css(a)).pipe(css(b))` equals `.pipe(css(Style.merge(a, b)))`. Keep that law when you change the adapter; `packages/ui/test` checks it.
- A law or cascade test that has never failed is not evidence. When you change the compiler, break it on purpose and watch the browser test catch it.
- Run `pnpm format` (oxfmt) before committing. CI checks it.
- `pnpm lint` runs oxlint across all owned code, including infrastructure.

## Dependency ownership

- Root devDependencies are shared workspace tooling only. Declare a dependency in the workspace that imports it.
- Benchmark comparisons belong in `bench`; Tailwind belongs only in `test/browser` for interoperability tests. Do not add either to the libraries or site.
- Keep one pnpm workspace and lockfile. The docs deployment's Alchemy dependencies belong in `site/package.json` as devDependencies; `packages/store` declares the same Alchemy version for its Worker. Keep the Node platform version compatible with the site’s pinned Effect version.

## Commands

`pnpm check` runs what CI runs: formatting, linting, typecheck, unit tests, build, the site build, and the browser tests. The browser test needs Chromium: Playwright's (`pnpm chromium:install`) or `CHROMIUM_PATH`. A root install covers deployment tooling, and the site typecheck checks its stack too. `pnpm site:setup` connects Cloudflare once; `pnpm site:deploy` deploys the docs to `prod`.
