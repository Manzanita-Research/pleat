// Every state condition in `When` against the attributes `@effect/ui-kit` really writes.
//
// Each part below is styled with `probe`, which sets one custom property per condition:
// `--open` under `When.open`, `--highlighted` under `When.highlighted`, and so on.
// `states(node)` reads back, through `computedStyle`, the conditions whose declaration
// applies to a node in its current state. So `expect(states(item)).toEqual(['highlighted'])`
// says that a style written for `When.highlighted` applies to the item, and that no style
// written for another state condition does.
//
// The kit parts own their state in their own updates. A Scene doesn't run a child's update,
// so these tests mount each component on `TestHost` as a Play, with a no-op `Html.Host` for
// the focus and scroll Commands the parts issue. Mounts don't run on `TestHost`, so nothing
// measured in a browser is here: a popup keeps `data-starting-style` until a browser ends
// its transition, and `data-anchor-hidden` needs a real anchor scrolled out of view.
//
// Not exercised here, because `TestHost` never writes the attribute:
// - `When.ending`: a closed Collapsible panel or Menu popup leaves the tree, or goes
//   straight to `data-closed`, with no `data-ending-style` in between.
// - `When.instant`: the Menu documents `data-instant="click"` and `"dismiss"` for keyboard
//   opening and Escape, and neither appears on `TestHost`.
// - `When.transitioning`: a Menu viewport writes it while the popup moves to another
//   trigger, which takes a second trigger and measured sizes.
// - `When.anchorHidden`: needs a measured anchor out of view.
// `When.side` and `When.align` are checked for `bottom`, `top`, `center` and `start`; the
// other values are the same `data-side` and `data-align` selectors with another value.

import { Effect, Layer, Schema } from 'effect'

import { UiSchema } from '@effect/ui'
import {
  Accordion,
  AccordionItem,
  Checkbox,
  Collapsible,
  Field,
  Input,
  Menu,
  NavigationLinks,
  Popover,
  Progress,
  Select,
  Separator,
  Switch,
  Tabs,
  Toggle,
  ToggleGroup,
  Tooltip,
} from '@effect/ui-kit'
import { Html } from '@effect/ui/html'
import { HtmlPlay } from '@effect/ui/html/testing'
import { Locator, TestHost } from '@effect/ui/testing'
import { describe, expect, it } from '@effect/vitest'
import { Style, When } from '@pleat/core'

import { css } from '../src/index.ts'
import { type StyledNode, computedStyle } from '../src/testing.ts'

// PROBE

const conditions = {
  disabled: When.disabled,
  invalid: When.invalid,
  valid: When.valid,
  touched: When.touched,
  dirty: When.dirty,
  filled: When.filled,
  focused: When.focused,
  required: When.required,
  readonly: When.readonly,
  checked: When.checked,
  indeterminate: When.indeterminate,
  selected: When.selected,
  pressed: When.pressed,
  current: When.current,
  open: When.open,
  closed: When.closed,
  highlighted: When.highlighted,
  starting: When.starting,
  ending: When.ending,
  transitioning: When.transitioning,
  instant: When.instant,
  anchorHidden: When.anchorHidden,
  placeholderShown: When.placeholderShown,
  sideTop: When.side('top'),
  sideBottom: When.side('bottom'),
  sideLeft: When.side('left'),
  sideRight: When.side('right'),
  alignStart: When.align('start'),
  alignCenter: When.align('center'),
  alignEnd: When.align('end'),
  horizontal: When.orientation('horizontal'),
  vertical: When.orientation('vertical'),
} satisfies Readonly<Record<string, When.Condition>>

type State = keyof typeof conditions

const names = Object.keys(conditions) as ReadonlyArray<State>

const probe = names.reduce(
  (style, name) => style.pipe(Style.when(conditions[name], { [`--${name}`]: 'on' })),
  Style.empty,
)

const probed = css(probe)

// NOTE: in the order of `conditions`, so an expected list reads the same way every time.
const states = (node: StyledNode): ReadonlyArray<State> => {
  const resolved = computedStyle(node)
  return names.filter(name => resolved[`--${name}`] === 'on')
}

const NoopHtmlHost = Layer.succeed(Html.Host, {
  focus: () => {},
  blur: () => {},
  scrollIntoView: () => {},
  measure: () => ({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
  }),
  select: () => {},
  requestSubmit: () => false,
  showPicker: () => false,
})

const KitHost = Layer.mergeAll(TestHost.layer(), NoopHtmlHost)

const testId = Locator.testId

// MENU

const MenuMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
  Ignored: {},
})

const menuItems = [
  { value: 'copy', label: 'Copy' },
  { value: 'paste', label: 'Paste', disabled: true },
  { value: 'cut', label: 'Cut' },
  { value: 'wrap', label: 'Wrap lines', checked: true },
]

const EditMenu = Html.component({
  name: 'EditMenu',
  model: Schema.Struct({ isOpen: Schema.Boolean }),
  message: MenuMessage,
}).make({
  init: () => ({ isOpen: false }),
  update: {
    RequestedOpen: $ => $.evolve({ isOpen: true }),
    RequestedClose: $ => $.evolve({ isOpen: false }),
    Picked: $ => $.evolve({ isOpen: false }),
    Ignored: $ => $.model,
  },
  view: (h, model) =>
    Menu(h, {
      props: { open: model.isOpen, items: menuItems },
      onEmit: {
        Picked: ({ value }) => MenuMessage.Picked({ value: String(value) }),
        Highlighted: () => MenuMessage.Ignored(),
        RequestedQuery: () => MenuMessage.Ignored(),
        Settled: () => MenuMessage.Ignored(),
        RequestedOpen: () => MenuMessage.RequestedOpen(),
        RequestedClose: () => MenuMessage.RequestedClose(),
      },
      view: menu =>
        h.div(
          menu
            .trigger({ element: h.button.attr('data-testid', 'trigger').pipe(probed) })
            .children('Edit'),
          menu.positioner(h.div.attr('data-testid', 'positioner').pipe(probed)).children(
            menu.popup(h.div.attr('data-testid', 'popup').pipe(probed)).children(
              menu
                .item({
                  element: h.div.attr('data-testid', 'copy').pipe(probed),
                  value: 'copy',
                })
                .children('Copy'),
              menu
                .item({
                  element: h.div.attr('data-testid', 'paste').pipe(probed),
                  value: 'paste',
                })
                .children('Paste'),
              menu
                .item({
                  element: h.div.attr('data-testid', 'cut').pipe(probed),
                  value: 'cut',
                })
                .children('Cut'),
              menu.separator(h.div.attr('data-testid', 'separator').pipe(probed)),
              menu
                .checkboxItem({
                  element: h.div.attr('data-testid', 'wrap').pipe(probed),
                  value: 'wrap',
                })
                .children('Wrap lines'),
            ),
          ),
        ),
    }),
})

describe('Menu', () => {
  it.effect('is closed until the trigger opens it', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(EditMenu, {})
      expect(states(play.root.get(testId('trigger')))).toEqual([])
      expect(states(play.root.get(testId('positioner')))).toEqual([
        'closed',
        'sideBottom',
        'alignCenter',
      ])
      expect(states(play.root.get(testId('popup')))).toEqual([
        'closed',
        'sideBottom',
        'alignCenter',
      ])
    }).pipe(Effect.provide(KitHost)),
  )

  it.effect(
    'opens on ArrowDown, starting its transition, with the first item highlighted',
    () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(EditMenu, {})
        yield* play.keydown(testId('trigger'), 'ArrowDown')
        expect(states(play.root.get(testId('positioner')))).toEqual([
          'open',
          'starting',
          'sideBottom',
          'alignCenter',
        ])
        expect(states(play.root.get(testId('popup')))).toEqual([
          'open',
          'starting',
          'sideBottom',
          'alignCenter',
        ])
        expect(states(play.root.get(testId('copy')))).toEqual(['highlighted'])
        expect(states(play.root.get(testId('paste')))).toEqual(['disabled'])
        expect(states(play.root.get(testId('cut')))).toEqual([])
        expect(states(play.root.get(testId('wrap')))).toEqual(['checked'])
        expect(states(play.root.get(testId('separator')))).toEqual(['horizontal'])
      }).pipe(Effect.provide(KitHost)),
  )

  it.effect('moves the highlight with the arrow keys, through a disabled item', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(EditMenu, {})
      yield* play.keydown(testId('trigger'), 'ArrowDown')
      yield* play.keydown(testId('popup'), 'ArrowDown')
      expect(states(play.root.get(testId('copy')))).toEqual([])
      expect(states(play.root.get(testId('paste')))).toEqual(['disabled', 'highlighted'])
      yield* play.keydown(testId('popup'), 'ArrowDown')
      expect(states(play.root.get(testId('paste')))).toEqual(['disabled'])
      expect(states(play.root.get(testId('cut')))).toEqual(['highlighted'])
    }).pipe(Effect.provide(KitHost)),
  )

  it.effect('closes on Escape', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(EditMenu, {})
      yield* play.keydown(testId('trigger'), 'ArrowDown')
      yield* play.keydown(testId('popup'), 'Escape')
      expect(states(play.root.get(testId('trigger')))).toEqual([])
      expect(states(play.root.get(testId('positioner')))).toContain('closed')
      expect(states(play.root.get(testId('positioner')))).not.toContain('open')
    }).pipe(Effect.provide(KitHost)),
  )

  // NOTE: the kit marks a trigger `data-pressed` while its popup is open, the same as a
  // Toggle that is on, so one button style reads as held down in both cases. Select and
  // Popover triggers do the same.
  it.effect('an open trigger is open and pressed', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(EditMenu, {})
      expect(states(play.root.get(testId('trigger')))).toEqual([])
      yield* play.keydown(testId('trigger'), 'ArrowDown')
      expect(states(play.root.get(testId('trigger')))).toEqual(['pressed', 'open'])
    }).pipe(Effect.provide(KitHost)),
  )
})

// CHECKBOX, SWITCH, TOGGLE

const ToggledMessage = UiSchema.TaggedEnum({ Toggled: { isOn: Schema.Boolean } })

const Controls = Html.component({
  name: 'Controls',
  model: Schema.Struct({ isOn: Schema.Boolean }),
  message: ToggledMessage,
}).make({
  init: () => ({ isOn: false }),
  update: { Toggled: ($, { isOn }) => $.evolve({ isOn }) },
  view: (h, model) =>
    h.div(
      Checkbox(h, {
        key: 'checkbox',
        props: { checked: model.isOn },
        onEmit: { Toggled: ({ checked }) => ToggledMessage.Toggled({ isOn: checked }) },
        view: checkbox =>
          checkbox
            .root(h.button.attr('data-testid', 'checkbox').pipe(probed))
            .children(
              checkbox.indicator(h.span.attr('data-testid', 'tick').pipe(probed)),
            ),
      }),
      Checkbox(h, {
        key: 'mixed',
        props: { checked: false, indeterminate: true },
        onEmit: { Toggled: () => ToggledMessage.Toggled({ isOn: model.isOn }) },
        view: checkbox =>
          checkbox.root(h.button.attr('data-testid', 'mixed').pipe(probed)),
      }),
      Checkbox(h, {
        key: 'locked',
        props: { checked: true, disabled: true, readOnly: true, required: true },
        onEmit: { Toggled: () => ToggledMessage.Toggled({ isOn: model.isOn }) },
        view: checkbox =>
          checkbox.root(h.button.attr('data-testid', 'locked').pipe(probed)),
      }),
      Switch(h, {
        props: { checked: model.isOn },
        onToggle: ({ checked }) => ToggledMessage.Toggled({ isOn: checked }),
        view: parts =>
          parts
            .root(h.button.attr('data-testid', 'switch').pipe(probed))
            .children(parts.thumb(h.span.attr('data-testid', 'thumb').pipe(probed))),
      }),
      Switch(h, {
        props: { checked: false, disabled: true, readOnly: true, required: true },
        onToggle: () => ToggledMessage.Toggled({ isOn: model.isOn }),
        view: parts =>
          parts.root(h.button.attr('data-testid', 'locked-switch').pipe(probed)),
      }),
      Toggle(h, {
        props: { pressed: model.isOn },
        onToggle: ({ pressed }) => ToggledMessage.Toggled({ isOn: pressed }),
      })
        .attr('data-testid', 'toggle')
        .pipe(probed)
        .children('B'),
      Toggle(h, {
        props: { pressed: false, disabled: true },
        onToggle: () => ToggledMessage.Toggled({ isOn: model.isOn }),
      })
        .attr('data-testid', 'disabled-toggle')
        .pipe(probed)
        .children('I'),
    ),
})

describe('Checkbox, Switch and Toggle', () => {
  it.effect('a click turns each on, and only the on state applies', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Controls, {})
      expect(states(play.root.get(testId('checkbox')))).toEqual([])
      expect(states(play.root.get(testId('switch')))).toEqual([])
      expect(states(play.root.get(testId('thumb')))).toEqual([])
      expect(states(play.root.get(testId('toggle')))).toEqual([])

      yield* play.click(testId('checkbox'))
      expect(states(play.root.get(testId('checkbox')))).toEqual(['checked'])
      expect(states(play.root.get(testId('tick')))).toEqual(['checked'])
      expect(states(play.root.get(testId('switch')))).toEqual(['checked'])
      expect(states(play.root.get(testId('thumb')))).toEqual(['checked'])
      expect(states(play.root.get(testId('toggle')))).toEqual(['pressed'])

      yield* play.click(testId('switch'))
      expect(states(play.root.get(testId('checkbox')))).toEqual([])
      expect(states(play.root.get(testId('toggle')))).toEqual([])
    }).pipe(Effect.provide(KitHost)),
  )

  it.effect('a mixed checkbox is indeterminate and not checked', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Controls, {})
      expect(states(play.root.get(testId('mixed')))).toEqual(['indeterminate'])
    }).pipe(Effect.provide(KitHost)),
  )

  it.effect('disabled, read-only and required apply where the kit sets them', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Controls, {})
      expect(states(play.root.get(testId('locked')))).toEqual([
        'disabled',
        'required',
        'readonly',
        'checked',
      ])
      expect(states(play.root.get(testId('locked-switch')))).toEqual([
        'disabled',
        'required',
        'readonly',
      ])
      expect(states(play.root.get(testId('disabled-toggle')))).toEqual(['disabled'])
    }).pipe(Effect.provide(KitHost)),
  )
})

// COLLAPSIBLE AND ACCORDION

const OpenedMessage = UiSchema.TaggedEnum({
  Toggled: { isOpen: Schema.Boolean },
  ToggledItems: { value: Schema.Array(Schema.String) },
  Ignored: {},
})

const Disclosures = Html.component({
  name: 'Disclosures',
  model: Schema.Struct({ isOpen: Schema.Boolean, items: Schema.Array(Schema.String) }),
  message: OpenedMessage,
}).make({
  init: () => ({ isOpen: false, items: [] }),
  update: {
    Toggled: ($, { isOpen }) => $.evolve({ isOpen }),
    ToggledItems: ($, { value }) => $.evolve({ items: value }),
    Ignored: $ => $.model,
  },
  view: (h, model) =>
    h.div(
      Collapsible(h, {
        props: { open: model.isOpen },
        onEmit: {
          Toggled: ({ open }) => OpenedMessage.Toggled({ isOpen: open }),
          Settled: () => OpenedMessage.Ignored(),
        },
        view: collapsible =>
          collapsible
            .root(h.div.attr('data-testid', 'collapsible').pipe(probed))
            .children(
              collapsible
                .trigger(h.button.attr('data-testid', 'collapsible-trigger').pipe(probed))
                .children('Details'),
              collapsible
                .panel(h.div.attr('data-testid', 'collapsible-panel').pipe(probed))
                ?.children('Three to five days.'),
            ),
      }),
      Accordion(h, {
        props: { value: model.items },
        onEmit: {
          Toggled: ({ value }) =>
            OpenedMessage.ToggledItems({ value: value.map(item => String(item)) }),
        },
        view: accordion =>
          accordion.root(h.div.attr('data-testid', 'accordion').pipe(probed)).children(
            AccordionItem(h, {
              key: 'shipping',
              props: { value: 'shipping', index: 0 },
              view: item =>
                item
                  .root(h.div.attr('data-testid', 'accordion-item').pipe(probed))
                  .children(
                    item
                      .header(h.h3)
                      .children(
                        item
                          .trigger(
                            h.button
                              .attr('data-testid', 'accordion-trigger')
                              .pipe(probed),
                          )
                          .children('Shipping'),
                      ),
                    item
                      .panel(h.div.attr('data-testid', 'accordion-panel').pipe(probed))
                      ?.children('Ships in a day.'),
                  ),
            }),
          ),
      }),
    ),
})

describe('Collapsible and Accordion', () => {
  it.effect('the root, trigger and panel are open only while open', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Disclosures, {})
      expect(states(play.root.get(testId('collapsible')))).toEqual(['closed'])
      expect(states(play.root.get(testId('collapsible-trigger')))).toEqual([])
      expect(play.root.query(testId('collapsible-panel'))).toBeUndefined()

      yield* play.click(testId('collapsible-trigger'))
      expect(states(play.root.get(testId('collapsible')))).toEqual(['open', 'starting'])
      expect(states(play.root.get(testId('collapsible-trigger')))).toEqual([
        'open',
        'starting',
      ])
      expect(states(play.root.get(testId('collapsible-panel')))).toEqual([
        'open',
        'starting',
      ])

      yield* play.click(testId('collapsible-trigger'))
      expect(states(play.root.get(testId('collapsible')))).toEqual(['closed'])
      expect(states(play.root.get(testId('collapsible-trigger')))).toEqual([])
    }).pipe(Effect.provide(KitHost)),
  )

  it.effect('an accordion item, its trigger and panel are open only while open', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Disclosures, {})
      expect(states(play.root.get(testId('accordion')))).toEqual(['vertical'])
      expect(states(play.root.get(testId('accordion-item')))).toEqual([
        'closed',
        'vertical',
      ])
      expect(states(play.root.get(testId('accordion-trigger')))).toEqual(['vertical'])

      yield* play.click(testId('accordion-trigger'))
      expect(states(play.root.get(testId('accordion-item')))).toEqual([
        'open',
        'starting',
        'vertical',
      ])
      expect(states(play.root.get(testId('accordion-trigger')))).toContain('open')
      expect(states(play.root.get(testId('accordion-panel')))).toContain('open')
    }).pipe(Effect.provide(KitHost)),
  )
})

// TABS, TOGGLE GROUP, SEPARATOR, NAVIGATION LINKS

const PickedMessage = UiSchema.TaggedEnum({ Picked: { value: Schema.String } })

const Navigation = Html.component({
  name: 'Navigation',
  model: Schema.Struct({ tab: Schema.String }),
  message: PickedMessage,
}).make({
  init: () => ({ tab: 'overview' }),
  update: { Picked: ($, { value }) => $.evolve({ tab: value }) },
  view: (h, model) =>
    h.div(
      Tabs(h, {
        props: {
          value: model.tab,
          tabs: [
            { value: 'overview' },
            { value: 'projects' },
            { value: 'account', disabled: true },
          ],
        },
        onEmit: {
          Selected: ({ value }) => PickedMessage.Picked({ value: String(value) }),
        },
        view: tabs =>
          tabs.root(h.div).children(
            tabs.list(h.div.attr('data-testid', 'tab-list').pipe(probed)).children(
              tabs
                .tab({
                  element: h.button.attr('data-testid', 'overview').pipe(probed),
                  value: 'overview',
                })
                .children('Overview'),
              tabs
                .tab({
                  element: h.button.attr('data-testid', 'projects').pipe(probed),
                  value: 'projects',
                })
                .children('Projects'),
              tabs
                .tab({
                  element: h.button.attr('data-testid', 'account').pipe(probed),
                  value: 'account',
                })
                .children('Account'),
            ),
            tabs.panel({ element: h.div, value: 'overview' })?.children('Stats'),
            tabs.panel({ element: h.div, value: 'projects' })?.children('Milestones'),
            tabs.panel({ element: h.div, value: 'account' })?.children('Profile'),
          ),
      }),
      ToggleGroup(h, {
        props: {
          value: [model.tab],
          items: [{ value: 'overview' }, { value: 'projects' }],
          orientation: 'vertical',
        },
        onEmit: ({ value }) =>
          PickedMessage.Picked({ value: String(value[0] ?? model.tab) }),
        view: group =>
          group.root(h.div.attr('data-testid', 'group').pipe(probed)).children(
            group.item({
              element: h.button
                .attr('data-testid', 'group-overview')
                .attr('aria-label', 'Overview')
                .pipe(probed),
              value: 'overview',
            }),
            group.item({
              element: h.button
                .attr('data-testid', 'group-projects')
                .attr('aria-label', 'Projects')
                .pipe(probed),
              value: 'projects',
            }),
          ),
      }),
      Separator(h, { props: { orientation: 'vertical' } })
        .attr('data-testid', 'rule')
        .pipe(probed),
      NavigationLinks(h, {
        view: links =>
          links.root(h.nav.attr('aria-label', 'Main')).children(
            links.list(h.ul).children(
              ['overview', 'projects'].map(page =>
                links.item(h.li.key(page)).children(
                  links
                    .link({
                      element: h.a
                        .attr('href', `/${page}`)
                        .attr('data-testid', `link-${page}`)
                        .pipe(probed),
                      active: page === model.tab,
                    })
                    .children(page),
                ),
              ),
            ),
          ),
      }),
    ),
})

describe('Tabs, ToggleGroup, Separator and NavigationLinks', () => {
  it.effect('the active tab is selected and the others are not', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Navigation, {})
      expect(states(play.root.get(testId('tab-list')))).toEqual(['horizontal'])
      expect(states(play.root.get(testId('overview')))).toEqual([
        'selected',
        'horizontal',
      ])
      expect(states(play.root.get(testId('projects')))).toEqual(['horizontal'])
      expect(states(play.root.get(testId('account')))).toEqual(['disabled', 'horizontal'])

      yield* play.click(testId('projects'))
      expect(states(play.root.get(testId('overview')))).toEqual(['horizontal'])
      expect(states(play.root.get(testId('projects')))).toEqual([
        'selected',
        'horizontal',
      ])
    }).pipe(Effect.provide(KitHost)),
  )

  it.effect('a toggle group item is pressed, and the group has its orientation', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Navigation, {})
      expect(states(play.root.get(testId('group')))).toEqual(['vertical'])
      expect(states(play.root.get(testId('group-overview')))).toContain('pressed')
      expect(states(play.root.get(testId('group-projects')))).not.toContain('pressed')
      expect(states(play.root.get(testId('rule')))).toEqual(['vertical'])
    }).pipe(Effect.provide(KitHost)),
  )

  it.effect('the active link is current and the others are not', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Navigation, {})
      expect(states(play.root.get(testId('link-overview')))).toEqual(['current'])
      expect(states(play.root.get(testId('link-projects')))).toEqual([])
    }).pipe(Effect.provide(KitHost)),
  )
})

// FIELD

const FieldMessage = UiSchema.TaggedEnum({ Updated: { value: Schema.String } })

const Form = Html.component({
  name: 'Form',
  props: Schema.Struct({ isDisabled: Schema.Boolean }),
  model: Schema.Struct({ name: Schema.String }),
  message: FieldMessage,
}).make({
  init: () => ({ name: '' }),
  update: { Updated: ($, { value }) => $.evolve({ name: value }) },
  view: (h, model) =>
    Field(h, {
      props: {
        invalid: model.name === '',
        filled: model.name !== '',
        dirty: model.name !== '',
        disabled: h.props.isDisabled,
      },
      view: field =>
        field.root(h.div.attr('data-testid', 'field').pipe(probed)).children(
          field.label(h.label.attr('data-testid', 'label').pipe(probed)).children('Name'),
          Input(h, {
            element: field.control(h.input.attr('data-testid', 'control').pipe(probed)),
            props: { value: model.name },
            onUpdate: ({ value }) => FieldMessage.Updated({ value }),
          }).attr('required', ''),
        ),
    }),
})

describe('Field', () => {
  it.effect('an empty field is invalid, and a filled one valid, filled and dirty', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Form, { isDisabled: false })
      expect(states(play.root.get(testId('field')))).toEqual(['invalid'])
      expect(states(play.root.get(testId('label')))).toEqual(['invalid'])
      expect(states(play.root.get(testId('control')))).toEqual(['invalid', 'required'])

      yield* play.type(testId('control'), 'Ada')
      expect(states(play.root.get(testId('field')))).toEqual(['valid', 'dirty', 'filled'])
      expect(states(play.root.get(testId('control')))).toEqual([
        'valid',
        'dirty',
        'filled',
        'required',
      ])
    }).pipe(Effect.provide(KitHost)),
  )

  it.effect('a field is focused while its control has focus, and touched once left', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Form, { isDisabled: false })
      yield* play.focus(testId('control'))
      expect(states(play.root.get(testId('label')))).toEqual(['invalid', 'focused'])
      expect(states(play.root.get(testId('field')))).not.toContain('touched')
      yield* play.blur(testId('control'))
      expect(states(play.root.get(testId('label')))).toEqual(['invalid', 'touched'])
    }).pipe(Effect.provide(KitHost)),
  )

  it.effect('every part of a disabled field is disabled', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Form, { isDisabled: true })
      expect(states(play.root.get(testId('field')))).toContain('disabled')
      expect(states(play.root.get(testId('label')))).toContain('disabled')
      expect(states(play.root.get(testId('control')))).toContain('disabled')
    }).pipe(Effect.provide(KitHost)),
  )
})

// SELECT

const SelectMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
  Ignored: {},
})

const themes = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

const ThemePicker = Html.component({
  name: 'ThemePicker',
  model: Schema.Struct({ isOpen: Schema.Boolean, theme: Schema.NullOr(Schema.String) }),
  message: SelectMessage,
}).make({
  init: () => ({ isOpen: false, theme: null }),
  update: {
    RequestedOpen: $ => $.evolve({ isOpen: true }),
    RequestedClose: $ => $.evolve({ isOpen: false }),
    Picked: ($, { value }) => $.evolve({ isOpen: false, theme: value }),
    Ignored: $ => $.model,
  },
  view: (h, model) =>
    Select(h, {
      props: {
        open: model.isOpen,
        value: model.theme,
        items: themes,
        placeholder: 'Theme',
        required: true,
        alignItemWithTrigger: false,
      },
      onEmit: {
        RequestedOpen: () => SelectMessage.RequestedOpen(),
        RequestedClose: () => SelectMessage.RequestedClose(),
        Picked: ({ value }) => SelectMessage.Picked({ value: String(value) }),
        Settled: () => SelectMessage.Ignored(),
      },
      view: select =>
        h.div(
          select
            .trigger(h.button.attr('data-testid', 'select-trigger').pipe(probed))
            .children(
              select.value(h.span.attr('data-testid', 'select-value').pipe(probed)),
            ),
          select
            .positioner(h.div.attr('data-testid', 'select-positioner').pipe(probed))
            .children(
              select.popup(h.div).children(
                themes.map(({ label, value }) =>
                  select
                    .item({
                      element: h.div.attr('data-testid', value).pipe(probed),
                      value,
                    })
                    .children(select.itemText(h.div).children(label)),
                ),
              ),
            ),
        ),
    }),
})

describe('Select', () => {
  it.effect(
    'shows its placeholder until an item is picked, and the item is selected',
    () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(ThemePicker, {})
        // NOTE: the trigger writes `data-placeholder` too, as the kit documents.
        expect(states(play.root.get(testId('select-trigger')))).toEqual([
          'required',
          'placeholderShown',
        ])
        expect(states(play.root.get(testId('select-value')))).toEqual([
          'placeholderShown',
        ])

        yield* play.keydown(testId('select-trigger'), 'ArrowDown')
        expect(states(play.root.get(testId('select-trigger')))).toContain('open')
        expect(states(play.root.get(testId('select-positioner')))).toEqual([
          'open',
          'starting',
          'sideBottom',
          'alignCenter',
        ])
        expect(states(play.root.get(testId('light')))).toEqual(['highlighted'])
        expect(states(play.root.get(testId('dark')))).toEqual([])

        yield* play.keydown(testId('light'), 'ArrowDown')
        yield* play.keydown(testId('dark'), 'Enter')
        expect(states(play.root.get(testId('select-value')))).toEqual([])
        expect(states(play.root.get(testId('select-trigger')))).not.toContain('open')
        expect(states(play.root.get(testId('dark')))).toContain('selected')
        expect(states(play.root.get(testId('light')))).not.toContain('selected')
      }).pipe(Effect.provide(KitHost)),
  )
})

// POPOVER AND TOOLTIP

const PopupMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Ignored: {},
})

const Popups = Html.component({
  name: 'Popups',
  props: Schema.Struct({ isTooltipDisabled: Schema.Boolean }),
  model: Schema.Struct({ isOpen: Schema.Boolean }),
  message: PopupMessage,
}).make({
  init: () => ({ isOpen: false }),
  update: {
    RequestedOpen: $ => $.evolve({ isOpen: true }),
    RequestedClose: $ => $.evolve({ isOpen: false }),
    Ignored: $ => $.model,
  },
  view: (h, model) =>
    h.div(
      Popover(h, {
        props: { open: model.isOpen, side: 'top', align: 'start' },
        onEmit: {
          RequestedOpen: () => PopupMessage.RequestedOpen(),
          RequestedClose: () => PopupMessage.RequestedClose(),
          Settled: () => PopupMessage.Ignored(),
        },
        view: popover =>
          h.div(
            popover
              .trigger({
                element: h.button.attr('data-testid', 'popover-trigger').pipe(probed),
              })
              .children('Inbox'),
            popover
              .portal(h.div)
              ?.children(
                popover
                  .positioner(
                    h.div.attr('data-testid', 'popover-positioner').pipe(probed),
                  )
                  .children(
                    popover
                      .popup(h.div.attr('data-testid', 'popover-popup').pipe(probed))
                      .children('All caught up.'),
                  ),
              ),
          ),
      }),
      Tooltip(h, {
        props: { open: false, disabled: h.props.isTooltipDisabled },
        onEmit: {
          RequestedOpen: () => PopupMessage.Ignored(),
          RequestedClose: () => PopupMessage.Ignored(),
        },
        view: tooltip =>
          h.div(
            tooltip
              .trigger(
                h.button
                  .attr('data-testid', 'tooltip-trigger')
                  .attr('aria-label', 'Bold')
                  .pipe(probed),
              )
              .children('B'),
            tooltip.positioner(h.div).children(tooltip.popup(h.div).children('Bold')),
          ),
      }),
    ),
})

describe('Popover and Tooltip', () => {
  it.effect('a popover opens on its side and alignment', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Popups, { isTooltipDisabled: false })
      expect(states(play.root.get(testId('popover-trigger')))).toEqual([])
      yield* play.click(testId('popover-trigger'))
      expect(states(play.root.get(testId('popover-trigger')))).toContain('open')
      // NOTE: the kit documents `data-starting-style` on the popup, not the positioner.
      expect(states(play.root.get(testId('popover-positioner')))).toEqual([
        'open',
        'sideTop',
        'alignStart',
      ])
      expect(states(play.root.get(testId('popover-popup')))).toEqual([
        'open',
        'starting',
        'sideTop',
        'alignStart',
      ])
    }).pipe(Effect.provide(KitHost)),
  )

  // NOTE: a Tooltip's `disabled` turns the tooltip off, not its trigger: the button still
  // works. The kit writes `data-trigger-disabled` for it, which `When.disabled` leaves alone.
  it.effect('a trigger whose tooltip is off is not disabled', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Popups, { isTooltipDisabled: true })
      const trigger = play.root.get(testId('tooltip-trigger'))
      expect(trigger.attrs?.['data-trigger-disabled']).toBeDefined()
      expect(states(trigger)).not.toContain('disabled')
    }).pipe(Effect.provide(KitHost)),
  )
})

// PROGRESS

const Upload = Html.component({
  name: 'Upload',
  props: Schema.Struct({ sent: Schema.NullOr(Schema.Finite) }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: $ => $.model,
  view: h =>
    Progress(h, {
      props: { value: h.props.sent },
      view: progress =>
        progress
          .root(h.div.attr('data-testid', 'progress').pipe(probed))
          .children(progress.track(h.div).children(progress.indicator(h.div))),
    }),
})

describe('Progress', () => {
  it.effect('a progress bar with no value is indeterminate', () =>
    Effect.gen(function* () {
      const unknown = yield* HtmlPlay.make(Upload, { sent: null })
      expect(states(unknown.root.get(testId('progress')))).toEqual(['indeterminate'])
      const known = yield* HtmlPlay.make(Upload, { sent: 40 })
      expect(states(known.root.get(testId('progress')))).toEqual([])
    }).pipe(Effect.provide(KitHost)),
  )
})
