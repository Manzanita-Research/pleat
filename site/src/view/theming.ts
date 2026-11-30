import { Cause, Effect, Exit, Option, Schema, Stream } from 'effect'

import { Subscription, UiSchema, type View } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Style, type Theme, When } from '@pleat/core'
import { Catalog, Remote } from '@pleat/store'
import { css } from '@pleat/ui'

import { BrandPreset, brandPresetSource } from '../brandPresets.ts'
import { CodeBlock } from '../code.ts'
import * as Components from '../demo/theming/components.ts'
import componentsSource from '../demo/theming/components.ts?raw'
import { branded, decodeBrand } from '../demo/theming/decode.ts'
import decodeModuleSource from '../demo/theming/decode.ts?raw'
import * as Hardcoded from '../demo/theming/hardcoded.ts'
import hardcodedSource from '../demo/theming/hardcoded.ts?raw'
import {
  Brand,
  Density,
  Mode,
  Scope,
  inverted,
  scopeAttributes,
} from '../demo/theming/scope.ts'
import scopeSource from '../demo/theming/scope.ts?raw'
import '../demo/theming/themes.ts'
import * as Lights from '../demo/theming/shape.ts'
import shapeSource from '../demo/theming/shape.ts?raw'
import themesSource from '../demo/theming/themes.ts?raw'
import { contrastPairs, semantic } from '../demo/theming/tokens.ts'
import tokensSource from '../demo/theming/tokens.ts?raw'
import * as Design from '../design.ts'
import { AppRoute } from '../route.ts'
import { PageIntro, articleStyle } from './guide.ts'
import { Bullets, Paragraph, Rich, Section, Subsection } from './prose.ts'
import {
  LIGHT_FIELDS,
  Light,
  LightColor,
  LightPreset,
  type ShapeMessages,
  ShapeWorkbench,
  type StoreSource,
  lightPreset,
} from './themingShape.ts'

const { color, font, radius, space, text } = Design.tokens

// STYLES

const wide = Style.make({ display: 'flex', flexDirection: 'column', gap: space[4] })

const controls = Style.make({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: space[4],
})

const controlGroup = Style.make({
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[2],
})

const caption = Style.make({
  fontFamily: font.mono,
  fontSize: text.xs,
  color: color.muted,
})

const stage = Style.make({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: space[4],
}).pipe(
  Style.when(When.minWidth('56rem'), {
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
  }),
)

const panel = Style.make({ display: 'flex', flexDirection: 'column', gap: space[2] })

const scopeFrame = Style.make({
  flexGrow: 1,
  display: 'grid',
  alignContent: 'start',
  gap: space[4],
  padding: space[5],
  borderRadius: radius.lg,
  border: `1px solid ${color.line}`,
})

const sample = Style.make({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 8,
})

const codePair = Style.make({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: space[4],
}).pipe(
  Style.when(When.minWidth('64rem'), {
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
  }),
)

const scroller = Style.make({ maxHeight: '40rem', overflowY: 'auto' })

const table = Style.make({
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: text.sm,
})

const headerCell = Style.make({
  textAlign: 'left',
  verticalAlign: 'bottom',
  paddingBlock: space[2],
  paddingInline: space[3],
  borderBottom: `1px solid ${color.line}`,
  color: color.muted,
})

const cell = Style.make({
  minWidth: '9rem',
  textAlign: 'left',
  verticalAlign: 'top',
  paddingBlock: space[3],
  paddingInline: space[3],
  borderBottom: `1px solid ${color.line}`,
})

const tableFrame = Style.make({ overflowX: 'auto' })

const nest = Style.make({
  display: 'grid',
  gap: semantic.spacing.gap,
  padding: semantic.spacing.inset,
  borderRadius: radius.lg,
  border: `1px solid ${semantic.color.border}`,
})

const swatches = Style.make({
  display: 'grid',
  gap: space[2],
  gridTemplateColumns: 'repeat(auto-fill, minmax(11rem, 1fr))',
})

const swatchBase = Style.make({
  display: 'grid',
  gap: 2,
  padding: space[3],
  borderRadius: radius.md,
  border: `1px solid ${semantic.color.border}`,
})

const swatchSample = Style.make({ fontSize: text.lg, lineHeight: 1.1 })

const swatchName = Style.make({ fontFamily: font.mono, fontSize: text.xs })

const workbench = Style.merge(
  Design.card,
  Style.make({ display: 'grid', gap: space[5], padding: space[5] }),
).pipe(
  Style.when(When.minWidth('60rem'), {
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
  }),
)

const editor = Style.make({
  width: '100%',
  minHeight: 360,
  padding: space[4],
  resize: 'vertical',
  fontFamily: font.mono,
  fontSize: text.sm,
  lineHeight: 1.6,
  color: color.ink,
  backgroundColor: color.sunken,
  border: `1px solid ${color.line}`,
  borderRadius: radius.md,
}).pipe(Style.merge(Design.focusRing))

const result = Style.make({ display: 'flex', flexDirection: 'column', gap: space[3] })

const problem = Style.make({
  margin: 0,
  padding: space[4],
  borderRadius: radius.md,
  border: `1px solid ${color.accent}`,
  backgroundColor: color.accentSoft,
  fontFamily: font.mono,
  fontSize: text.xs,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
})

// PAIRS

const PAIRS = contrastPairs.map(pair => ({
  name: `${pair.text.path.at(-1)} on ${pair.background.path.at(-1)}`,
  style: Style.merge(
    swatchBase,
    Style.make({ backgroundColor: pair.background, color: pair.text }),
  ),
}))

// COUNTS

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(rgb|hsl|oklch)\(/g

const colorLiterals = (source: string): number =>
  [...source.matchAll(COLOR_LITERAL)].length

const HARDCODED_COLORS = colorLiterals(hardcodedSource)
const TOKEN_COLORS = colorLiterals(componentsSource)

// LABELS

const MODES: ReadonlyArray<readonly [Mode, string]> = [
  ['Light', 'Light'],
  ['Dark', 'Dark'],
  ['HighContrast', 'High contrast'],
]

const BRANDS: ReadonlyArray<readonly [Brand, string]> = [
  ['Harbor', 'Harbor'],
  ['Orchard', 'Orchard'],
]

const DENSITIES: ReadonlyArray<readonly [Density, string]> = [
  ['Comfortable', 'Comfortable'],
  ['Compact', 'Compact'],
]

const modeLabel = (mode: Mode): string =>
  MODES.find(([value]) => value === mode)?.[1] ?? mode

const scopeLabel = (scope: Scope): string =>
  `${modeLabel(scope.mode)} · ${scope.brand} · ${scope.density}`

const otherBrand = (brand: Brand): Brand => (brand === 'Harbor' ? 'Orchard' : 'Harbor')

// MODEL

/** The theming page's state: the scope the controls chose, the brand JSON in the
 *  decoder, and the light in the shape workbench, each with the example it came from, if
 *  it is still unedited. */
export const ThemingModel = Schema.Struct({
  scope: Scope,
  brandPreset: Schema.Option(BrandPreset),
  brandSource: Schema.String,
  light: Light,
  lightPreset: Schema.Option(LightPreset),
})
/** The theming page's state. */
export type ThemingModel = typeof ThemingModel.Type

// MESSAGE

/** What a reader does on the theming page, and the lights a followed theme store sends. */
export const ThemingMessage = UiSchema.TaggedEnum({
  SelectedMode: { mode: Mode },
  SelectedBrand: { brand: Brand },
  SelectedDensity: { density: Density },
  ClickedBrandPreset: { preset: BrandPreset },
  UpdatedBrandSource: { source: Schema.String },
  UpdatedLightColor: { color: LightColor, value: Schema.String },
  UpdatedToneLightness: { lightness: Schema.Number },
  UpdatedToneChroma: { chroma: Schema.Number },
  ClickedLightPreset: { preset: LightPreset },
  ReceivedStoreLight: { light: Light, version: Schema.Number },
})
/** What a reader does on the theming page. */
export type ThemingMessage = typeof ThemingMessage.Type

type H = Html.H<ThemingMessage>

// DEMO

type Kit = typeof Components

const SampleView = <M>(h: Html.H<M>, kit: Kit) =>
  h.div.pipe(css(kit.card)).children(
    h.div
      .pipe(css(sample))
      .children(
        h.span.pipe(css(kit.badge({ tone: 'Accent' }))).children('Admin'),
        h.span.pipe(css(kit.badge({ tone: 'Success' }))).children('3 seats left'),
        h.span.pipe(css(kit.badge({ tone: 'Danger' }))).children('Overdue'),
        h.span.pipe(css(kit.badge({ tone: 'Neutral' }))).children('Draft'),
      ),
    h.h3.pipe(css(kit.cardTitle)).children('Invite a teammate'),
    h.p
      .pipe(css(kit.cardBody))
      .children('They get access to every project in this workspace.'),
    h.label
      .pipe(css(kit.label))
      .children(
        'Email',
        h.input
          .attr('type', 'email')
          .attr('placeholder', 'name@company.com')
          .pipe(css(kit.input)),
      ),
    h.div.pipe(css(sample)).children(
      h.button
        .attr('type', 'button')
        .pipe(css(kit.button({ tone: 'Primary' })))
        .children('Send invite'),
      h.button
        .attr('type', 'button')
        .pipe(css(kit.button({ tone: 'Secondary' })))
        .children('Cancel'),
      h.button
        .attr('type', 'button')
        .pipe(css(kit.button({ tone: 'Danger' })))
        .children('Remove'),
    ),
  )

const SegmentControl = <A extends string>(
  h: H,
  title: string,
  options: ReadonlyArray<readonly [A, string]>,
  current: A,
  toMessage: (value: A) => ThemingMessage,
) =>
  h.div.pipe(css(controlGroup)).children(
    h.span.pipe(css(caption)).children(title),
    h.div
      .attr('role', 'group')
      .attr('aria-label', title)
      .pipe(css(Design.segment))
      .children(
        options.map(([value, label]) =>
          h.button
            .attr('type', 'button')
            .attr('aria-pressed', value === current ? 'true' : 'false')
            .on('click', toMessage(value))
            .pipe(css(Design.segmentButton))
            .children(label),
        ),
      ),
  )

const ControlsView = (h: H, scope: Scope) =>
  h.div.pipe(css(controls)).children(
    SegmentControl(h, 'Mode', MODES, scope.mode, mode =>
      ThemingMessage.SelectedMode({ mode }),
    ),
    SegmentControl(h, 'Brand', BRANDS, scope.brand, brand =>
      ThemingMessage.SelectedBrand({ brand }),
    ),
    SegmentControl(h, 'Density', DENSITIES, scope.density, density =>
      ThemingMessage.SelectedDensity({ density }),
    ),
  )

const DemoView = (h: H, scope: Scope) =>
  h.div
    .pipe(css(wide))
    .children(
      ControlsView(h, scope),
      h.div
        .pipe(css(stage))
        .children(
          h.div
            .pipe(css(panel))
            .children(
              h.span.pipe(css(caption)).children('components.ts: written against tokens'),
              h.div
                .attrs(scopeAttributes(scope))
                .pipe(css(Components.scopeRoot, scopeFrame))
                .children(SampleView(h, Components)),
            ),
          h.div
            .pipe(css(panel))
            .children(
              h.span.pipe(css(caption)).children('hardcoded.ts: values written in place'),
              h.div
                .pipe(css(Hardcoded.scopeRoot, scopeFrame))
                .children(SampleView(h, Hardcoded)),
            ),
        ),
    )

const NestedLevel = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  scope: Scope,
  children: C,
) =>
  h.div
    .attrs(scopeAttributes(scope))
    .pipe(css(Components.scopeRoot, nest))
    .children(
      h.span
        .pipe(css(caption, Style.make({ color: 'inherit' })))
        .children(scopeLabel(scope)),
      children,
    )

const NestedView = <M>(h: Html.H<M>, scope: Scope) => {
  const panelScope: Scope = { ...inverted(scope), density: 'Compact' }
  const calloutScope: Scope = {
    ...inverted(panelScope),
    brand: otherBrand(scope.brand),
  }
  const Buttons = () =>
    h.div.pipe(css(sample)).children(
      h.button
        .attr('type', 'button')
        .pipe(css(Components.button({ tone: 'Primary' })))
        .children('Save'),
      h.button
        .attr('type', 'button')
        .pipe(css(Components.button({})))
        .children('Cancel'),
      h.span.pipe(css(Components.badge({ tone: 'Accent' }))).children('New'),
    )
  return NestedLevel(h, scope, [
    Buttons(),
    NestedLevel(h, panelScope, [Buttons(), NestedLevel(h, calloutScope, [Buttons()])]),
  ])
}

const PairsView = <M>(h: Html.H<M>, scope: Scope) =>
  h.div
    .attrs(scopeAttributes(scope))
    .pipe(css(Components.scopeRoot, scopeFrame))
    .children(
      h.div
        .pipe(css(swatches))
        .children(
          PAIRS.map(pair =>
            h.div
              .pipe(css(pair.style))
              .children(
                h.span.pipe(css(swatchSample)).children('Aa'),
                h.span.pipe(css(swatchName)).children(pair.name),
              ),
          ),
        ),
    )

// DECODING

type Decoded =
  | Readonly<{ _tag: 'Brand'; theme: Theme.Theme }>
  | Readonly<{ _tag: 'Problem'; message: string }>

const problemMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)

const decodeBrandSource = (source: string): Decoded => {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch (error) {
    return { _tag: 'Problem', message: `Not JSON: ${problemMessage(error)}` }
  }
  const exit = Effect.runSyncExit(decodeBrand(parsed))
  return Exit.isSuccess(exit)
    ? { _tag: 'Brand', theme: exit.value }
    : { _tag: 'Problem', message: problemMessage(Cause.squash(exit.cause)) }
}

const BRAND_PRESETS: ReadonlyArray<readonly [BrandPreset, string]> = [
  ['Valid', 'A valid brand'],
  ['MissingHash', 'A hex without #'],
  ['Injection', 'A CSS injection attempt'],
  ['WrongKind', 'A word where a length goes'],
]

const DecodedView = <M>(h: Html.H<M>, model: ThemingModel) => {
  const decoded = decodeBrandSource(model.brandSource)
  return decoded._tag === 'Brand'
    ? h.div.pipe(css(result)).children(
        h.span.pipe(css(caption)).children('Decoded and applied to this scope'),
        h.div
          .attrs(scopeAttributes(model.scope))
          .pipe(branded(decoded.theme, Components.scopeRoot, scopeFrame))
          .children(SampleView(h, Components)),
      )
    : h.div
        .pipe(css(result))
        .children(
          h.span.pipe(css(caption)).children('Rejected before it became CSS'),
          h.pre.attr('role', 'status').pipe(css(problem)).children(decoded.message),
        )
}

const DecodeWorkbench = (h: H, model: ThemingModel) =>
  h.div.pipe(css(wide)).children(
    h.div
      .attr('role', 'group')
      .attr('aria-label', 'Example brand input')
      .pipe(css(Design.row(space[2])))
      .children(
        BRAND_PRESETS.map(([preset, title]) =>
          h.button
            .attr('type', 'button')
            .attr(
              'aria-pressed',
              Option.contains(model.brandPreset, preset) ? 'true' : 'false',
            )
            .on('click', ThemingMessage.ClickedBrandPreset({ preset }))
            .pipe(
              css(Design.button({ size: 'Small', tone: 'Quiet' }), Design.segmentButton),
            )
            .children(title),
        ),
      ),
    h.div.pipe(css(workbench)).children(
      h.label.pipe(css(result)).children(
        h.span.pipe(css(caption)).children('Brand from a settings API (editable)'),
        h.textarea
          .value(model.brandSource)
          .attr('spellcheck', 'false')
          .on('input', ({ value }) =>
            ThemingMessage.UpdatedBrandSource({ source: value }),
          )
          .pipe(css(editor)),
      ),
      DecodedView(h, model),
    ),
  )

// COSTS

const COSTS: ReadonlyArray<readonly [change: string, hardcoded: string, tokens: string]> =
  [
    [
      'Add dark mode',
      `Give each of the ${HARDCODED_COLORS} color literals a second value under a dark condition, in every component.`,
      'One mode theme of semantic aliases. No component changes.',
    ],
    [
      'Ship a second brand',
      'Find every blue, its hover, and its soft tint, then fork the components or thread a brand prop through them.',
      'One `Theme.extend` with a new ramp, radii, and title face.',
    ],
    [
      'Add a compact density',
      'Change every padding, gap, and font size, or add a size prop to each component.',
      'One density theme that points spacing and type at smaller steps.',
    ],
    [
      'A dark panel on a light page',
      'Duplicate the components, or override them with descendant selectors that fight specificity.',
      'Three attributes on the panel.',
    ],
    [
      'Check contrast',
      'Read every style to work out which text sits on which background.',
      'Walk `contrastPairs` in each mode.',
    ],
  ]

const CostTable = <M>(h: Html.H<M>) =>
  h.div
    .pipe(css(tableFrame))
    .children(
      h.table
        .pipe(css(table))
        .children(
          h.thead(
            h.tr(
              ['When the design changes', 'Hardcoded', 'Tokens'].map(title =>
                h.th.attr('scope', 'col').pipe(css(headerCell)).children(title),
              ),
            ),
          ),
          h.tbody(
            COSTS.map(([change, hardcoded, tokens]) =>
              h.tr(
                h.th.attr('scope', 'row').pipe(css(cell)).children(change),
                h.td.pipe(css(cell, Design.muted)).children(hardcoded),
                h.td.pipe(css(cell)).children(Rich(h, tokens)),
              ),
            ),
          ),
        ),
    )

// STORE

/** The theming page's route, which carries the store the light editor follows. */
const ThemingRoute = AppRoute.subset(['Theming'])

const DEFAULT_STORE_THEME = 'demo-paper'

const storeSource = (route: typeof ThemingRoute.Type): Option.Option<StoreSource> =>
  Option.map(Option.fromUndefinedOr(route.search.store), url => ({
    url,
    theme: route.search.theme ?? DEFAULT_STORE_THEME,
  }))

// NOTE: the store's values are decoded against the light's tokens by Remote, and against
// the Model's schema here, before they reach the Model.
const lightEntry = Catalog.theme(Lights.light, { shape: Lights.look })
const decodeLight = Schema.decodeUnknownOption(Light)

const storeLights = (url: string, theme: string): Stream.Stream<ThemingMessage> =>
  Remote.updates(Remote.make(url, theme, lightEntry)).pipe(
    Stream.map(({ version }) =>
      Option.map(decodeLight(version.values), light =>
        ThemingMessage.ReceivedStoreLight({ light, version: version.version }),
      ),
    ),
    Stream.filter(Option.isSome),
    Stream.map(message => message.value),
  )

// VIEW

const INITIAL_BRAND_PRESET: BrandPreset = 'Valid'
const INITIAL_LIGHT_PRESET: LightPreset = 'Paper'

const SHAPE_MESSAGES = {
  clickedPreset: preset => ThemingMessage.ClickedLightPreset({ preset }),
  updatedColor: (color, value) => ThemingMessage.UpdatedLightColor({ color, value }),
  updatedLightness: lightness => ThemingMessage.UpdatedToneLightness({ lightness }),
  updatedChroma: chroma => ThemingMessage.UpdatedToneChroma({ chroma }),
} satisfies ShapeMessages<ThemingMessage>

/** The theming page: layered tokens, themes, scopes, and brands decoded at runtime. With
 *  `?store=` in its route, the shape workbench follows that theme store's light. */
export const ThemingPage = Html.component({
  name: 'ThemingPage',
  props: Schema.Struct({ route: ThemingRoute }),
  model: ThemingModel,
  message: ThemingMessage,
}).make({
  init: () => ({
    scope: { mode: 'Light', brand: 'Harbor', density: 'Comfortable' },
    brandPreset: Option.some(INITIAL_BRAND_PRESET),
    brandSource: brandPresetSource(INITIAL_BRAND_PRESET),
    light: lightPreset(INITIAL_LIGHT_PRESET),
    lightPreset: Option.some(INITIAL_LIGHT_PRESET),
  }),
  update: {
    SelectedMode: ($, { mode }) => $.evolve({ scope: scope => ({ ...scope, mode }) }),
    SelectedBrand: ($, { brand }) => $.evolve({ scope: scope => ({ ...scope, brand }) }),
    SelectedDensity: ($, { density }) =>
      $.evolve({ scope: scope => ({ ...scope, density }) }),
    ClickedBrandPreset: ($, { preset }) =>
      $.evolve({
        brandPreset: Option.some(preset),
        brandSource: brandPresetSource(preset),
      }),
    UpdatedBrandSource: ($, { source }) =>
      $.evolve({ brandPreset: Option.none(), brandSource: source }),
    UpdatedLightColor: ($, { color, value }) =>
      $.evolve({
        light: light => ({ ...light, [LIGHT_FIELDS[color]]: value }),
        lightPreset: Option.none(),
      }),
    UpdatedToneLightness: ($, { lightness }) =>
      $.evolve({
        light: light => ({ ...light, tone: { ...light.tone, lightness } }),
        lightPreset: Option.none(),
      }),
    UpdatedToneChroma: ($, { chroma }) =>
      $.evolve({
        light: light => ({ ...light, tone: { ...light.tone, chroma } }),
        lightPreset: Option.none(),
      }),
    ClickedLightPreset: ($, { preset }) =>
      $.evolve({ light: lightPreset(preset), lightPreset: Option.some(preset) }),
    ReceivedStoreLight: ($, { light }) => $.evolve({ light, lightPreset: Option.none() }),
  },
  subscriptions: ({ props }) =>
    Option.match(storeSource(props.route), {
      onNone: () => [],
      onSome: ({ url, theme }) => [
        Subscription.make('storeLight', [url, theme], ([url, theme]) =>
          storeLights(url, theme),
        ),
      ],
    }),
  view: (h, model) =>
    h.article
      .pipe(css(articleStyle))
      .children(
        PageIntro(
          h,
          'Theming',
          'Build a design system, not a pile of values',
          'Tokens in three layers, themes that fill them, and components that only know what a value is for. Change the mode, the brand, or the density, and nothing in a component changes.',
        ),
        Section(h, 'try', 'The same components, twice', [
          Paragraph(
            h,
            'Both panels render the same card with the same markup. The left one reads tokens; the right one has its values written in place. They start out identical. Change the design and see which one follows.',
          ),
        ]),
        DemoView(h, model.scope),
        Section(h, 'layers', 'Three layers of tokens', [
          Paragraph(
            h,
            'A design system needs more than a list of colors. Pleat’s `Token.make` takes any tree of kinds, so the layers are just three trees:',
          ),
          Bullets(h, [
            '**Primitives** are the palette: color ramps, a spacing scale, radii, type sizes, typefaces, shadows. They are the only layer with literal values, and no component reads them.',
            '**Semantic tokens** say what a value is for: `surface`, `text`, `textMuted`, `accent`, `onAccent`, `danger`, `spacing.inset`, `typography.title`. Components read only these.',
            '**Component tokens** are the few knobs one component owns, such as `button.radius`, so every button can change without every control changing.',
          ]),
          Paragraph(
            h,
            'Text colors and the backgrounds they sit on come in named pairs: `text` on `surface`, `onAccent` on `accent`, `onDangerSoft` on `dangerSoft`. The file lists them in `contrastPairs`, so a contrast check can walk them in every mode.',
          ),
          CodeBlock(h, tokensSource, 'tokens.ts'),
        ]),
        Section(h, 'themes', 'Themes fill each layer', [
          Paragraph(
            h,
            'A theme can cover any tree of tokens, and a value can be another token. That gives each layer its own themes, and each theme a small job:',
          ),
          Bullets(h, [
            '**Brands** give the primitives values. Harbor is the base; Orchard is `Theme.extend(harbor, …)` with a new ramp, rounder corners, and a serif for titles.',
            '**Modes** point semantic colors at primitives. Dark and high contrast extend light, so each one lists only what differs.',
            '**Densities** point semantic spacing and type at different steps of the scales.',
            '**The system theme** holds aliases that never change, such as `button.radius` → `shape.control` → `radius.md`.',
          ]),
          Paragraph(
            h,
            '`Global.theme` applies each one at an attribute selector. Because an alias resolves wherever it is declared, a brand changes `brand[600]` and `accent` follows in every mode, with nothing written twice. Aliases are checked by kind, so pointing `surface` at a spacing step is a type error.',
          ),
          CodeBlock(h, themesSource, 'themes.ts'),
        ]),
        Section(h, 'components', 'Components read only semantic tokens', [
          Paragraph(
            h,
            `Here are the two files behind the panels above. They have the same structure. The difference is where the values live. \`hardcoded.ts\` has ${HARDCODED_COLORS} color literals. \`components.ts\` has ${TOKEN_COLORS}.`,
          ),
        ]),
        h.div
          .pipe(css(codePair))
          .children(
            h.div
              .pipe(css(scroller))
              .children(CodeBlock(h, componentsSource, 'components.ts')),
            h.div
              .pipe(css(scroller))
              .children(CodeBlock(h, hardcodedSource, 'hardcoded.ts')),
          ),
        h.div
          .pipe(css(Design.prose))
          .children(
            Paragraph(
              h,
              'The hardcoded version is not wrong today. It costs more each time the design moves:',
            ),
            CostTable(h),
          ),
        Section(h, 'scopes', 'Scoped and nested themes', [
          Paragraph(
            h,
            'A scope is an element with the three attributes. Everything under it reads that scope’s values, and scopes nest: a dark panel on a light page is a scope inside a scope.',
          ),
          Paragraph(
            h,
            'The page scope below follows the controls at the top. Inside it, a panel inverts the mode and turns compact, and inside that, a callout inverts again and switches brand. One component definition renders all three.',
          ),
        ]),
        NestedView(h, model.scope),
        h.div
          .pipe(css(Design.prose))
          .children(
            Subsection(h, 'Set every axis on a scope', [
              Paragraph(
                h,
                'Custom properties resolve `var()` where they are declared, and descendants inherit the result. If a nested scope set only a new brand, the semantic `accent` it inherited would still hold the outer brand’s color. Setting all three attributes on every scope re-declares every alias there, so they resolve against the scope’s own values. `scopeAttributes` makes that the only way to write one.',
              ),
              CodeBlock(h, scopeSource, 'scope.ts'),
            ]),
          ),
        Section(h, 'decode', 'Themes from outside the program', [
          Paragraph(
            h,
            'Some themes arrive at runtime: a customer’s brand from a settings API, or a palette a language model proposes. `Theme.decodePartial` checks each value it is given against its token’s kind and fails with a `SchemaError` that names the path, so a bad value never becomes CSS. It is the same closed-world idea as [generative interfaces](/generative): outside input can choose values, never write rules.',
          ),
          CodeBlock(h, decodeModuleSource, 'decode.ts'),
          Paragraph(
            h,
            'Edit the JSON or pick an example. A valid brand is applied inline to one scope, and every semantic alias below it follows, in whichever mode the controls at the top have chosen.',
          ),
        ]),
        DecodeWorkbench(h, model),
        Section(h, 'contrast', 'Contrast pairs', [
          Paragraph(
            h,
            'Every pair in `contrastPairs`, rendered in the scope chosen at the top. Switch modes to see each pair hold up, or not.',
          ),
        ]),
        PairsView(h, model.scope),
        Section(h, 'shapes', 'Shapes: provide the values last', [
          Paragraph(
            h,
            'A theme holds values. A shape holds the operations that make them: how each token is derived from a few others, before any of those exist. The values are provided later, the way an Effect `Layer` gets what it needs through `Layer.provide`. One shape can take many palettes.',
          ),
          Paragraph(
            h,
            'Below, a light is four colors and a tone. The shape lays ink over the ground for the panel and the rule, fades ink until it reads at APCA Lc 60 for muted text, picks whichever of ground or ink reads best on the dye, and makes four kind inks from one lightness and chroma. `Paint` does the arithmetic in JavaScript, so the built theme holds hex values that an editor theme or a contrast check can read as well as a browser.',
          ),
          CodeBlock(h, shapeSource, 'shape.ts'),
          Paragraph(
            h,
            'Change any of the five values. The shape runs again and the theme is bound to the panel with `Theme.bindings`. Each swatch shows its value and its APCA contrast with what it pairs with: ink for the ground, panel, and rule, the dye for onDye, and the ground for the rest.',
          ),
        ]),
        ShapeWorkbench(
          h,
          model.light,
          model.lightPreset,
          SHAPE_MESSAGES,
          storeSource(h.props.route),
        ),
        h.div
          .pipe(css(Design.prose))
          .children(
            Bullets(h, [
              '`Shape.build` takes only a shape that needs nothing more, so a missing light is a type error, not a blank page.',
              '`Shape.provide` keeps the light to itself: the theme declares the roles, and an alias to the light becomes its value. `Shape.provideMerge` declares both.',
              'A shape that reads and writes the same tree is a transformation, such as a density that scales the spacing or a brand that turns a hue. Provide it a light and you get the transformed light.',
              '`Shape.decode` checks a light from outside the program against each token’s kind before anything is derived from it.',
            ]),
          ),
      ),
})
