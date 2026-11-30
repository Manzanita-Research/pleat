import { Option, Schema } from 'effect'

import type { Html } from '@effect/ui/html'
import { Paint, Style, Theme, type Token, When } from '@pleat/core'
import { css } from '@pleat/ui'

import { lit, night, paper, role } from '../demo/theming/shape.ts'
import * as Design from '../design.ts'

const { color, font, radius, space, text } = Design.tokens

// MODEL

/** One of the four colors a light provides. */
export const LightColor = Schema.Literals(['Ground', 'Ink', 'Dye', 'Glow'])
/** One of the four colors a light provides. */
export type LightColor = typeof LightColor.Type

/** An example light the workbench can start from. */
export const LightPreset = Schema.Literals(['Paper', 'Night'])
/** An example light the workbench can start from. */
export type LightPreset = typeof LightPreset.Type

/** A light: four colors and a tone that every kind ink shares. */
export const Light = Schema.Struct({
  ground: Schema.String,
  ink: Schema.String,
  dye: Schema.String,
  glow: Schema.String,
  tone: Schema.Struct({ lightness: Schema.Number, chroma: Schema.Number }),
})
/** A light: four colors and a tone that every kind ink shares. */
export type Light = typeof Light.Type

/** A theme store the workbench follows: its URL and the theme's name in it. */
export const StoreSource = Schema.Struct({ url: Schema.String, theme: Schema.String })
/** A theme store the workbench follows. */
export type StoreSource = typeof StoreSource.Type

/** The light an example stands for. */
export const lightPreset = (preset: LightPreset): Light =>
  preset === 'Paper' ? paper : night

/** The field of a light each color edits. */
export const LIGHT_FIELDS: Readonly<
  Record<LightColor, 'ground' | 'ink' | 'dye' | 'glow'>
> = {
  Ground: 'ground',
  Ink: 'ink',
  Dye: 'dye',
  Glow: 'glow',
}

// STYLES

const workbench = Style.merge(
  Design.card,
  Style.make({ display: 'grid', gap: space[5], padding: space[5] }),
).pipe(
  Style.when(When.minWidth('60rem'), {
    gridTemplateColumns: 'minmax(14rem, 2fr) minmax(0, 5fr)',
  }),
)

const controls = Style.make({ display: 'grid', alignContent: 'start', gap: space[4] })

const caption = Style.make({
  fontFamily: font.mono,
  fontSize: text.xs,
  color: color.muted,
})

const field = Style.make({
  display: 'grid',
  gridTemplateColumns: '2.25rem minmax(0, 1fr) auto',
  alignItems: 'center',
  gap: space[3],
  fontSize: text.sm,
})

const colorInput = Style.make({
  width: '2.25rem',
  height: '2.25rem',
  padding: 0,
  border: `1px solid ${color.line}`,
  borderRadius: radius.sm,
  backgroundColor: 'transparent',
  cursor: 'pointer',
}).pipe(Style.merge(Design.focusRing))

const rangeField = Style.make({ display: 'grid', gap: space[1], fontSize: text.sm })

const rangeLabel = Style.make({ display: 'flex', justifyContent: 'space-between' })

const reading = Style.make({
  fontFamily: font.mono,
  fontSize: text.xs,
  color: color.muted,
})

const specimen = Style.make({
  display: 'grid',
  alignContent: 'start',
  gap: space[5],
  padding: space[5],
  borderRadius: radius.md,
  backgroundColor: role.ground,
  color: role.ink,
  fontFamily: font.sans,
  fontSize: text.md,
})

const swatchGrid = Style.make({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(8.5rem, 1fr))',
  gap: space[3],
})

const swatch = Style.make({ display: 'grid', gap: space[1] })

const chip = Style.make({
  height: '2.5rem',
  borderRadius: radius.sm,
  boxShadow: `inset 0 0 0 1px ${role.rule}`,
})

const swatchName = Style.make({ fontSize: text.sm, lineHeight: 1.2 })

const swatchValue = Style.make({
  fontFamily: font.mono,
  fontSize: text.xs,
  color: role.muted,
})

const panel = Style.make({
  display: 'grid',
  gap: space[3],
  padding: space[4],
  borderRadius: radius.sm,
  backgroundColor: role.panel,
  borderTop: `1px solid ${role.rule}`,
})

const logLine = Style.make({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  gap: space[2],
})

const noun = Style.make({ fontFamily: font.mono, fontSize: text.xs })

const mutedText = Style.make({ color: role.muted })

const dyeButton = Style.make({
  justifySelf: 'start',
  paddingBlock: space[2],
  paddingInline: space[4],
  border: 'none',
  borderRadius: radius.sm,
  backgroundColor: role.dye,
  color: role.onDye,
  fontFamily: font.sans,
  fontSize: text.md,
  cursor: 'pointer',
}).pipe(
  Style.when(When.focusVisible, { outline: `2px solid ${role.glow}`, outlineOffset: 2 }),
)

// ROLES

type Role = Readonly<{
  name: string
  token: Token.Token
  on: Token.Token
  chip: Style.Style
}>

const roleOf = (
  name: string,
  token: Token.Token,
  on: Token.Token = role.ground,
): Role => ({
  name,
  token,
  on,
  chip: Style.merge(chip, Style.make({ backgroundColor: token })),
})

const ROLES: ReadonlyArray<Role> = [
  roleOf('ground', role.ground, role.ink),
  roleOf('ink', role.ink),
  roleOf('panel', role.panel, role.ink),
  roleOf('rule', role.rule, role.ink),
  roleOf('muted', role.muted),
  roleOf('dye', role.dye),
  roleOf('onDye', role.onDye, role.dye),
  roleOf('glow', role.glow),
  roleOf('kind.command', role.kind.command),
  roleOf('kind.event', role.kind.event),
  roleOf('kind.rejection', role.kind.rejection),
  roleOf('kind.view', role.kind.view),
]

const KINDS = [
  ['PlaceOrder', Style.make({ color: role.kind.command })],
  ['OrderPlaced', Style.make({ color: role.kind.event })],
  ['OutOfStock', Style.make({ color: role.kind.rejection })],
  ['OpenOrders', Style.make({ color: role.kind.view })],
] as const

const resolved = (theme: Theme.Theme, token: Token.Token): string =>
  Option.getOrElse(Theme.resolve(theme, token), () => '')

// CONTROLS

/** The messages the workbench sends, built by the page that holds the light. */
export type ShapeMessages<M> = Readonly<{
  clickedPreset: (preset: LightPreset) => M
  updatedColor: (color: LightColor, value: string) => M
  updatedLightness: (lightness: number) => M
  updatedChroma: (chroma: number) => M
}>

const COLORS: ReadonlyArray<LightColor> = ['Ground', 'Ink', 'Dye', 'Glow']

const PRESETS: ReadonlyArray<LightPreset> = ['Paper', 'Night']

const PresetsView = <M>(
  h: Html.H<M>,
  current: Option.Option<LightPreset>,
  messages: ShapeMessages<M>,
) =>
  h.div
    .attrs({ role: 'group', 'aria-label': 'Example lights' })
    .pipe(css(Design.segment))
    .children(
      PRESETS.map(preset =>
        h.button
          .attrs({
            type: 'button',
            'aria-pressed': Option.contains(current, preset) ? 'true' : 'false',
          })
          .on('click', messages.clickedPreset(preset))
          .pipe(css(Design.segmentButton))
          .children(preset),
      ),
    )

const ColorField = <M>(
  h: Html.H<M>,
  label: LightColor,
  current: string,
  messages: ShapeMessages<M>,
) =>
  h.label.pipe(css(field)).children(
    h.input
      .attr('type', 'color')
      .value(current)
      .on('input', ({ value }) => messages.updatedColor(label, value))
      .pipe(css(colorInput)),
    h.span(label),
    h.span.pipe(css(reading)).children(current),
  )

const RangeField = <M>(
  h: Html.H<M>,
  label: string,
  current: number,
  bounds: Readonly<{ min: number; max: number; step: number }>,
  toMessage: (value: number) => M,
) =>
  h.label.pipe(css(rangeField)).children(
    h.span
      .pipe(css(rangeLabel))
      .children(label, h.span.pipe(css(reading)).children(current.toFixed(2))),
    h.input
      .attrs({
        type: 'range',
        min: String(bounds.min),
        max: String(bounds.max),
        step: String(bounds.step),
      })
      .value(String(current))
      .on('input', ({ value }) => toMessage(Number(value))),
  )

// VIEW

/** Four colors and a tone in, every role of the shape out, bound to one element. When the
 *  light comes from a theme `store`, the caption names it. */
export const ShapeWorkbench = <M>(
  h: Html.H<M>,
  light: Light,
  preset: Option.Option<LightPreset>,
  messages: ShapeMessages<M>,
  store: Option.Option<StoreSource>,
) => {
  const theme = lit(light)
  return h.div
    .attr('data-demo', 'shapes')
    .pipe(css(workbench))
    .children(
      h.div.pipe(css(controls)).children(
        h.span.pipe(css(caption)).children(
          Option.match(store, {
            onNone: () => 'A light: four colors and a tone',
            onSome: ({ theme, url }) => `A light, following ${theme} at ${url}`,
          }),
        ),
        PresetsView(h, preset, messages),
        COLORS.map(label => ColorField(h, label, light[LIGHT_FIELDS[label]], messages)),
        RangeField(
          h,
          'Tone lightness',
          light.tone.lightness,
          { min: 0.3, max: 0.9, step: 0.01 },
          messages.updatedLightness,
        ),
        RangeField(
          h,
          'Tone chroma',
          light.tone.chroma,
          { min: 0, max: 0.2, step: 0.005 },
          messages.updatedChroma,
        ),
      ),
      h.div
        .attr('data-testid', 'shape-specimen')
        .pipe(css(specimen, ...Theme.bindings(theme)))
        .children(
          h.div.pipe(css(swatchGrid)).children(
            ROLES.map(entry => {
              const shown = resolved(theme, entry.token)
              const contrast = Paint.contrast(shown, resolved(theme, entry.on))
              return h.div
                .pipe(css(swatch))
                .children(
                  h.span.pipe(css(entry.chip)),
                  h.span.pipe(css(swatchName)).children(entry.name),
                  h.span
                    .pipe(css(swatchValue))
                    .children(`${shown} · Lc ${Math.round(contrast)}`),
                )
            }),
          ),
          h.div
            .pipe(css(panel))
            .children(
              h.p
                .pipe(css(logLine))
                .children(
                  h.span.pipe(css(noun, KINDS[0][1])).children(KINDS[0][0]),
                  h.span.pipe(css(mutedText)).children('was refused:'),
                  h.span.pipe(css(noun, KINDS[2][1])).children(KINDS[2][0]),
                ),
              h.p
                .pipe(css(logLine))
                .children(
                  h.span.pipe(css(noun, KINDS[1][1])).children(KINDS[1][0]),
                  h.span.pipe(css(mutedText)).children('updates'),
                  h.span.pipe(css(noun, KINDS[3][1])).children(KINDS[3][0]),
                ),
              h.button.attr('type', 'button').pipe(css(dyeButton)).children('Retry'),
            ),
        ),
    )
}
