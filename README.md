# Pleat

Algebraic, typed styles for [Effect UI](https://ui.effect.website) and [Effect](https://effect.website) v4.

Styles in Pleat are values. You merge them, nest them under conditions, and vary them by your Model, and the laws you'd expect hold. Every rule compiles to atomic CSS when your modules load, so a view only picks among finished styles: a recipe call is a few map lookups, server-rendered pages ship only the CSS they use, and a language model generating your interface can choose styles but never write CSS.

```ts
import { Html } from '@effect/ui/html'
import { Recipe, Style, When } from '@pleat/core'
import { css } from '@pleat/ui'

const card = Style.make({ display: 'grid', gap: 12, padding: 20 }).pipe(
  Style.when(When.hover, { boxShadow: '0 8px 24px -12px rgb(0 0 0 / 0.3)' }),
)

const badge = Recipe.make({
  variants: { status: { Draft: { color: 'gray' }, Live: { color: 'green' } } },
})

const PostCard = <M>(h: Html.H<M>, post: Post) =>
  h.article
    .pipe(css(card))
    .children(
      h.h2.children(post.title),
      h.span.pipe(css(badge({ status: post.status }))).children(post.status),
    )
```

## Packages

| Package                        | What it is                                                                                                                                                                                    |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@pleat/core`](packages/core) | The algebra: `Style`, `When`, `Recipe`, `Var`, `Token`, `Theme`, `Global`, `Sheet`, `Calc`, `Color`. Depends only on Effect.                                                                  |
| [`@pleat/ui`](packages/ui)     | `css()` for Effect UI builders, `withPleat()` to put each page's CSS in its head for server rendering and static generation, and `@pleat/ui/testing` to assert styles in a Scene, no browser. |

Pleat 0.2 replaces `@pleat/foldkit` with `@pleat/ui`. [Its README](packages/ui/README.md#coming-from-pleatfoldkit) lists what changed.

## What you get

- **Lawful composition.** `Style` is an idempotent monoid under `merge`, exposed as an Effect `Reducer`. Merging reads like object spread, including a shorthand written after its longhands. Equal styles are the same object.
- **Styling that pipes.** `css(...)` is a function from a builder to a builder, so it goes in Effect UI's `.pipe`, on an element, a kit part, or the result of a view function. It acts the way `merge` does: `.pipe(css(a)).pipe(css(b))` is `.pipe(css(Style.merge(a, b)))`, so a caller can restyle what a view function returns and the later style wins.
- **Conditions that fit Effect UI.** `When.hover`, `When.focusVisible`, media and container queries, "inside a hovered card", and the states `@effect/ui-kit` sets: `When.open`, `When.checked`, `When.highlighted`, `When.disabled`, `When.invalid`, `When.starting`, `When.side('top')`. A fixed precedence order decides what wins when two hold at once, so a disabled button doesn't light up on hover.
- **Variants typed by Schema.** `Recipe.make` takes options per dimension; the props are an Effect Schema, so they sit in a component's `props` Schema as they are, and `Recipe.jsonSchema` gives the JSON Schema for structured output.
- **Tokens and themes.** Tokens are custom properties with kinds, in any tree you like; themes are checked values for them, applied by an attribute on any element, so scopes nest. Themes from outside the program are decoded before they become CSS. See [Theming](#theming).
- **No CSS work in render.** A style's class names are computed once, when the style is made. The browser inserts a style's rules the first time it is used, at their sorted position.
- **Server rendering and static pages.** Class names are hashes of their declarations, so the server and the client compute the same ones and hydration matches. `withPleat(document)` puts the CSS a page uses in its head.
- **Styles you can test without a browser.** `styleOf(node)` reads the style back off a Scene node, and `computedStyle(node)` resolves it against the node's state, so a test can click a switch and check its track turned blue.
- **Plays well with Tailwind.** Pleat declares the page's layer order as `theme, base, components, pleat, utilities`. A Tailwind v4 utility on an element beats Pleat's styles, Pleat's styles beat Tailwind's preflight reset and its components layer, and unlayered CSS beats both. This holds when Pleat's style is the page's first stylesheet, as `withPleat` makes it, and in any order once the client mounts. Effect UI's `.class(...)` passes any class token through, Tailwind's arbitrary values and variants included.

## Theming

Tokens come in three layers: a palette, semantic tokens that say what a value is for, such as `surface` or `accent`, and a few component tokens like `button.radius`. Themes fill each layer: light, dark, and high-contrast modes point the semantic colors at the palette, a second brand is `Theme.extend` of the first, and a density points spacing and type at other steps. Components read only semantic tokens, so changing the mode, the brand, or the density changes nothing in a component. A theme from outside the program, such as a customer's brand from a settings API, goes through `Theme.decodePartial`, which checks each value against its token's kind and can run whole-theme rules such as contrast, and `Theme.bindings` applies the result to one element.

```ts
// A second brand overrides only what makes it different.
const orchard = Theme.extend(harbor, palette, {
  brand: shades(345, 0.15),
  radius: { sm: '8px', md: '12px', lg: '20px' },
})

// Dark mode points the semantic colors at other steps of the palette.
const dark = Theme.extend(light, mode, {
  color: { surface: gray[950], text: gray[50], accent: brand[400] },
})

// Each axis is one attribute, on the page or on any element inside it.
Global.theme(orchard, { selector: '[data-ds-brand="Orchard"]' })
Global.theme(dark, { selector: '[data-ds-mode="Dark"]' })

// A brand from outside the program is checked against each token's kind,
// then bound to one element. Every alias below it follows.
const decodeBrand = (input: unknown) => Theme.decodePartial(Theme.empty, brandKit, input)

h.section.pipe(css(card, ...Theme.bindings(customerBrand))).children(children)
```

The full page, [`site/src/view/theming.ts`](site/src/view/theming.ts), renders the same card from tokens and from hardcoded values side by side, nests scopes three deep, and decodes brands you type. Run `pnpm site:dev` and open `/theming`.

## Effect UI Kit

[`@effect/ui-kit`](https://ui.effect.website) handles behavior and accessibility, hands you each part to draw, and marks each part's state with data attributes. Pleat's `When` conditions select those attributes, so a part's states live in its style and the view only pipes it on:

```ts
const track = Style.make({ width: 44, height: 24, backgroundColor: color.line }).pipe(
  Style.when(When.checked, { backgroundColor: color.accent }),
  Style.when(When.disabled, { opacity: 0.5, cursor: 'not-allowed' }),
)

const thumb = Style.make({ aspectRatio: '1', backgroundColor: color.surface }).pipe(
  Style.when(When.checked, { translate: '100%' }),
)

Switch(h, {
  props: { checked: model.isDigestOn },
  onToggle: ({ checked }) => Message.ToggledDigest({ checked }),
  view: parts =>
    parts.root(h.button.pipe(css(track))).children(parts.thumb(h.span.pipe(css(thumb)))),
})
```

| Condition                                                                                 | What the kit sets                                                                                                |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `When.open`, `When.closed`                                                                | `data-open` and `data-closed` on popups and panels, `data-popup-open` and `data-panel-open` on their triggers    |
| `When.checked`, `When.indeterminate`                                                      | `data-checked`, `data-indeterminate`                                                                             |
| `When.selected`, `When.pressed`, `When.current`                                           | `data-selected`, `data-pressed`, `data-current`                                                                  |
| `When.highlighted`                                                                        | `data-highlighted`, the item the keyboard or pointer is on                                                       |
| `When.disabled`, `When.readonly`, `When.required`                                         | `data-disabled`, `data-readonly`, `data-required`                                                                |
| `When.valid`, `When.invalid`, `When.touched`, `When.dirty`, `When.filled`, `When.focused` | a Field's state, on its parts                                                                                    |
| `When.starting`, `When.ending`, `When.transitioning`, `When.instant`                      | `data-starting-style`, `data-ending-style`, `data-transitioning`, `data-instant`, for enter and exit transitions |
| `When.side(...)`, `When.align(...)`, `When.anchorHidden`                                  | where a positioned popup landed                                                                                  |
| `When.orientation(...)`                                                                   | `data-orientation`                                                                                               |
| `When.data('dragging')`, `When.data('popup-side', 'top')`                                 | anything else a part writes, by name                                                                             |

A test in `packages/ui/test` drives real kit components in a Scene and checks each condition against what they write, and Chromium tests drive a Menu by keyboard, in a fixture and on the built docs page. The docs page, [`site/src/view/uiKit.ts`](site/src/view/uiKit.ts), styles kit components live. Run `pnpm site:dev` and open `/ui-kit`.

## Checked, not just claimed

- Property-based tests check associativity, identity, idempotence, right regularity, the Effect `Reducer`, nested conditions, and that the same declarations always compile to the same classes.
- The adapter's law, that piping `css` twice is piping the merge, is checked on real Effect UI builders, and class names read back to the style that wrote them.
- A Chromium test renders hundreds of random styles under random states (hover and focus-visible forced through the DevTools protocol, dark mode emulated, breakpoints by viewport) and checks every computed value against `Style.resolve`, the function that defines what a style means. It covers the server-rendered sheet and the browser's lazy insertion. Breaking the compiler on purpose (unsorted rules, wrong insertion position, unequal specificity) makes it fail.
- Another opens every page of the built docs site in Chromium: each one hydrates without an error and keeps the server's sheet, links move between pages without a reload, and the kit demos change their computed styles when a Switch, a Menu, or a Collapsible changes state.

## Performance

From [`bench/RESULTS.md`](bench/RESULTS.md), on an Apple M1 with Node 26:

| One styled Effect UI element per render |   Time | Relative |
| --------------------------------------- | -----: | -------: |
| Pleat: recipe → `css()`                 | 182 ns |     1.0× |
| Pleat: recipe + override → `css()`      | 210 ns |     1.2× |
| cva                                     | 311 ns |     1.7× |
| cva + tailwind-merge with an override   | 404 ns |     2.2× |

## The docs site

[`site/`](site) is the documentation: an Effect UI app, prerendered to static pages, styled only with Pleat, with a recipe playground and a generative-interface demo. [`site/alchemy.run.ts`](site/alchemy.run.ts) deploys it to Cloudflare with an [Alchemy](https://alchemy.run) stack, so the whole thing is Effect from the styles to the infrastructure.

Effect UI's Vite plugin prerenders every route from `site/src/entry.server.ts`, which wraps the document with `withPleat`, so each page ships only the CSS it uses. The `/404` path answers with a 404 status, and the plugin writes it as `404.html`, the file Cloudflare serves for a missing page.

## Development

Use Node 22.18 or newer and the pnpm 12.10.1 release pinned in `package.json`.
Install that version with `npm install --global pnpm@12.10.1` if needed.

```sh
pnpm install
pnpm format          # oxfmt, including displayed snippets
pnpm lint            # oxlint across the repo
pnpm typecheck       # libraries, site and its stack, benchmark, and browser tests
pnpm test            # unit and property tests
pnpm chromium:install # download Playwright's Chromium once
pnpm bench           # the render benchmark
pnpm site:dev        # the docs site with hot reload
pnpm site:build      # the static site in site/dist/client
pnpm test:browser    # the Chromium tests, after site:build (set CHROMIUM_PATH if Playwright's isn't installed)
pnpm site:setup      # connect Cloudflare once, then approve login in your browser
pnpm site:deploy     # deploy the docs to the production stage
pnpm check           # all of the above that CI runs
```

The root owns shared tooling: oxfmt, oxlint, TypeScript, Vite, and Vitest.
Formatting and linting run in `pnpm check` and CI. The formatter preserves the
narrower widths of displayed snippets.

`bench` and `test/browser` are private packages with their own manifests and
TypeScript configs, so comparison and browser-fixture packages stay with the code
that uses them. The docs own their deployment: `site/alchemy.run.ts` is the stack,
and Alchemy, its Cloudflare and GitHub providers, and the Node platform are site
devDependencies. One root install and
lockfile cover everything, and site typechecking includes the stack. The Node
platform matches the site’s pinned Effect version.

Effect UI is in public preview and has no npm release yet, so every workspace
installs `@effect/ui`, `@effect/ui-kit`, and `@effect/ui-devtools` from the same
commit's snapshot. Upgrade them together.

### Agent setup

Effect UI ships its agent documentation inside the package: an `AGENTS.md` and
annotated examples under `ai-docs`, always matching the installed version.
`AGENTS.md` here points agents at them, and at the header of each
`@effect/ui-kit` source file, which lists the parts and data attributes that
`When` selects. Pleat-specific instructions live in `AGENTS.md` too.

The Effect skill is committed in `.agents/skills` for Codex and OpenCode and
linked into `.claude/skills` for Claude Code.

`.mcp.json` points at the Effect UI DevTools MCP server, which `pnpm site:dev`
starts on loopback at port 4774. With the dev server running and the site open in
a browser, an MCP-enabled agent can read the message log, inspect any component's
Model, and dispatch messages.

### Deploy the docs

Run these from the repository root:

```sh
pnpm install
pnpm site:setup
pnpm site:deploy
```

Setup connects Cloudflare to Alchemy’s default profile. Choose OAuth and Basic
Scopes, approve the login in your browser, and select the Cloudflare account. Credentials stay in
Alchemy’s local profile; nothing goes in the repository. Setup is only needed
once per machine. The deploy command explicitly selects `prod`, matching the
Deploy workflow.

The stack names the Worker `pleat-docs` and serves it at
[`pleat.manzanita.dev`](https://pleat.manzanita.dev). Alchemy manages the custom
domain’s DNS record and TLS certificate in the existing `manzanita.dev` zone.

The Deploy workflow runs the same stack from GitHub Actions. It needs
`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` as Actions secrets. With
`CI=true`, Alchemy reads those two variables and never touches a profile. The
workflow runs `alchemy provider check-env` first, so a missing secret fails in
seconds with its name, then `pnpm --dir site run deploy:ci`, which is the deploy
with `--yes`. The flag matters: Alchemy keeps its state in a Worker it deploys to
the account, the Cloudflare State Store, and without a terminal it refuses to
bootstrap or upgrade that Worker unless told yes.

#### CI credentials

[`site/github.run.ts`](site/github.run.ts) is a second stack that mints the
token and writes both secrets, following Alchemy's
[CI guide](https://alchemy.run/environments/ci/). The token is scoped to what the
deploy does: on the account, Workers Scripts Write, Secrets Store Write, Account
Settings Read, and Workers Tail Read, for the docs Worker and the state store; on
the `manzanita.dev` zone only, Zone Read, Workers Routes Write, DNS Write, and SSL
and Certificates Write, for the custom domain.

Minting a token needs more than the everyday profile has, and Alchemy's Cloudflare
OAuth login has no scope for it, so the stack deploys from a separate `admin`
profile backed by the Global API Key:

```sh
pnpm --dir site exec alchemy profile create admin
pnpm --dir site exec alchemy profile edit --profile admin --add Cloudflare
GITHUB_TOKEN="$(gh auth token)" pnpm site:secrets
```

In the second command choose "API Token or API Key" and paste the Global API Key
with the account email. The third command writes `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` as repository secrets through the `gh` login, which needs
the `repo` scope and admin rights on the repository. Repository secrets take
precedence over organization secrets of the same name. Run `pnpm site:secrets`
again to rotate the token or change its permissions, then run the Deploy
workflow.

### Package previews

[`pkg/`](pkg) owns [Alchemy's `pkg`](https://github.com/alchemy-run/alchemy/tree/main/packages/pkg)
CLI and a separate registry stack. The Package Preview workflow builds and packs
`@pleat/core` and `@pleat/ui` on library changes in pull requests and pushes
to `main`. It checks out the PR head with full history, selects affected packages
and their dependencies, and rewrites the adapter's core dependency to the matching
preview tarball. Private workspaces are excluded.

To inspect tarballs locally without publishing:

```sh
PKG_REGISTRY=https://pkg.manzanita.dev pnpm pkg:pack
```

Output is in `pkg/.pkg`, including `pkg-manifest.json`. Without `PKG_REGISTRY`,
the upstream CLI defaults to Alchemy's registry, which does not accept Pleat.
The workflow uses `https://preview.invalid` to check packing until a registry
is configured; it skips uploads and publication in that case.

To host the registry, create and install a GitHub App on
`Manzanita-Research/pleat` with repository permissions **Actions: read**,
**Checks: write**, and **Pull requests: write**. Put its App ID and private key
in `pkg/.env` as `GH_APP_ID` and `GH_APP_PRIVATE_KEY`; use BB's secure secrets form
for the key. [`pkg/.env.example`](pkg/.env.example) lists the configuration.
Then run:

```sh
pnpm pkg:setup
pnpm pkg:deploy
```

The stack creates a Worker, R2 bucket, D1 index, and KV cache, separately from the
docs. Its default domain is `pkg.manzanita.dev`; set `PKG_DOMAIN` to override it.
Only this repository may publish. Previews expire after a week, extended while
their PR stays open, and each tarball is limited to 10 MB.

After deploying and checking `/api/health`, set the repository Actions variable
`PKG_REGISTRY` to the registry's HTTPS origin. The next matching workflow run
uploads the manifest artifact and publishes; the registry posts install commands
to the PR using its GitHub App. CI requires no App credentials or Cloudflare
credentials. An existing compatible registry can also be used if it allows this
repository and has its GitHub App installed here.

Install both libraries from a PR's preview comment, for example:

```sh
pnpm add https://pkg.manzanita.dev/@pleat/core/pr:42:abcdef0 \
  https://pkg.manzanita.dev/@pleat/ui/pr:42:abcdef0
```

Use the actual PR number and seven-character commit from the comment. These are
temporary preview URLs, so stable releases should still come from npm.

## License

MIT
