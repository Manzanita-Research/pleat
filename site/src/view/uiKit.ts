import type { View } from '@effect/ui'
import type { Html } from '@effect/ui/html'
import { Style, When } from '@pleat/core'
import { css } from '@pleat/ui'

import { CodeBlock } from '../code.ts'
import * as Design from '../design.ts'
import { Questions } from '../snippet/uiKit/collapsible.ts'
import collapsibleSource from '../snippet/uiKit/collapsible.ts?raw'
import kitSource from '../snippet/uiKit/kit.ts?raw'
import { ActionMenu } from '../snippet/uiKit/menu.ts'
import menuSource from '../snippet/uiKit/menu.ts?raw'
import { Notifications } from '../snippet/uiKit/switch.ts'
import switchSource from '../snippet/uiKit/switch.ts?raw'
import { PageIntro, articleStyle } from './guide.ts'
import { Bullets, Paragraph, Rich, Section } from './prose.ts'

const { color, font, radius, space, text } = Design.tokens

// STYLES

const stage = Style.make({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: space[4],
  minHeight: '11rem',
  padding: space[4],
  borderRadius: radius.lg,
  border: `1px solid ${color.line}`,
  backgroundColor: color.canvas,
  backgroundImage: `radial-gradient(${color.line} 1px, transparent 1px)`,
  backgroundSize: '18px 18px',
}).pipe(Style.when(When.minWidth('48rem'), { padding: space[6] }))

const stageInner = Style.make({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'center',
  gap: space[4],
  width: '100%',
})

const tableFrame = Style.make({
  overflowX: 'auto',
  border: `1px solid ${color.line}`,
  borderRadius: radius.md,
  backgroundColor: color.surface,
})

// NOTE: the negative margin tucks the last row's border under the frame's.
const stateTable = Style.make({
  width: '100%',
  marginBottom: -1,
  borderCollapse: 'collapse',
  fontSize: text.sm,
})

const cell = Style.make({
  textAlign: 'start',
  verticalAlign: 'top',
  paddingBlock: space[2],
  paddingInline: space[3],
  borderBottom: `1px solid ${color.line}`,
})

const headCell = Style.merge(
  cell,
  Style.make({ color: color.muted, whiteSpace: 'nowrap' }),
)

// NOTE: a selector list is long, so it wraps and leaves room for the third column.
const selectorCell = Style.merge(
  cell,
  Style.make({ fontFamily: font.mono, fontSize: text.xs }),
)

const conditionCell = Style.merge(selectorCell, Style.make({ whiteSpace: 'nowrap' }))

// NOTE: listings here run long, so each scrolls inside a frame of its own.
const listing = Style.make({
  maxHeight: '30rem',
  overflowY: 'auto',
  borderRadius: radius.lg,
  scrollbarColor: `${color.line} transparent`,
})

const Listing = <M>(h: Html.H<M>, source: string, title: string) =>
  h.div.pipe(css(listing)).children(CodeBlock(h, source, title))

// STATE TABLE

const STATES: ReadonlyArray<
  readonly [condition: string, selector: string, setOn: string]
> = [
  [
    'When.open',
    '[data-open], [data-popup-open], [data-panel-open], [aria-expanded="true"]',
    'Popups and panels while they show; the triggers of popups (Menu, Select, Dialog, Popover) and of panels (Collapsible, Accordion)',
  ],
  ['When.closed', '[data-closed]', 'A popup or panel still in the page after it closed'],
  [
    'When.highlighted',
    '[data-highlighted]',
    'The Menu, Select, or Combobox item under the pointer or the arrow keys',
  ],
  [
    'When.pressed',
    '[data-pressed], [aria-pressed="true"]',
    'A Toggle that is on; a Menu trigger while its popup shows',
  ],
  [
    'When.selected',
    '[data-selected], [aria-selected="true"]',
    'Tabs tab; Select and Combobox option',
  ],
  [
    'When.checked',
    ':checked, [data-checked], [aria-checked="true"]',
    'Switch root and thumb; Checkbox; Radio; checkbox and radio Menu items',
  ],
  [
    'When.indeterminate',
    ':indeterminate, [data-indeterminate], [aria-checked="mixed"]',
    'A mixed Checkbox',
  ],
  [
    'When.disabled',
    ':disabled, [data-disabled], [aria-disabled="true"]',
    'Every part of a control that can be disabled',
  ],
  [
    'When.starting',
    '[data-starting-style]',
    'The first frame after a popup or panel opens',
  ],
  ['When.ending', '[data-ending-style]', 'A popup or panel while it closes'],
  [
    'When.instant',
    '[data-instant]',
    'A Menu opened or closed from the keyboard, or moved to another trigger',
  ],
  [
    'When.side(side)',
    '[data-side="top"]',
    'Positioned popups, by the side they ended up on',
  ],
  [
    'When.align(align)',
    '[data-align="start"]',
    'Positioned popups, by how they line up with their anchor',
  ],
]

const StateTable = <M>(h: Html.H<M>) =>
  h.div
    .pipe(css(tableFrame))
    .children(
      h.table
        .pipe(css(stateTable))
        .children(
          h.thead(
            h.tr(
              ['Condition', 'Selects', '@effect/ui-kit sets it on'].map(label =>
                h.th.pipe(css(headCell)).children(label),
              ),
            ),
          ),
          h.tbody(
            STATES.map(([condition, selector, setOn]) =>
              h.tr(
                h.td.pipe(css(conditionCell)).children(condition),
                h.td.pipe(css(selectorCell)).children(selector),
                h.td.pipe(css(cell)).children(setOn),
              ),
            ),
          ),
        ),
    )

// DEMOS

const DemoSection = <M, R>(
  h: Html.H<M>,
  id: string,
  title: string,
  intro: string,
  demo: View.Content<M, R>,
  source: string,
) =>
  Section(h, id, title, [
    Paragraph(h, intro),
    h.div
      .attr('data-demo', id)
      .pipe(css(stage))
      .children(h.div.pipe(css(stageInner)).children(demo)),
    Listing(h, source, `${id}.ts`),
  ])

// VIEW

/** The UI Kit page: live `@effect/ui-kit` components styled only with Pleat. Each demo
 *  is a component of its own, with its own state. */
export const UiKitPage = <M>(h: Html.H<M>) =>
  h.article
    .pipe(css(articleStyle))
    .children(
      PageIntro(
        h,
        'Effect UI Kit',
        'Style @effect/ui-kit with Pleat',
        'The kit handles behavior and accessibility, and describes each part’s state with data attributes. Pleat’s When conditions select those attributes, so a part’s states live in its style and the view only pipes the part through css().',
      ),
      Section(h, 'pattern', 'The pattern', [
        Bullets(h, [
          '**One style per part.** A Menu has a trigger, a positioner, a popup, and items; each gets its own style, and parts that look alike share one.',
          '**State through conditions, not the view.** A highlighted item is `When.highlighted`, an open trigger is `When.open`. The view never picks a style from the Model to show a state.',
          '**Parts are builders.** Every part takes a builder and returns it, so `menu.item({ element: h.div.pipe(css(item)), value })` styles it like any other element.',
          '**Relations for children.** A switch thumb or a chevron follows the part it sits in: `When.within(marker, When.open)` turns the chevron inside any open trigger.',
          '**Transitions as states.** The open look is the base. Where it comes from goes under `When.starting`, where it goes under `When.ending`, and `When.instant` turns the transition off when the kit asks.',
          '**Tokens and variants.** Every color, space, and radius is a theme token, so the dark theme works without a line of its own. Variants are recipe props with a Schema, like `tone` or `size`.',
        ]),
        Paragraph(
          h,
          'The demos below share these parts. Switch to the dark theme at the top of the page to see the same styles under it.',
        ),
        Listing(h, kitSource, 'kit.ts'),
      ]),
      Section(h, 'states', 'What the kit sets', [
        Paragraph(
          h,
          'Each condition below selects attributes `@effect/ui-kit` renders. A part can carry several at once: an open Menu trigger is both `When.open` and `When.pressed`.',
        ),
        StateTable(h),
        Bullets(h, [
          'Popups render in the top layer as manual popovers. Reset the border, padding, and background the browser gives the positioner, and style the popup inside it.',
          'Inline styles beat classes. The kit places popups inline and measures sizes into CSS variables such as `--anchor-width`, `--transform-origin`, and `--collapsible-panel-height`. Read them; leave position to the kit.',
          'A Menu opened by pressing Enter on its trigger sets `data-instant`. `When.instant` outranks `When.starting`, `When.ending`, and `When.motionSafe`, so a zero duration there wins.',
        ]),
      ]),
      DemoSection(
        h,
        'menu',
        'Menu',
        'Open it with the mouse or with Enter, then move with the arrow keys or type a letter. Share is disabled, and Delete takes the `Danger` tone. The popup scales in from the side it opened on.',
        ActionMenu(h, { key: 'menu' }),
        menuSource,
      ),
      DemoSection(
        h,
        'switch',
        'Switch',
        'The track reads `When.checked`. The thumb sits inside a marked track and moves under `When.within(track, When.checked)`. `size` is a variant, and the third switch is disabled.',
        Notifications(h, { key: 'switch' }),
        switchSource,
      ),
      DemoSection(
        h,
        'collapsible',
        'Collapsible',
        'The trigger gets `data-panel-open`, so the chevron from the Menu turns here unchanged. The panel animates its height from `--collapsible-panel-height` under `When.starting` and `When.ending`.',
        Questions(h, { key: 'collapsible' }),
        collapsibleSource,
      ),
      Section(h, 'wiring', 'Put it in your app', [
        Paragraph(
          h,
          'Each demo is a component. Its Model holds what the kit leaves to you, such as whether the Menu is open, and `onEmit` turns the kit’s events into its messages. Draw one in any view with `ActionMenu(h, { key })`. Pleat appears only where a part is piped through `css()`.',
        ),
        h.p
          .pipe(css(Design.body, Design.muted, Design.small))
          .children(
            Rich(
              h,
              'A Story or a Scene renders the kit’s parts but not its own update, so a test checks what the component does with the kit’s events through `childEmit`, and the styles on each part with `styleOf` from `@pleat/ui/testing`.',
            ),
          ),
      ]),
    )
