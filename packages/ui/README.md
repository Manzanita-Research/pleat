# @pleat/ui

[Pleat](../../README.md) styles in [Effect UI](https://ui.effect.website) views.

```sh
pnpm add @pleat/core @pleat/ui
```

```ts
import { css } from '@pleat/ui'

h.button
  .pipe(css(button({ tone: 'Primary' })))
  .on('click', () => Save())
  .children('Save')
```

## `css`

`css(...parts)` takes styles, variable bindings, and falsy values, and returns a function from a builder to a builder. It goes wherever Effect UI's `.pipe` goes: on an element, on the element you hand to an `@effect/ui-kit` part, or on what a view function returns.

```ts
h.div.pipe(css(card, model.isSelected && selectedRing))
h.div.pipe(css(bar, Var.bind(progress, model.percent)))
h.section.pipe(css(panel, ...Theme.bindings(customerBrand)))

Switch(h, {
  props: { checked: model.isOn },
  onToggle: ({ checked }) => Toggled({ checked }),
  view: parts =>
    parts.root(h.button.pipe(css(track))).children(parts.thumb(h.span.pipe(css(thumb)))),
})
```

`css` acts on a builder the way `Style.merge` acts on a style: `.pipe(css(a)).pipe(css(b))` is `.pipe(css(Style.merge(a, b)))`. The later style wins where the two overlap, and the element carries one class per declaration either way. So a view function can return a styled builder and its caller can restyle it:

```ts
const Card = <M>(h: Html.H<M>) => h.section.pipe(css(card))

Card(h).pipe(css(roomy)).children(...)
```

Classes Pleat doesn't own go through Effect UI's `.class('prose')` and are kept. A variable binding goes in the element's inline style, next to what is already there. Effect UI's `.style({...})` replaces the inline style, so call it before `css`.

`cssClass(...styles)` merges the same way and returns the class string, for places that take a class name instead of a builder, such as `HtmlHead.bodyClass`.

## Grid

For a `Grid`, `@pleat/ui/grid` has `gridOverlay(h, grid, { isShown })`, which draws the numbered ruler, unit lines, baselines, and column tracks over a frame's field, and `gridKey(message)`, a Subscription that sends `message` when G is pressed outside a text field:

```ts
import { gridKey, gridOverlay } from '@pleat/ui/grid'

const GridPage = Html.component({
  name: 'GridPage',
  model: GridModel,
  message: GridMessage,
}).make({
  init: () => ({ isGridShown: false }),
  update: { PressedGridKey: $ => $.evolve({ isGridShown: !$.model.isGridShown }) },
  subscriptions: () => [gridKey(GridMessage.PressedGridKey())],
  view: (h, model) =>
    h.div
      .pipe(css(frame.host))
      .children(
        h.div
          .pipe(css(frame.field))
          .children(gridOverlay(h, grid, { isShown: model.isGridShown }), blocks),
      ),
})
```

It's a separate entry because `gridKey` is an Effect UI Subscription, built with `HtmlSubscription.shortcuts`, so it imports `@effect/ui` at runtime and the main entry never does. A component has one document `keydown` listener, so one with shortcuts of its own puts the row `{ key: 'g', message }` in its own `HtmlSubscription.shortcuts` table instead.

## Server rendering and static pages

Wrap the document function you give Effect UI's server. Each page then carries the CSS it uses, and only that, in its head:

```ts
import { document } from 'virtual:@effect/ui/document'

import { withPleat } from '@pleat/ui/server'

export default HtmlServerHttp.layerHttp(App, {
  routes: AppRoute,
  document: withPleat(document),
})
```

Without the Vite plugin, wrap `HtmlServer.document` the same way: `withPleat(page => HtmlServer.document(template, page))`.

`withPleat(document, { nonce })` puts a Content Security Policy nonce on the style element, and `{ isCritical: false }` ships the whole sheet. Class names are hashes of their declarations, so the server and the browser compute the same ones and hydration adopts the server's sheet.

In the browser nothing needs wiring: the first use of a style inserts its rules. To insert themes and global rules before the first render instead, provide `layer`:

```ts
import { layer } from '@pleat/ui'

HtmlHydrate.hydrate(App, {}, root, state).pipe(Layer.provide(layer), Layer.launch)
```

## Testing

`@pleat/ui/testing` reads styles off the nodes of a Scene, with no browser:

```ts
import { HtmlLocator, HtmlScene } from '@effect/ui/html/testing'
import { computedStyle, styleOf } from '@pleat/ui/testing'

const scene = HtmlScene.start(Settings, {})
const toggle = HtmlLocator.role('switch')

expect(styleOf(scene.get(toggle))).toBe(track)
expect(computedStyle(scene.get(toggle)).backgroundColor).toBe('rgb(200, 200, 200)')
expect(computedStyle(scene.click(toggle).get(toggle)).backgroundColor).toBe(
  'rgb(29, 78, 216)',
)
expect(computedStyle(scene.get(toggle), When.dark, When.hover).color).toBe('white')
```

Styles are interned, so `styleOf` compares with `toBe`. `computedStyle` resolves the node's style against its own attributes and properties, the way the cascade would, with the inline style on top. A view doesn't know where the pointer is or how wide the window is, so conditions like `When.hover` and `When.dark` hold only when you pass them.

## Coming from `@pleat/foldkit`

| `@pleat/foldkit` 0.1                                 | `@pleat/ui` 0.2                                                  |
| ---------------------------------------------------- | ---------------------------------------------------------------- |
| `h.div([...css(card)], children)`                    | `h.div.pipe(css(card)).children(...)`                            |
| `css(card, className('prose'))`                      | `h.div.class('prose').pipe(css(card))`                           |
| `cssClass(menuItem)` for parts that take class names | `parts.item(h.div.pipe(css(menuItem)))`; kit parts take builders |
| `export const renderDocument = renderWithPleat()`    | `document: withPleat(document)`                                  |
| `When.entering`, `When.leaving`                      | `When.starting`, `When.ending`                                   |
| `When.highlighted` selecting `[data-active]`         | `When.highlighted` selecting `[data-highlighted]`                |

Every state condition now selects what `@effect/ui-kit` writes, so class names for those conditions changed with this release.
