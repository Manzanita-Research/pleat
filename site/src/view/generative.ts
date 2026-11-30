import { Cause, Exit, Option, Schema } from 'effect'

import { UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Style, When } from '@pleat/core'
import { css } from '@pleat/ui'

import { CodeBlock } from '../code.ts'
import { CardSpec, surface } from '../demo/card.ts'
import cardSource from '../demo/card.ts?raw'
import * as Design from '../design.ts'
import { Preset, presetSource } from '../presets.ts'
import generativeSource from '../snippet/generative.ts?raw'
import { PageIntro, articleStyle } from './guide.ts'
import { Bullets, OnThisPage, Paragraph, Section } from './prose.ts'

const { color, font, radius, space, text } = Design.tokens

// STYLES

const workbench = Style.merge(
  Design.card,
  Style.make({
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space[5],
    padding: space[5],
  }),
).pipe(
  Style.when(When.minWidth('60rem'), {
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
  }),
)

const editor = Style.make({
  width: '100%',
  minHeight: 300,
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

const label = Style.make({ fontFamily: font.mono, fontSize: text.xs, color: color.muted })

const result = Style.make({ display: 'flex', flexDirection: 'column', gap: space[3] })

const cardTitle = Style.make({
  fontFamily: font.sans,
  fontSize: text.xl,
  lineHeight: 1.2,
})

const cardBody = Style.make({ opacity: 0.85, textWrap: 'pretty' })

const problem = Style.make({
  display: 'flex',
  flexDirection: 'column',
  gap: space[2],
  padding: space[4],
  borderRadius: radius.md,
  border: `1px solid ${color.accent}`,
  backgroundColor: color.accentSoft,
})

const problemText = Style.make({
  margin: 0,
  fontFamily: font.mono,
  fontSize: text.xs,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
})

// DECODING

type Decoded =
  | Readonly<{ _tag: 'Card'; card: CardSpec }>
  | Readonly<{ _tag: 'Problem'; message: string }>

const decodeCard = Schema.decodeUnknownExit(CardSpec)

const problemMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)

const decodeSource = (source: string): Decoded => {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch (error) {
    return {
      _tag: 'Problem',
      message: `Not JSON: ${error instanceof Error ? error.message : String(error)}`,
    }
  }
  const exit = decodeCard(parsed)
  return Exit.isSuccess(exit)
    ? { _tag: 'Card', card: exit.value }
    : { _tag: 'Problem', message: problemMessage(Cause.squash(exit.cause)) }
}

// MODEL

/** The generative page's state: the example picked, if any, and the text in the editor. */
export const GenerativeModel = Schema.Struct({
  preset: Schema.Option(Preset),
  specSource: Schema.String,
})
/** The generative page's state. */
export type GenerativeModel = typeof GenerativeModel.Type

// MESSAGE

/** What happens on the generative page: the reader edits the answer, or picks an example. */
export const GenerativeMessage = UiSchema.TaggedEnum({
  UpdatedSpec: { source: Schema.String },
  ClickedPreset: { preset: Preset },
})
/** What happens on the generative page. */
export type GenerativeMessage = typeof GenerativeMessage.Type

// VIEW

const PRESETS: ReadonlyArray<readonly [Preset, string]> = [
  ['Valid', 'A good answer'],
  ['UnknownTone', 'An option that does not exist'],
  ['Injection', 'A CSS injection attempt'],
  ['Overlong', 'Too long, wrong tone'],
]

const Card = <M>(h: Html.H<M>, card: CardSpec) =>
  h.article.pipe(css(surface(card.surface))).children(
    h.h3.pipe(css(cardTitle)).children(card.title),
    h.p.pipe(css(cardBody)).children(card.body),
    card.action !== undefined &&
      h.div(
        h.button
          .attr('type', 'button')
          .pipe(
            css(
              Design.button({
                tone: card.action.tone ?? 'Neutral',
                size: 'Small',
              }),
            ),
          )
          .children(card.action.label),
      ),
  )

const Result = <M>(h: Html.H<M>, source: string) => {
  const decoded = decodeSource(source)
  return decoded._tag === 'Card'
    ? h.div
        .pipe(css(result))
        .children(
          h.span.pipe(css(label)).children('Decoded and rendered'),
          Card(h, decoded.card),
        )
    : h.div.pipe(css(result)).children(
        h.span.pipe(css(label)).children('Rejected before it reached the view'),
        h.div
          .attr('role', 'status')
          .pipe(css(problem))
          .children(h.pre.pipe(css(problemText)).children(decoded.message)),
      )
}

const Workbench = (h: Html.H<GenerativeMessage>, model: GenerativeModel) =>
  h.div.pipe(css(Design.stack(space[4]))).children(
    h.div
      .attr('role', 'group')
      .attr('aria-label', 'Example model output')
      .pipe(css(Design.row(space[2])))
      .children(
        PRESETS.map(([preset, title]) =>
          h.button
            .attr('type', 'button')
            .attr(
              'aria-pressed',
              Option.contains(model.preset, preset) ? 'true' : 'false',
            )
            .on('click', GenerativeMessage.ClickedPreset({ preset }))
            .pipe(
              css(Design.button({ size: 'Small', tone: 'Quiet' }), Design.segmentButton),
            )
            .children(title),
        ),
      ),
    h.div.pipe(css(workbench)).children(
      h.label.pipe(css(result)).children(
        h.span.pipe(css(label)).children('Model output (editable)'),
        h.textarea
          .value(model.specSource)
          .attr('spellcheck', 'false')
          .on('input', ({ value }) => GenerativeMessage.UpdatedSpec({ source: value }))
          .pipe(css(editor)),
      ),
      Result(h, model.specSource),
    ),
  )

const CONTENTS: ReadonlyArray<readonly [id: string, title: string]> = [
  ['closed-world', 'Closed-world styling'],
  ['schema', 'Describe the menu'],
  ['ask', 'Ask a model'],
  ['try', 'Try it'],
]

/** Generative interfaces: a model fills in recipe props, and the page decodes its answer. */
export const GenerativePage = Html.component({
  name: 'GenerativePage',
  model: GenerativeModel,
  message: GenerativeMessage,
}).make({
  init: () => ({ preset: Option.some('Valid'), specSource: presetSource('Valid') }),
  update: {
    UpdatedSpec: ($, { source }) =>
      $.evolve({ specSource: source, preset: Option.none() }),
    ClickedPreset: ($, { preset }) =>
      $.evolve({ specSource: presetSource(preset), preset: Option.some(preset) }),
  },
  view: (h, model) =>
    h.article
      .pipe(css(articleStyle))
      .children(
        OnThisPage(h, CONTENTS),
        PageIntro(
          h,
          'Generative interfaces',
          'Let a model choose, never write, your styles',
          'When a language model builds part of your interface, give it a typed menu. Pleat recipes describe their props with Schema, so the model picks among styles that are already compiled, and its answer is decoded before it reaches a view.',
        ),
        Section(h, 'closed-world', 'Closed-world styling', [
          Paragraph(
            h,
            'A model that writes CSS or utility classes can produce anything: rules your stylesheet never shipped, values that break the layout, or text that escapes a declaration. A model that fills in recipe props can only produce combinations that were compiled when the page loaded.',
          ),
          Bullets(h, [
            'Every option a model can name already has rules, so generated UI needs no build step and no runtime CSS from model output.',
            'Props are Effect Schemas, and `Recipe.jsonSchema` gives the JSON Schema for structured output and tool calls.',
            'Descriptions on recipes and dimensions travel into the JSON Schema, so the model reads your design guidance next to the options.',
            'Theme values are checked by their token kinds, so a generated theme can only contain colors, lengths, and durations.',
          ]),
        ]),
        Section(h, 'schema', 'Describe the menu', [
          Paragraph(
            h,
            'Compose recipe schemas into the shape you want back. Here a card has content plus props for two recipes: its surface, and a button for its action.',
          ),
          CodeBlock(h, cardSource, 'card.ts'),
        ]),
        Section(h, 'ask', 'Ask a model', [
          Paragraph(
            h,
            '`effect/ai` turns the schema into structured output for any provider and decodes the answer. The same schema decodes output from anywhere else, such as a stream or a cache.',
          ),
          CodeBlock(h, generativeSource, 'generate.ts'),
        ]),
        Section(h, 'try', 'Try it', [
          Paragraph(
            h,
            'The text below stands in for a model’s answer. Edit it, or pick an example. The view decodes it with `CardSpec` on every change and renders the card with the `surface` and `button` recipes.',
          ),
        ]),
        h.div(Workbench(h, model)),
      ),
})
