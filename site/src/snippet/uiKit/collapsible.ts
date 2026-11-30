import { Schema } from 'effect'

import { UiSchema } from '@effect/ui'
import { Collapsible } from '@effect/ui-kit'
import { Html } from '@effect/ui/html'
import { Style, When } from '@pleat/core'
import { css } from '@pleat/ui'

import { focusRing, tokens } from '../../design.ts'
import { chevron, trigger } from './kit.ts'

const { color, radius, space, text } = tokens

// PARTS

const list = Style.make({
  width: '100%',
  maxWidth: '34rem',
  border: `1px solid ${color.line}`,
  borderRadius: radius.lg,
  backgroundColor: color.surface,
  overflow: 'hidden',
})

const item = Style.empty.pipe(
  Style.when(When.not(When.firstChild), {
    borderTop: `1px solid ${color.line}`,
  }),
)

// The trigger gets data-panel-open, which When.open selects, so the
// shared chevron turns inside it unchanged.
const questionButton = Style.make({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[3],
  width: '100%',
  paddingBlock: space[3],
  paddingInline: space[4],
  border: 'none',
  backgroundColor: 'transparent',
  color: color.ink,
  fontFamily: 'inherit',
  fontSize: text.sm,
  fontWeight: 600,
  textAlign: 'start',
  cursor: 'pointer',
}).pipe(
  Style.merge(Style.mark(trigger)),
  Style.merge(focusRing),
  Style.when(When.hover, { backgroundColor: color.sunken }),
  Style.when(When.open, { color: color.accent }),
)

// The kit measures the content into --collapsible-panel-height while the
// panel opens and closes. The panel animates from and to a height of 0.
const panel = Style.make({
  height: 'var(--collapsible-panel-height)',
  overflow: 'hidden',
}).pipe(
  Style.when(When.motionSafe, { transition: 'height 200ms ease' }),
  Style.when(When.starting, { height: 0 }),
  Style.when(When.ending, { height: 0 }),
)

const answer = Style.make({
  paddingInline: space[4],
  paddingBottom: space[4],
  fontSize: text.sm,
  color: color.muted,
})

// VIEW

/** A question on the list. */
export const Question = Schema.Literals([
  'Attributes',
  'Transitions',
  'Inline',
])
/** A question on the list. */
export type Question = typeof Question.Type

const QUESTIONS: ReadonlyArray<
  readonly [Question, string, string]
> = [
  [
    'Attributes',
    'Which attributes does the kit set?',
    'data-open, data-highlighted, data-checked, data-disabled, data-popup-open, and more. Each has a When condition that selects it.',
  ],
  [
    'Transitions',
    'How do transitions work?',
    'A part gets data-starting-style for its first frame and data-ending-style while it leaves. Style the open look as the base, and where it comes from and goes to under When.starting and When.ending.',
  ],
  [
    'Inline',
    'Is there anything Pleat can’t style?',
    'Inline styles win over classes. The kit places popups inline, so leave position to it, and read the sizes it measures from its CSS variables.',
  ],
]

/** What the questions can say. */
export const QuestionsMessage = UiSchema.TaggedEnum({
  Toggled: { question: Question, isOpen: Schema.Boolean },
})

/** Questions that open one at a time or together. The Model owns which. */
export const Questions = Html.component({
  name: 'Questions',
  model: Schema.Struct({ openQuestions: Schema.Array(Question) }),
  message: QuestionsMessage,
}).make({
  init: () => ({ openQuestions: ['Attributes'] }),
  update: {
    Toggled: ($, { question, isOpen }) =>
      $.evolve({
        openQuestions: [
          ...$.model.openQuestions.filter(
            open => open !== question,
          ),
          ...(isOpen ? [question] : []),
        ],
      }),
  },
  view: (h, model) =>
    h.div.pipe(css(list)).children(
      QUESTIONS.map(([question, title, text]) =>
        Collapsible(h, {
          key: question,
          props: {
            open: model.openQuestions.includes(question),
            // A closed answer stays in the page, so find-in-page reaches it.
            hiddenUntilFound: true,
          },
          onEmit: {
            Toggled: ({ open }) =>
              QuestionsMessage.Toggled({ question, isOpen: open }),
            Settled: () => undefined,
          },
          view: collapsible =>
            collapsible
              .root(h.div.pipe(css(item)))
              .children(
                collapsible
                  .trigger(h.button.pipe(css(questionButton)))
                  .children(title, h.span.pipe(css(chevron))),
                collapsible
                  .panel(h.div.pipe(css(panel)))
                  ?.children(h.p.pipe(css(answer)).children(text)),
              ),
        }),
      ),
    ),
})
