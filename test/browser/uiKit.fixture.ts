import { Effect, Layer, Schema } from 'effect'

import { type Renderer, UiSchema } from '@effect/ui'
import { Collapsible, Menu, Switch } from '@effect/ui-kit'
import { BrowserHost, Html, HtmlHydrate } from '@effect/ui/html'
import { Global, Style, Theme, Token, When } from '@pleat/core'
import { css, layer } from '@pleat/ui'

// An Effect UI app built from @effect/ui-kit parts and styled only with Pleat: a Menu, a
// Switch, and a Collapsible. The browser test bundles this module and runs it in a page,
// where it mounts into `#root`, or hydrates `#root` when the page carries the server's
// `#state`. The test also imports it on the server to render that page.

/** The page's colors, as literal values the test can compare computed styles against. */
export const palette = {
  canvas: 'rgb(255, 255, 255)',
  ink: 'rgb(17, 17, 17)',
  line: 'rgb(200, 200, 200)',
  accent: 'rgb(29, 78, 216)',
  sunken: 'rgb(235, 235, 240)',
} as const

const tokens = Token.make(
  {
    canvas: Token.color,
    ink: Token.color,
    line: Token.color,
    accent: Token.color,
    sunken: Token.color,
  },
  { prefix: 'kit-' },
)

Global.theme(Theme.make(tokens, palette))

const trigger = Style.make({
  borderWidth: 2,
  borderStyle: 'solid',
  borderColor: tokens.line,
  backgroundColor: tokens.canvas,
  color: tokens.ink,
}).pipe(Style.when(When.open, { borderColor: tokens.accent }))

const positioner = Style.make({
  border: 'none',
  padding: 0,
  margin: 0,
  background: 'none',
  overflow: 'visible',
})

const popup = Style.make({
  display: 'grid',
  minWidth: 160,
  backgroundColor: tokens.canvas,
  opacity: 1,
  transitionProperty: 'opacity',
  transitionDuration: '120ms',
}).pipe(
  Style.when(When.starting, { opacity: 0 }),
  Style.when(When.ending, { opacity: 0 }),
  Style.when(When.instant, { transitionDuration: '0s' }),
)

const item = Style.make({
  padding: 8,
  backgroundColor: 'transparent',
  opacity: 1,
}).pipe(
  Style.when(When.highlighted, { backgroundColor: tokens.sunken }),
  Style.when(When.disabled, { opacity: 0.5 }),
)

const track = Style.make({
  width: 40,
  height: 24,
  padding: 2,
  borderWidth: 0,
  backgroundColor: tokens.line,
}).pipe(Style.when(When.checked, { backgroundColor: tokens.accent }))

const thumb = Style.make({
  display: 'block',
  width: 20,
  height: 20,
  backgroundColor: tokens.canvas,
  translate: '0px',
}).pipe(Style.when(When.checked, { translate: '16px' }))

const disclosure = Style.make({ color: tokens.ink }).pipe(
  Style.when(When.open, { color: tokens.accent }),
)

const panel = Style.make({ padding: 8, backgroundColor: tokens.sunken })

const items = [
  { value: 'rename', label: 'Rename' },
  { value: 'archive', label: 'Archive', disabled: true },
  { value: 'delete', label: 'Delete' },
]

const AppMessage = UiSchema.TaggedEnum({
  RequestedOpenMenu: {},
  RequestedCloseMenu: {},
  PickedAction: { value: Schema.String },
  ToggledNotifications: { isOn: Schema.Boolean },
  ToggledDetails: { isOpen: Schema.Boolean },
  Ignored: {},
})

/** The fixture app. */
export const App = Html.component({
  name: 'UiKitFixture',
  model: Schema.Struct({
    isMenuOpen: Schema.Boolean,
    picked: Schema.NullOr(Schema.String),
    isNotifying: Schema.Boolean,
    isDetailsOpen: Schema.Boolean,
  }),
  message: AppMessage,
}).make({
  init: () => ({
    isMenuOpen: false,
    picked: null,
    isNotifying: false,
    isDetailsOpen: false,
  }),
  update: {
    RequestedOpenMenu: $ => $.evolve({ isMenuOpen: true }),
    RequestedCloseMenu: $ => $.evolve({ isMenuOpen: false }),
    PickedAction: ($, { value }) => $.evolve({ isMenuOpen: false, picked: value }),
    ToggledNotifications: ($, { isOn }) => $.evolve({ isNotifying: isOn }),
    ToggledDetails: ($, { isOpen }) => $.evolve({ isDetailsOpen: isOpen }),
    Ignored: $ => $.model,
  },
  view: (h, model) =>
    h.main(
      Menu(h, {
        props: { open: model.isMenuOpen, items },
        onEmit: {
          Picked: ({ value }) => AppMessage.PickedAction({ value: String(value) }),
          Highlighted: () => AppMessage.Ignored(),
          RequestedQuery: () => AppMessage.Ignored(),
          Settled: () => AppMessage.Ignored(),
          RequestedOpen: () => AppMessage.RequestedOpenMenu(),
          RequestedClose: () => AppMessage.RequestedCloseMenu(),
        },
        view: menu =>
          h.div(
            menu
              .trigger({
                element: h.button.attr('data-testid', 'menu-trigger').pipe(css(trigger)),
              })
              .children('Actions'),
            menu
              .positioner(
                h.div.attr('data-testid', 'menu-positioner').pipe(css(positioner)),
              )
              .children(
                menu
                  .popup(h.div.attr('data-testid', 'menu-popup').pipe(css(popup)))
                  .children(
                    items.map(({ value, label }) =>
                      menu
                        .item({
                          element: h.div.attr('data-testid', value).pipe(css(item)),
                          value,
                        })
                        .children(label),
                    ),
                  ),
              ),
          ),
      }),
      h.p.attr('data-testid', 'picked').children(model.picked ?? 'Nothing picked'),
      h.label(
        Switch(h, {
          props: { checked: model.isNotifying },
          onToggle: ({ checked }) => AppMessage.ToggledNotifications({ isOn: checked }),
          view: parts =>
            parts
              .root(h.button.attr('data-testid', 'switch').pipe(css(track)))
              .children(
                parts.thumb(h.span.attr('data-testid', 'thumb').pipe(css(thumb))),
              ),
        }),
        'Notifications',
      ),
      Collapsible(h, {
        props: { open: model.isDetailsOpen },
        onEmit: {
          Toggled: ({ open }) => AppMessage.ToggledDetails({ isOpen: open }),
          Settled: () => AppMessage.Ignored(),
        },
        view: collapsible =>
          collapsible
            .root(h.div)
            .children(
              collapsible
                .trigger(
                  h.button.attr('data-testid', 'details-trigger').pipe(css(disclosure)),
                )
                .children('Details'),
              collapsible
                .panel(h.div.attr('data-testid', 'details-panel').pipe(css(panel)))
                ?.children('Ships in three to five days.'),
            ),
      }),
    ),
})

/** The class the trigger's resting border color compiles to, for counting its rule. */
export const triggerBorderClass = Style.make({ borderColor: tokens.line }).className

const start = (root: Element): void => {
  const stateScript = document.getElementById('state')
  const app =
    stateScript === null
      ? BrowserHost.mount(App, {}, root)
      : HtmlHydrate.hydrate(
          App,
          {},
          root,
          JSON.parse(stateScript.textContent ?? '{}') as Renderer.State,
        )
  // NOTE: `data-live` tells the test the parts handle events, once the mount or the
  // hydration has been built.
  Effect.runFork(
    Effect.scoped(
      Effect.gen(function* () {
        yield* Layer.build(app.pipe(Layer.provide(layer)))
        root.setAttribute('data-live', '')
        return yield* Effect.never
      }),
    ),
  )
}

if (typeof document !== 'undefined') {
  const root = document.getElementById('root')
  if (root === null) {
    throw new Error('The page has no #root.')
  }
  start(root)
}
