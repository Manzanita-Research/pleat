import { Cause, Effect, Exit, Option, Schema } from 'effect'

import { UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Recipe, Style, Theme, Var, When } from '@pleat/core'
import { css } from '@pleat/ui'

import { CodeBlock } from '../code.ts'
import { type Pair, type Verdict, check, failures, score } from '../contrast/check.ts'
import {
  CHANNEL_KEY,
  CHANNEL_RANGE,
  Channel,
  DEMO_PAIRS,
  INITIAL_PRESET,
  INITIAL_SWATCH,
  PRESETS,
  Palette,
  PalettePreset,
  SWATCH_KEY,
  Swatch,
  decodeDemoTheme,
  demoTokens,
  oklchCss,
  paletteTheme,
  paletteValues,
} from '../contrast/demo.ts'
import {
  type Metric,
  USE_CASE_LABEL,
  type UseCase,
  apca,
  isInSrgb,
  wcag2,
} from '../contrast/metric.ts'
import { SITE_PAIRS, SITE_THEMES } from '../contrast/site.ts'
import * as Design from '../design.ts'
import decodeSource from '../snippet/contrastDecode.ts?raw'
import pairsSource from '../snippet/contrastPairs.ts?raw'
import testSource from '../snippet/contrastTest.ts?raw'
import { PageIntro, articleStyle } from './guide.ts'
import { Bullets, Paragraph, Section } from './prose.ts'

const { color, font, radius, space, text } = Design.tokens

// SAMPLES

const sampleText = Var.string('sample-text')
const sampleBackground = Var.string('sample-background')

const sampleColors = (foreground: string, background: string) =>
  [Var.bind(sampleText, foreground), Var.bind(sampleBackground, background)] as const

// STYLES

const wide = Style.make({ display: 'flex', flexDirection: 'column', gap: space[5] })

const tableFrame = Style.make({
  overflowX: 'auto',
  border: `1px solid ${color.line}`,
  borderRadius: radius.lg,
  backgroundColor: color.surface,
})

const table = Style.make({
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: text.sm,
  fontVariantNumeric: 'tabular-nums',
})

const tableCaption = Style.make({
  captionSide: 'top',
  textAlign: 'start',
  paddingBlock: space[3],
  paddingInline: space[4],
  fontFamily: font.mono,
  fontSize: text.xs,
  color: color.muted,
  borderBottom: `1px solid ${color.line}`,
})

const headerCell = Style.make({
  textAlign: 'start',
  paddingBlock: space[2],
  paddingInline: space[3],
  fontFamily: font.mono,
  fontSize: text.xs,
  fontWeight: 500,
  color: color.muted,
  whiteSpace: 'nowrap',
})

const cell = Style.make({
  textAlign: 'start',
  paddingBlock: space[2],
  paddingInline: space[3],
  borderTop: `1px solid ${color.line}`,
  verticalAlign: 'middle',
})

const wideCells = Style.empty.pipe(
  Style.when(When.minWidth('40rem'), { paddingInline: space[4] }),
)

const rowHeading = Style.make({ display: 'flex', flexDirection: 'column', gap: 2 })

const rowNote = Style.make({ fontWeight: 400, fontSize: text.xs, color: color.muted })

const nowrap = Style.make({ whiteSpace: 'nowrap' })

const scoreCell = Style.make({
  display: 'inline-flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: space[2],
  rowGap: 2,
  whiteSpace: 'nowrap',
})

const sampleChip = Style.make({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 28,
  flexShrink: 0,
  borderRadius: radius.sm,
  border: `1px solid ${color.line}`,
  fontWeight: 600,
  color: sampleText,
  backgroundColor: sampleBackground,
})

const pairCell = Style.make({ display: 'flex', alignItems: 'center', gap: space[3] })

const verdictBadge = Recipe.make({
  base: Style.make({
    display: 'inline-flex',
    alignItems: 'center',
    gap: space[1],
    paddingInline: space[2],
    whiteSpace: 'nowrap',
    borderRadius: radius.sm,
    fontFamily: font.mono,
    fontSize: text.xs,
    fontWeight: 600,
    lineHeight: 1.6,
  }),
  variants: {
    verdict: {
      Pass: { color: color.ink, backgroundColor: color.sunken },
      Fail: { color: color.onAccent, backgroundColor: color.accent },
      Unknown: { color: color.ink, backgroundColor: color.accentSoft },
    },
  },
})

const VERDICT_LABEL: Readonly<Record<Verdict, string>> = {
  Pass: '✓ Pass',
  Fail: '✕ Fail',
  Unknown: '? Unknown',
}

const orangeFigure = Style.merge(
  Design.card,
  Style.make({ display: 'grid', gap: space[5] }),
).pipe(
  Style.when(When.minWidth('40rem'), {
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
  }),
)

const orangeSample = Style.make({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 88,
  borderRadius: radius.md,
  fontSize: text.lg,
  fontWeight: 600,
  color: sampleText,
  backgroundColor: sampleBackground,
})

const scoreList = Style.make({
  display: 'grid',
  gridTemplateColumns: 'auto 1fr',
  columnGap: space[4],
  rowGap: space[1],
  margin: 0,
  fontSize: text.sm,
  fontVariantNumeric: 'tabular-nums',
})

const scoreTerm = Style.make({ color: color.muted })

const scoreValue = Style.make({ margin: 0 })

const workbench = Style.merge(
  Design.card,
  Style.make({ display: 'grid', gap: space[6], padding: space[5] }),
).pipe(
  Style.when(When.minWidth('60rem'), {
    gridTemplateColumns: 'minmax(0, 5fr) minmax(0, 6fr)',
  }),
)

const label = Style.make({ fontFamily: font.mono, fontSize: text.xs, color: color.muted })

const column = Style.make({ display: 'flex', flexDirection: 'column', gap: space[4] })

const { color: demo } = demoTokens

const preview = Style.make({
  display: 'flex',
  flexDirection: 'column',
  gap: space[3],
  padding: space[5],
  borderRadius: radius.lg,
  border: `1px solid ${color.line}`,
  backgroundColor: demo.surface,
  color: demo.text,
})

const previewTitle = Style.make({
  fontFamily: font.sans,
  fontSize: text.xl,
  fontWeight: 600,
  lineHeight: 1.2,
})

const previewMuted = Style.make({ color: demo.muted, fontSize: text.sm })

const previewLink = Style.make({
  color: demo.link,
  fontWeight: 500,
  textDecoration: 'underline',
  textUnderlineOffset: '0.18em',
})

const previewActions = Style.make({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: space[3],
})

const previewInput = Style.make({
  flexGrow: 1,
  minWidth: '10rem',
  paddingBlock: space[2],
  paddingInline: space[3],
  border: `1px solid ${demo.border}`,
  borderRadius: radius.md,
  backgroundColor: 'transparent',
  color: demo.text,
  fontFamily: 'inherit',
  fontSize: text.sm,
}).pipe(
  Style.merge(Design.focusRing),
  Style.when(When.placeholder, { color: demo.placeholder, opacity: 1 }),
)

const previewButton = Style.make({
  paddingBlock: space[2],
  paddingInline: space[4],
  borderRadius: radius.md,
  backgroundColor: demo.accent,
  color: demo.onAccent,
  fontWeight: 600,
  fontSize: text.sm,
})

const swatchButton = Style.merge(
  Design.segmentButton,
  Style.make({ display: 'inline-flex', alignItems: 'center', gap: space[2] }),
)

const swatchDot = Style.make({
  width: 14,
  height: 14,
  flexShrink: 0,
  borderRadius: '50%',
  border: `1px solid ${color.line}`,
  backgroundColor: sampleBackground,
})

const sliders = Style.make({ display: 'flex', flexDirection: 'column', gap: space[3] })

const slider = Style.make({
  display: 'grid',
  gridTemplateColumns: '5.5rem minmax(0, 1fr) 3.5rem',
  alignItems: 'center',
  gap: space[3],
  fontSize: text.sm,
})

const range = Style.make({ width: '100%', accentColor: color.accent }).pipe(
  Style.merge(Design.focusRing),
)

const sliderValue = Style.make({
  fontFamily: font.mono,
  fontSize: text.xs,
  textAlign: 'end',
  fontVariantNumeric: 'tabular-nums',
})

const cssValue = Style.make({
  fontFamily: font.mono,
  fontSize: text.xs,
  color: color.muted,
  overflowWrap: 'anywhere',
})

const resultRow = Style.make({
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  columnGap: space[3],
  rowGap: space[1],
  alignItems: 'center',
  paddingBlock: space[3],
  borderTop: `1px solid ${color.line}`,
})

const resultName = Style.make({ fontWeight: 600, fontSize: text.sm })

const resultScores = Style.make({
  gridColumn: '2',
  display: 'flex',
  flexWrap: 'wrap',
  columnGap: space[4],
  rowGap: space[1],
  fontSize: text.sm,
  fontVariantNumeric: 'tabular-nums',
})

const decodeBox = Recipe.make({
  base: Style.make({
    display: 'flex',
    flexDirection: 'column',
    gap: space[2],
    padding: space[4],
    borderRadius: radius.md,
    border: '1px solid',
  }),
  variants: {
    isAccepted: {
      true: { borderColor: color.line, backgroundColor: color.sunken },
      false: { borderColor: color.accent, backgroundColor: color.accentSoft },
    },
  },
})

const decodeText = Style.make({
  margin: 0,
  fontFamily: font.mono,
  fontSize: text.xs,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
})

// PIECES

const VerdictView = <M>(h: Html.H<M>, verdict: Verdict) =>
  h.span.pipe(css(verdictBadge({ verdict }))).children(VERDICT_LABEL[verdict])

const ScoreView = <M>(
  h: Html.H<M>,
  metric: Metric,
  measured: Option.Option<number>,
  verdict: Verdict,
) =>
  h.span
    .pipe(css(scoreCell))
    .children(
      Option.match(measured, { onNone: () => '–', onSome: metric.format }),
      VerdictView(h, verdict),
    )

const targetText = (metric: Metric, useCase: UseCase): string => {
  const target = metric.target(useCase)
  return target === undefined ? 'none' : metric.format(target)
}

const Sample = <M>(
  h: Html.H<M>,
  foreground: Option.Option<string>,
  background: Option.Option<string>,
) =>
  Option.match(Option.all([foreground, background]), {
    onNone: () => h.span.pipe(css(sampleChip)).children('?'),
    onSome: ([textValue, backgroundValue]) =>
      h.span
        .attr('aria-hidden', 'true')
        .pipe(css(sampleChip, ...sampleColors(textValue, backgroundValue)))
        .children('Aa'),
  })

// TARGETS

const capitalized = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1)

const USE_CASES: ReadonlyArray<readonly [UseCase, string]> = [
  ['BodyText', 'Paragraphs and columns of reading text. APCA prefers Lc 90.'],
  ['ContentText', 'Text people read that isn’t body text: labels, captions, buttons.'],
  ['LargeText', 'Headlines, and text at least 36px, or 24px bold.'],
  ['SpotText', 'Placeholders, disabled labels, copyright lines.'],
  ['NonText', 'Icons, input borders, and focus rings that carry meaning.'],
  ['Decoration', 'Dividers and other shapes that only need to be seen.'],
]

const TargetsTable = <M>(h: Html.H<M>) =>
  h.div.pipe(css(tableFrame)).children(
    h.table.pipe(css(table)).children(
      h.thead(
        h.tr(
          ['Use case', 'APCA', 'WCAG 2'].map(heading =>
            h.th.attr('scope', 'col').pipe(css(headerCell, wideCells)).children(heading),
          ),
        ),
      ),
      h.tbody(
        USE_CASES.map(([useCase, examples]) =>
          h.tr(
            h.th
              .attr('scope', 'row')
              .pipe(css(cell, wideCells))
              .children(
                h.span
                  .pipe(css(rowHeading))
                  .children(
                    capitalized(USE_CASE_LABEL[useCase]),
                    h.span.pipe(css(rowNote)).children(examples),
                  ),
              ),
            h.td.pipe(css(cell, wideCells, nowrap)).children(targetText(apca, useCase)),
            h.td.pipe(css(cell, wideCells, nowrap)).children(targetText(wcag2, useCase)),
          ),
        ),
      ),
    ),
  )

// ORANGE

// NOTE: the exact hex from the comparison. The demo's orange preset is the
// same color in OKLCH, rounded to what its sliders can reach.
const ORANGE_CSS = '#ff6600'

const ORANGE_LABELS: ReadonlyArray<readonly [name: string, css: string]> = [
  ['Black', 'oklch(0% 0 0)'],
  ['White', 'oklch(100% 0 0)'],
]

const OrangeView = <M>(h: Html.H<M>) =>
  h.figure.pipe(css(orangeFigure)).children(
    ORANGE_LABELS.map(([name, foreground]) =>
      h.div.pipe(css(column)).children(
        h.div
          .pipe(css(orangeSample, ...sampleColors(foreground, ORANGE_CSS)))
          .children(`${name} on orange`),
        h.dl.pipe(css(scoreList)).children(
          [apca, wcag2].flatMap(metric => {
            const scored = score(foreground, ORANGE_CSS, 'ContentText', metric)
            return [
              h.dt.pipe(css(scoreTerm)).children(metric.name),
              h.dd
                .pipe(css(scoreValue))
                .children(ScoreView(h, metric, scored.score, scored.verdict)),
            ]
          }),
        ),
      ),
    ),
  )

// SITE THEMES

const SiteTable = <M>(
  h: Html.H<M>,
  themeName: string,
  pairs: ReadonlyArray<Pair>,
  theme: Theme.Theme,
) => {
  const apcaResults = check(theme, pairs, apca)
  const wcagResults = check(theme, pairs, wcag2)
  return h.div.pipe(css(tableFrame)).children(
    h.table.pipe(css(table)).children(
      h.caption.pipe(css(tableCaption)).children(`${themeName} theme`),
      h.thead(
        h.tr(
          ['Pair', 'APCA', 'WCAG 2'].map(heading =>
            h.th.attr('scope', 'col').pipe(css(headerCell, wideCells)).children(heading),
          ),
        ),
      ),
      h.tbody(
        apcaResults.map((result, index) => {
          const wcag = wcagResults[index] ?? result
          return h.tr(
            h.th
              .attr('scope', 'row')
              .pipe(css(cell, wideCells))
              .children(
                h.span
                  .pipe(css(pairCell))
                  .children(
                    Sample(h, result.text, result.background),
                    h.span
                      .pipe(css(rowHeading))
                      .children(
                        result.pair.name,
                        h.span
                          .pipe(css(rowNote))
                          .children(capitalized(USE_CASE_LABEL[result.pair.useCase])),
                      ),
                  ),
              ),
            h.td
              .pipe(css(cell, wideCells))
              .children(ScoreView(h, apca, result.score, result.verdict)),
            h.td
              .pipe(css(cell, wideCells))
              .children(ScoreView(h, wcag2, wcag.score, wcag.verdict)),
          )
        }),
      ),
    ),
  )
}

const countFailures = (metric: Metric, theme: Theme.Theme): number =>
  failures(check(theme, SITE_PAIRS, metric)).length

const siteSummary = (): string =>
  SITE_THEMES.map(
    ([name, theme]) =>
      `In the ${name.toLowerCase()} theme, ${countFailures(apca, theme)} of ${SITE_PAIRS.length} pairs miss their APCA target and ${countFailures(wcag2, theme)} miss their WCAG 2 target.`,
  ).join(' ')

// MODEL

/** The contrast page's state: the palette in the demo, the color its sliders edit, and the
 *  preset the palette came from, if it is still unedited. */
export const ContrastModel = Schema.Struct({
  palette: Palette,
  swatch: Swatch,
  preset: Schema.Option(PalettePreset),
})
/** The contrast page's state. */
export type ContrastModel = typeof ContrastModel.Type

// MESSAGE

/** What a reader does on the contrast page. */
export const ContrastMessage = UiSchema.TaggedEnum({
  ClickedPalettePreset: { preset: PalettePreset },
  SelectedSwatch: { swatch: Swatch },
  UpdatedChannel: { channel: Channel, value: Schema.Number },
})
/** What a reader does on the contrast page. */
export type ContrastMessage = typeof ContrastMessage.Type

type H = Html.H<ContrastMessage>

// DEMO

const PALETTE_PRESETS: ReadonlyArray<readonly [PalettePreset, string]> = [
  ['Orange', 'Orange button'],
  ['Light', 'Light'],
  ['Dark', 'This site’s dark'],
]

const SWATCHES: ReadonlyArray<readonly [Swatch, string]> = [
  ['Surface', 'Surface'],
  ['Text', 'Text'],
  ['Muted', 'Muted'],
  ['Link', 'Link'],
  ['Accent', 'Accent'],
  ['OnAccent', 'On accent'],
  ['Placeholder', 'Placeholder'],
  ['Border', 'Border'],
]

const CHANNELS: ReadonlyArray<readonly [Channel, string]> = [
  ['Lightness', 'Lightness'],
  ['Chroma', 'Chroma'],
  ['Hue', 'Hue'],
]

const formatChannel = (channel: Channel, value: number): string =>
  channel === 'Lightness'
    ? `${value.toFixed(1)}%`
    : channel === 'Chroma'
      ? value.toFixed(3)
      : `${Math.round(value)}°`

const PreviewView = <M>(h: Html.H<M>, palette: Palette) =>
  h.div
    .attr('role', 'group')
    .attr('aria-label', 'Preview of the palette')
    .pipe(css(preview, ...Theme.bindings(paletteTheme(palette))))
    .children(
      h.span.pipe(css(previewTitle)).children('Weekly report'),
      h.span(
        'Signups rose 12% after the new onboarding shipped. Most of the gain came from people who started on a phone.',
      ),
      h.span.pipe(css(previewMuted)).children('Updated two hours ago'),
      h.span.pipe(css(previewLink)).children('See every report'),
      h.div
        .pipe(css(previewActions))
        .children(
          h.input
            .attr('type', 'search')
            .attr('placeholder', 'Search reports')
            .attr('aria-label', 'Search reports')
            .pipe(css(previewInput)),
          h.span.pipe(css(previewButton)).children('Share'),
        ),
    )

const EditorView = (h: H, model: ContrastModel) => {
  const { palette, swatch, preset } = model
  const selected = palette[SWATCH_KEY[swatch]]
  const selectedCss = oklchCss(selected)
  return h.div.pipe(css(column)).children(
    h.div
      .attr('role', 'group')
      .attr('aria-label', 'Starting palette')
      .pipe(css(Design.row(space[2])))
      .children(
        PALETTE_PRESETS.map(([option, title]) =>
          h.button
            .attr('type', 'button')
            .attr('aria-pressed', Option.contains(preset, option) ? 'true' : 'false')
            .on('click', ContrastMessage.ClickedPalettePreset({ preset: option }))
            .pipe(
              css(Design.button({ size: 'Small', tone: 'Quiet' }), Design.segmentButton),
            )
            .children(title),
        ),
      ),
    PreviewView(h, palette),
    h.div
      .attr('role', 'group')
      .attr('aria-label', 'Color to edit')
      .pipe(css(Design.row(space[1])))
      .children(
        SWATCHES.map(([option, title]) =>
          h.button
            .attr('type', 'button')
            .attr('aria-pressed', option === swatch ? 'true' : 'false')
            .on('click', ContrastMessage.SelectedSwatch({ swatch: option }))
            .pipe(css(swatchButton))
            .children(
              h.span
                .attr('aria-hidden', 'true')
                .pipe(
                  css(
                    swatchDot,
                    Var.bind(sampleBackground, oklchCss(palette[SWATCH_KEY[option]])),
                  ),
                ),
              title,
            ),
        ),
      ),
    h.div.pipe(css(sliders)).children(
      CHANNELS.map(([channel, title]) => {
        const { min, max, step } = CHANNEL_RANGE[channel]
        const value = selected[CHANNEL_KEY[channel]]
        return h.label.pipe(css(slider)).children(
          h.span(title),
          h.input
            .attr('type', 'range')
            .attr('min', String(min))
            .attr('max', String(max))
            .attr('step', String(step))
            .value(String(value))
            .on('input', ({ value: raw }) =>
              ContrastMessage.UpdatedChannel({ channel, value: Number(raw) }),
            )
            .pipe(css(range)),
          h.span.pipe(css(sliderValue)).children(formatChannel(channel, value)),
        )
      }),
    ),
    h.span
      .pipe(css(cssValue))
      .children(
        selectedCss,
        !isInSrgb(selectedCss) &&
          ' is outside sRGB. Both metrics score the color the CSS gamut-mapping algorithm maps it to.',
      ),
  )
}

const DecodeView = <M>(h: Html.H<M>, palette: Palette) => {
  const exit = Effect.runSyncExit(decodeDemoTheme(paletteValues(palette)))
  const isAccepted = Exit.isSuccess(exit)
  return h.div.pipe(css(decodeBox({ isAccepted }))).children(
    h.span
      .pipe(css(label))
      .children(
        isAccepted
          ? 'Theme.decode accepts these values'
          : 'Theme.decode rejects these values',
      ),
    h.pre.pipe(css(decodeText)).children(
      Exit.match(exit, {
        onSuccess: () => JSON.stringify(paletteValues(palette).color, null, 2),
        onFailure: cause => {
          const error = Cause.squash(cause)
          return error instanceof Error ? error.message : String(error)
        },
      }),
    ),
  )
}

const ResultsView = <M>(h: Html.H<M>, palette: Palette) => {
  const theme = paletteTheme(palette)
  const apcaResults = check(theme, DEMO_PAIRS, apca)
  const wcagResults = check(theme, DEMO_PAIRS, wcag2)
  return h.div
    .attr('aria-live', 'polite')
    .pipe(css(column))
    .children(
      h.span.pipe(css(label)).children('Every pair, scored as you edit'),
      h.div(
        apcaResults.map((result, index) => {
          const wcag = wcagResults[index] ?? result
          return h.div
            .attr('data-pair', result.pair.name)
            .pipe(css(resultRow))
            .children(
              Sample(h, result.text, result.background),
              h.span(
                h.span.pipe(css(resultName)).children(result.pair.name),
                h.span
                  .pipe(css(Design.muted, Design.small))
                  .children(
                    ` · ${USE_CASE_LABEL[result.pair.useCase]}, ${targetText(apca, result.pair.useCase)} or ${targetText(wcag2, result.pair.useCase)}`,
                  ),
              ),
              h.span
                .pipe(css(resultScores))
                .children(
                  h.span
                    .attr('data-metric', 'APCA')
                    .children('APCA ', ScoreView(h, apca, result.score, result.verdict)),
                  h.span
                    .attr('data-metric', 'WCAG 2')
                    .children('WCAG 2 ', ScoreView(h, wcag2, wcag.score, wcag.verdict)),
                ),
            )
        }),
      ),
      DecodeView(h, palette),
    )
}

const Workbench = (h: H, model: ContrastModel) =>
  h.div
    .attr('data-demo', 'contrast')
    .pipe(css(workbench))
    .children(EditorView(h, model), ResultsView(h, model.palette))

// LINKS

const MYNDEX_URL = 'https://github.com/Myndex/SAPC-APCA'
const ARTICLE_URL = 'https://ruitina.com/apca-accessible-colour-contrast/'
const COLORJS_URL = 'https://colorjs.io'
const WCAG3_URL = 'https://www.w3.org/TR/wcag-3.0/'

// VIEW

/** The contrast page: APCA and WCAG 2 targets, the site's own pairs checked in both themes,
 *  and a palette editor that scores and decodes as a reader edits. */
export const ContrastPage = Html.component({
  name: 'ContrastPage',
  model: ContrastModel,
  message: ContrastMessage,
}).make({
  init: () => ({
    palette: PRESETS[INITIAL_PRESET],
    swatch: INITIAL_SWATCH,
    preset: Option.some(INITIAL_PRESET),
  }),
  update: {
    ClickedPalettePreset: ($, { preset }) =>
      $.evolve({ palette: PRESETS[preset], preset: Option.some(preset) }),
    SelectedSwatch: ($, { swatch }) => $.evolve({ swatch }),
    UpdatedChannel: ($, { channel, value }) => {
      const key = SWATCH_KEY[$.model.swatch]
      return $.evolve({
        palette: palette => ({
          ...palette,
          [key]: { ...palette[key], [CHANNEL_KEY[channel]]: value },
        }),
        preset: Option.none(),
      })
    },
  },
  view: (h, model) =>
    h.article
      .pipe(css(articleStyle))
      .children(
        PageIntro(
          h,
          'Contrast',
          'Check contrast before anyone reads it',
          'Contrast belongs to a theme, not to a page. Say which tokens are drawn on which, give each pair a target, and check every pair in every theme: in a test, and whenever a theme arrives from outside the program.',
        ),
        Section(h, 'apca', 'Two ways to measure', [
          Paragraph(
            h,
            'The WCAG 2 contrast ratio compares the luminance of two colors. It gives the same answer whichever color is the text, and it ignores how large and heavy the text is. It also overstates the contrast of dark colors, so dark themes pass that readers find dim.',
          ),
          Paragraph(
            h,
            `APCA, the Accessible Perceptual Contrast Algorithm by Andrew Somers of [Myndex](${MYNDEX_URL}), models how bright text reads against its background. It reports a lightness contrast, Lc: positive for dark text on a light background, negative for light on dark. Its targets depend on what the text is for. Juan Ruitiña’s [introduction](${ARTICLE_URL}) is a good place to start.`,
          ),
          Paragraph(
            h,
            `This page uses APCA 0.0.98G, computed with [Color.js](${COLORJS_URL}). APCA is still evolving and its levels are guidance, not a standard. It isn’t part of WCAG: the [current WCAG 3 draft](${WCAG3_URL}) leaves the contrast method to be determined. So every check here can use either metric, and the site’s default is one line.`,
          ),
        ]),
        h.div.pipe(css(wide)).children(TargetsTable(h)),
        Section(h, 'orange', 'The orange button', [
          Paragraph(
            h,
            'The two metrics disagree most on saturated mid-tones. On #ff6600, WCAG 2 prefers black text by a wide margin, and white fails even the 3:1 large-text minimum. APCA scores white higher, which matches what readers report.',
          ),
        ]),
        h.div.pipe(css(wide)).children(OrangeView(h)),
        Section(h, 'pairs', 'Declare the pairs', [
          Paragraph(
            h,
            'A pair names a text token, the background token it’s drawn on, and a use case. `check` looks each token up with `Theme.resolve`, which follows aliases across nested scopes the way CSS does, maps the colors into sRGB, and scores them. Colors in `oklch(...)` or any other CSS color syntax work.',
          ),
          CodeBlock(h, pairsSource, 'contrast.ts'),
          Paragraph(
            h,
            'The checker only needs tokens and themes, so it works with whatever token layers a design system has. The [theming page](/theming)’s design system lists its pairs in `contrastPairs`, and a test checks them in both brands and all three modes, with a brand’s palette and a mode’s aliases as two scopes. The checker sits beside Pleat rather than inside it: the metric is a value you pass, and the default lives in the site’s code.',
          ),
        ]),
        Section(h, 'site', 'This site’s themes', [
          Paragraph(
            h,
            'Here is every pair this site declares, checked in both themes when the page is built. A unit test runs the same check, so a palette change that breaks a pair fails in CI. When a failure is accepted for now, the test lists it, and fixing it means taking it off the list.',
          ),
          Paragraph(h, siteSummary()),
        ]),
        h.div
          .pipe(css(wide))
          .children(
            SITE_THEMES.map(([name, theme]) => SiteTable(h, name, SITE_PAIRS, theme)),
          ),
        Section(h, 'try', 'Try it', [
          Paragraph(
            h,
            'Pick a color and move its sliders. Each pair is scored by both metrics as you edit, and the palette is decoded as a theme at the same time. The orange palette starts with black on the button, as WCAG 2 would choose. Set on accent’s lightness to 100% and compare.',
          ),
        ]),
        h.div(Workbench(h, model)),
        Section(h, 'decode', 'Reject a theme that fails', [
          Paragraph(
            h,
            '`Theme.decode` already rejects a theme from outside the program, such as a language model’s structured output, when a value isn’t a valid color or length. Its `checks` option takes rules about the whole theme, and contrast is one of them: `meetsContrast(pairs)` scores the built theme, so a palette with unreadable text fails the same way, with the failure at the token that caused it.',
          ),
          CodeBlock(h, decodeSource, 'decode.ts'),
        ]),
        Section(h, 'test', 'Keep it checked', [
          Paragraph(
            h,
            'A unit test runs the same check on your real themes, so a palette change that breaks a pair fails in CI rather than in front of a reader.',
          ),
          CodeBlock(h, testSource, 'contrast.test.ts'),
        ]),
        Section(h, 'limits', 'What it doesn’t check', [
          Bullets(h, [
            'Translucent colors and values the browser resolves later, like `color-mix()` and relative colors, score as Unknown, which fails. Their contrast depends on what is behind them.',
            'Colors outside sRGB are mapped into it with the CSS gamut-mapping algorithm first. On a wide-gamut display the browser may show more saturated colors than were scored.',
            'Use cases stand in for APCA’s font size and weight tables. Body text set small or thin needs more than the use case asks for.',
            'A passing score isn’t proof of readability. Contrast is one input, next to type size, spacing, and testing with readers.',
          ]),
        ]),
      ),
})
