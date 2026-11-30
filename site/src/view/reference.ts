import type { Html } from '@effect/ui/html'
import { Style, When } from '@pleat/core'
import { css } from '@pleat/ui'

import * as Design from '../design.ts'
import { PageIntro, articleStyle } from './guide.ts'
import { OnThisPage, Rich } from './prose.ts'

const { color, font, space, text } = Design.tokens

type Entry = readonly [signature: string, description: string]
type Module = Readonly<{ name: string; summary: string; entries: ReadonlyArray<Entry> }>

const MODULES: ReadonlyArray<Module> = [
  {
    name: 'Style',
    summary:
      'Declarations under conditions. An idempotent monoid compiled to atomic classes.',
    entries: [
      [
        'Style.make(declarations)',
        'A style from a declaration block. Later keys win, including a shorthand after its longhands.',
      ],
      ['Style.empty', 'The style with no declarations; the identity of merge.'],
      [
        'Style.merge(self, that)',
        'Applies `that` after `self`. Dual: `Style.merge(that)` in a pipe. Memoized.',
      ],
      ['Style.mergeAll(styles)', 'Merges left to right.'],
      [
        'Style.when(condition, input)',
        'Adds declarations or a style under a condition. Use in a pipe.',
      ],
      [
        'Style.under(self, condition)',
        'Moves every declaration of a style under a condition.',
      ],
      [
        'Style.evolve(transforms)',
        'Maps values per property where the style is defined.',
      ],
      ['Style.mapDeclarations(self, f)', 'Maps or drops every declaration.'],
      [
        'Style.mark(marker)',
        'Puts a marker’s class on an element for relational conditions.',
      ],
      [
        'Style.get(style, property, condition?)',
        'The value declared under exactly that condition, as an Option.',
      ],
      [
        'Style.resolve(style, isActive)',
        'The declarations that take effect when the given atoms hold.',
      ],
      [
        'Style.declarations(style)',
        'Every declaration, with readable conditions, in emission order.',
      ],
      [
        'Style.use(style)',
        'The class attribute value; in a browser, also inserts the rules.',
      ],
      ['Style.Reducer, Style.Combiner', 'Merge as an Effect Reducer and Combiner.'],
    ],
  },
  {
    name: 'When',
    summary: 'Conditions, with a total precedence order.',
    entries: [
      [
        'When.always, When.all(...conditions)',
        'The top of the semilattice, and the meet.',
      ],
      [
        'When.hover, focus, focusVisible, focusWithin, active',
        'Interaction, weakest to strongest.',
      ],
      [
        'When.open, selected, checked, indeterminate, pressed, current, highlighted',
        'Element state, including the `data-*` attributes `@effect/ui-kit` sets.',
      ],
      [
        'When.closed, starting, ending, transitioning, instant',
        '`@effect/ui-kit` transition states. `instant` outranks `starting` and `ending`.',
      ],
      [
        'When.side(value), align(value), orientation(value), anchorHidden',
        'Where a positioned popup landed, and which way a list or slider runs.',
      ],
      [
        'When.valid, touched, dirty, filled, focused, required',
        'Field states from `@effect/ui-kit`.',
      ],
      ['When.disabled, invalid, readonly', 'Disabled and invalid outrank interaction.'],
      ['When.data(name, value?), When.aria(name, value)', 'Any data or ARIA attribute.'],
      [
        'When.dark, light, reducedMotion, motionSafe, moreContrast, canHover, print',
        'Media features.',
      ],
      [
        'When.minWidth(width), maxWidth(width), media(query)',
        'Breakpoints order themselves so mobile-first works.',
      ],
      ['When.container(query, name?), supports(query)', 'Container and feature queries.'],
      ['When.marker(name)', 'A named element for relational conditions.'],
      [
        'When.within(marker, condition?), precededBy(...), has(...)',
        'Ancestor, earlier sibling, and descendant conditions.',
      ],
      [
        'When.firstChild, lastChild, odd, even, empty, placeholderShown',
        'Structural pseudo-classes.',
      ],
      ['When.not(condition), pseudo(selector)', 'Negation and other pseudo-classes.'],
      ['When.before, after, placeholder, selection, backdrop', 'Pseudo-elements.'],
      [
        'When.compare(a, b), When.label(condition)',
        'The precedence order, and a readable description.',
      ],
    ],
  },
  {
    name: 'Recipe',
    summary: 'Finite variant families typed by Schema.',
    entries: [
      [
        'Recipe.make({ name, base, variants, defaults, compounds, descriptions })',
        'Creates a recipe. Options named `true` and `false` make a boolean dimension.',
      ],
      ['recipe(props)', 'The style for those props; the same object for equal props.'],
      [
        'recipe.schema',
        'An Effect Schema for the props. Defaulted dimensions are optional.',
      ],
      [
        'recipe.dimensions, recipe.defaults',
        'The options of each dimension, and the defaults.',
      ],
      ['Recipe.combinations(recipe)', 'Every combination with its style.'],
      ['Recipe.jsonSchema(recipe)', 'A JSON Schema document for the props.'],
    ],
  },
  {
    name: 'Var',
    summary: 'Typed custom properties for continuous values.',
    entries: [
      [
        'Var.make(name, schema, { fallback })',
        'A custom property `--name` whose values the schema describes.',
      ],
      ['Var.number(name), Var.string(name)', 'Shorthands for common schemas.'],
      [
        'Var.bind(variable, value)',
        'A binding for one render. Rejects values that could end the declaration.',
      ],
    ],
  },
  {
    name: 'Token and Theme',
    summary: 'Design tokens and the values that fill them.',
    entries: [
      [
        'Token.make(spec, { prefix })',
        'Tokens from a tree of kinds; `color.onAccent` becomes `--color-on-accent`.',
      ],
      [
        'Token.color, length, duration, fontFamily, number, value',
        'Kinds, each with a Schema that validates values.',
      ],
      [
        'Theme.make(tokens, values)',
        'A theme. Throws when a value does not match its kind.',
      ],
      ['Theme.extend(theme, tokens, partialValues)', 'Overrides part of a theme.'],
      [
        'Theme.schema(tokens), Theme.decode(tokens, input)',
        'Validate generated or stored themes with typed errors.',
      ],
      ['Theme.css(theme, selector)', 'The rule that applies a theme.'],
    ],
  },
  {
    name: 'Shape',
    summary: 'Themes as layers: tokens derived from values provided later.',
    entries: [
      ['Shape.succeed(tokens, values)', 'A shape that needs nothing, such as a palette.'],
      [
        'Shape.make(tokens, from, derive)',
        'Values for `tokens` derived from the values of `from`, one tree or several.',
      ],
      [
        'Shape.provide(self, that)',
        'Feeds `that` into `self` and keeps its values to itself. Dual.',
      ],
      ['Shape.provideMerge(self, that)', 'Feeds `that` into `self` and keeps both.'],
      ['Shape.merge(self, that)', 'Two shapes side by side.'],
      [
        'Shape.build(shape)',
        'The theme of a shape that needs nothing more. The types check that.',
      ],
      ['Shape.decode(tokens, input)', 'A shape from values outside the program.'],
    ],
  },
  {
    name: 'Global',
    summary: 'Rules outside the atomic layer.',
    entries: [
      [
        'Global.theme(theme, { selector, when })',
        'Applies a theme, optionally under an environment condition.',
      ],
      [
        'Global.rule(selector, declarations, { when })',
        'An element rule such as `body`.',
      ],
      [
        'Global.keyframes(name, frames)',
        'Defines an animation and returns its unique name.',
      ],
      ['Global.fontFace(declarations)', 'An `@font-face` rule.'],
    ],
  },
  {
    name: 'Calc and Color',
    summary: 'Value helpers that compile to CSS functions.',
    entries: [
      [
        'Calc.add, subtract, multiply, divide, negate, clamp, min, max',
        '`calc()` and friends. Numbers are pixels.',
      ],
      ['Color.mix(base, other, amount, space?)', '`color-mix()`.'],
      ['Color.alpha, lighten, darken, saturate, rotate', 'Relative OKLCH colors.'],
    ],
  },
  {
    name: 'Grid',
    summary: 'Unit grids, frames that fit them in whole pixels, and typed placement.',
    entries: [
      [
        'Grid.gerstner',
        '58 units, 2-unit gutters, splits 2 to 6, and a 28-unit half below 640px.',
      ],
      [
        'Grid.make({ units, gutter, columns, half })',
        'A grid. Throws on a split that leaves units over.',
      ],
      [
        'Grid.frame(grid, { fit, margin, min, size })',
        'How a page fits the grid: `host` and `field` styles.',
      ],
      [
        'Grid.fit(grid, frame, width)',
        'The unit, unit count, half, and margin at a width.',
      ],
      [
        'Grid.column(grid, { of, at, span, row, rows }, { half })',
        'Places a block on an exact split.',
      ],
      [
        'Grid.place(grid, { col, span, row, rows }, { half })',
        'Places a block by units.',
      ],
      ['Grid.split(grid, of)', 'Every column of a split.'],
      [
        'Grid.area, Grid.resolve',
        'A placement in units, and in pixels for a fitted frame.',
      ],
      ['Grid.units(grid, n)', 'A length of `n` units, in quarters.'],
      [
        'Grid.text, Grid.type',
        'Type sizes and quarter-unit leadings, as a style or a Recipe.',
      ],
      ['Grid.isHalf(grid)', 'The condition that holds on the half.'],
    ],
  },
  {
    name: 'Paint',
    summary: 'Color arithmetic computed in JavaScript, for deriving themes. Gives hex.',
    entries: [
      ['Paint.over(color, background, amount)', 'A translucent color on another.'],
      ['Paint.mix(base, other, amount)', 'A mix in OKLab.'],
      [
        'Paint.oklch(lightness, chroma, hue)',
        'An sRGB color, with chroma lowered to fit and lightness kept.',
      ],
      ['Paint.contrast(text, background)', 'APCA lightness contrast (Lc).'],
      [
        'Paint.fade(color, background, target)',
        'The color faded toward the background until it reads at `target` Lc.',
      ],
      ['Paint.mostLegible(background, candidates)', 'The candidate that reads best.'],
      ['Paint.distance(self, that)', 'ΔEOK between two colors.'],
    ],
  },
  {
    name: 'Sheet',
    summary: 'The stylesheet.',
    entries: [
      ['Sheet.render({ classNames })', 'The whole sheet, or only some atoms.'],
      [
        'Sheet.renderFor(html), Sheet.styleTag(html?)',
        'A page’s critical CSS, and a `<style data-pleat>` for it.',
      ],
      [
        'Sheet.mount(document), Sheet.insert(atoms)',
        'The browser side. `css()` calls these for you.',
      ],
    ],
  },
  {
    name: '@pleat/ui',
    summary: 'Effect UI views, server rendering, and tests.',
    entries: [
      [
        'css(...parts)',
        'A builder transform for `.pipe`: every style merged into the element’s class, every binding into its inline style. Piping twice merges.',
      ],
      [
        'cssClass(...styles)',
        'The class names as a string, for places that take one, such as `HtmlHead.bodyClass`.',
      ],
      [
        'layer',
        'Mounts the stylesheet and inserts themes and globals when the app starts. Optional.',
      ],
      [
        'withPleat(document, options) from @pleat/ui/server',
        'Wraps Effect UI’s `document` so each page’s head opens with its `<style data-pleat>`.',
      ],
      [
        'styleTag(rendered, options) from @pleat/ui/server',
        'That `<style data-pleat>` element, for documents built by hand.',
      ],
      [
        'gridOverlay(h, grid, { isShown, of }) from @pleat/ui/grid',
        'A grid’s numbered ruler, unit lines, baselines, and column tracks, drawn over a frame’s field.',
      ],
      [
        'gridKey(message, { key }) from @pleat/ui/grid',
        'A Subscription that sends `message` when G is pressed outside a text field.',
      ],
      [
        'styleOf(node), computedStyle(node, ...when) from @pleat/ui/testing',
        'The style on a Scene node, and the declarations in effect under some conditions, with no browser.',
      ],
    ],
  },
]

// STYLES

const moduleSection = Style.make({
  display: 'flex',
  flexDirection: 'column',
  gap: space[4],
  scrollMarginTop: '6rem',
})

const moduleHeader = Style.make({
  display: 'flex',
  flexDirection: 'column',
  gap: space[2],
  maxWidth: '46rem',
})

const moduleTitle = Style.make({
  fontFamily: font.sans,
  fontSize: '2rem',
  lineHeight: 1.1,
})

const entryTable = Style.make({
  borderTop: `1px solid ${color.line}`,
})

const entryRow = Style.make({
  display: 'grid',
  gap: space[1],
  paddingBlock: space[3],
  borderBottom: `1px solid ${color.line}`,
}).pipe(
  Style.when(When.minWidth('52rem'), {
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
    gap: space[5],
  }),
)

const signature = Style.make({
  fontFamily: font.mono,
  fontSize: '0.8125rem',
  lineHeight: 1.6,
  color: color.teal,
  overflowWrap: 'anywhere',
})

const description = Style.make({ fontSize: text.sm, color: color.muted })

const modules = Style.make({ display: 'flex', flexDirection: 'column', gap: space[8] })

// VIEW

const moduleId = (name: string): string => name.toLowerCase().replace(/[^a-z]+/g, '-')

const CONTENTS: ReadonlyArray<readonly [id: string, title: string]> = MODULES.map(
  module => [moduleId(module.name), module.name] as const,
)

/** The reference: every module and its exports, one line each. */
export const ReferencePage = <M>(h: Html.H<M>) =>
  h.article.pipe(css(articleStyle)).children(
    OnThisPage(h, CONTENTS),
    PageIntro(
      h,
      'Reference',
      'Every module at a glance',
      'Everything `@pleat/core` and `@pleat/ui` export. Each function’s TSDoc has the details and examples.',
    ),
    h.div.pipe(css(modules)).children(
      MODULES.map(module =>
        h.section
          .id(moduleId(module.name))
          .pipe(css(moduleSection))
          .children(
            h.div
              .pipe(css(moduleHeader))
              .children(
                h.h2.pipe(css(moduleTitle)).children(module.name),
                h.p.pipe(css(Design.muted)).children(Rich(h, module.summary)),
              ),
            h.div
              .pipe(css(entryTable))
              .children(
                module.entries.map(([name, text]) =>
                  h.div
                    .pipe(css(entryRow))
                    .children(
                      h.code.pipe(css(signature)).children(name),
                      h.span.pipe(css(description)).children(Rich(h, text)),
                    ),
                ),
              ),
          ),
      ),
    ),
  )
