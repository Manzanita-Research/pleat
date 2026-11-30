import { Schema } from 'effect'

import { UiSchema } from '@effect/ui'
import { Switch } from '@effect/ui-kit'
import { Html } from '@effect/ui/html'
import { Recipe, Style, When } from '@pleat/core'
import { css } from '@pleat/ui'

import { focusRing, tokens } from '../../design.ts'
import { column, hint } from './kit.ts'

const { color, space, text } = tokens

// PARTS

const track = When.marker('ui-switch')

/** The switch's root. It reads data-checked, which the kit sets on the
 *  root and the thumb alike. */
export const switchTrack = Recipe.make({
  name: 'Switch',
  base: Style.make({
    display: 'inline-flex',
    flexShrink: 0,
    padding: 2,
    border: 'none',
    borderRadius: 999,
    backgroundColor: color.line,
    cursor: 'pointer',
  }).pipe(
    Style.merge(Style.mark(track)),
    Style.merge(focusRing),
    Style.when(When.motionSafe, {
      transition: 'background-color 160ms',
    }),
    Style.when(When.checked, { backgroundColor: color.accent }),
    Style.when(When.disabled, {
      opacity: 0.5,
      cursor: 'not-allowed',
    }),
  ),
  variants: {
    size: {
      Small: { width: 32, height: 18 },
      Medium: { width: 44, height: 24 },
    },
  },
  defaults: { size: 'Medium' },
})

// The thumb has data-checked too, but moving it with the track it sits
// in keeps the two in step through any state the track adds.
const switchThumb = Style.make({
  height: '100%',
  aspectRatio: '1',
  borderRadius: 999,
  backgroundColor: color.surface,
  boxShadow: `0 1px 2px ${color.muted}`,
}).pipe(
  Style.when(When.motionSafe, { transition: 'translate 160ms' }),
  Style.when(When.within(track, When.checked), {
    translate: '100%',
  }),
)

const switchRow = Style.make({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[4],
  cursor: 'pointer',
})

const switchLabel = Style.make({
  fontSize: text.sm,
  fontWeight: 600,
})

// VIEW

type SwitchRow<M> = Readonly<{
  label: string
  description: string
  isChecked: boolean
  onToggle: (isChecked: boolean) => M
  isDisabled?: boolean
  size?: 'Small' | 'Medium'
}>

// The label around the root names the switch, and a click on it toggles.
const LabeledSwitch = <M>(h: Html.H<M>, row: SwitchRow<M>) =>
  Switch(h, {
    props: { checked: row.isChecked, disabled: row.isDisabled },
    onToggle: ({ checked }) => row.onToggle(checked),
    view: parts =>
      h.label
        .pipe(css(switchRow))
        .children(
          h.span(
            h.span.pipe(css(switchLabel)).children(row.label),
            h.br,
            h.span.pipe(css(hint)).children(row.description),
          ),
          parts
            .root(
              h.button.pipe(
                css(switchTrack({ size: row.size ?? 'Medium' })),
              ),
            )
            .children(parts.thumb(h.span.pipe(css(switchThumb)))),
        ),
  })

/** What the notification settings can say. */
export const NotificationsMessage = UiSchema.TaggedEnum({
  ToggledDigest: { isChecked: Schema.Boolean },
  ToggledMentions: { isChecked: Schema.Boolean },
})

/** Notification settings: two switches the Model owns, and one locked on. */
export const Notifications = Html.component({
  name: 'Notifications',
  model: Schema.Struct({
    isDigestOn: Schema.Boolean,
    isMentionsOn: Schema.Boolean,
  }),
  message: NotificationsMessage,
}).make({
  init: () => ({ isDigestOn: true, isMentionsOn: false }),
  update: {
    ToggledDigest: ($, { isChecked }) =>
      $.evolve({ isDigestOn: isChecked }),
    ToggledMentions: ($, { isChecked }) =>
      $.evolve({ isMentionsOn: isChecked }),
  },
  view: (h, model) =>
    h.div.pipe(css(column)).children(
      LabeledSwitch(h, {
        label: 'Weekly digest',
        description: 'A summary of new patterns every Monday.',
        isChecked: model.isDigestOn,
        onToggle: isChecked =>
          NotificationsMessage.ToggledDigest({ isChecked }),
      }),
      LabeledSwitch(h, {
        label: 'Mentions',
        description: 'When someone tags you in a comment.',
        isChecked: model.isMentionsOn,
        onToggle: isChecked =>
          NotificationsMessage.ToggledMentions({ isChecked }),
        size: 'Small',
      }),
      LabeledSwitch(h, {
        label: 'Billing alerts',
        description: 'Required while you have an open invoice.',
        isChecked: true,
        onToggle: isChecked =>
          NotificationsMessage.ToggledDigest({ isChecked }),
        isDisabled: true,
      }),
    ),
})
