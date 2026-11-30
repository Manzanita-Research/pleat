import { Schema } from 'effect'

import { Route, UiSchema } from '@effect/ui'
import { Button } from '@effect/ui-kit'
import { Html } from '@effect/ui/html'
import { Style } from '@pleat/core'
import { css } from '@pleat/ui'

import { button } from './recipe.ts'
import { link } from './styles.ts'

const SaveMessage = UiSchema.TaggedEnum({ PressedSave: {} })

const ring = Style.make({ outline: '2px solid currentColor' })

export const Save = Html.component({
  name: 'Save',
  model: Schema.Struct({
    isSaving: Schema.Boolean,
    isPrimary: Schema.Boolean,
  }),
  message: SaveMessage,
}).make({
  init: () => ({ isSaving: false, isPrimary: true }),
  update: {
    PressedSave: $ => $.evolve({ isSaving: true }),
  },
  view: (h, model) =>
    Button(h, {
      props: {
        disabled: model.isSaving,
        focusableWhenDisabled: true,
      },
      onPress: SaveMessage.PressedSave(),
    })
      // Every style merges into one class. A falsy part is
      // skipped, and a later pipe merges into this one.
      .pipe(
        css(
          button({
            tone: model.isPrimary ? 'Primary' : 'Neutral',
            isPending: model.isSaving,
          }),
          model.isPrimary && ring,
        ),
      )
      .children('Save'),
})

const AppRoute = Route.union({ About: Route.make('/about') })

export const AboutLink = <M>(h: Html.H<M>) =>
  h.a
    .attr('href', AppRoute.About.href())
    .pipe(css(link))
    .children('About')
