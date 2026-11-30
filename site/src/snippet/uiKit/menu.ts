import { Schema } from 'effect'

import { UiSchema } from '@effect/ui'
import { Menu } from '@effect/ui-kit'
import { Html } from '@effect/ui/html'
import { css } from '@pleat/ui'

import {
  chevron,
  cluster,
  hint,
  menuItem,
  popup,
  positioner,
  separator,
  spread,
  triggerButton,
} from './kit.ts'

/** What the menu can do to a document. */
export const Action = Schema.Literals([
  'Rename',
  'Duplicate',
  'Share',
  'Archive',
  'Delete',
])
/** What the menu can do to a document. */
export type Action = typeof Action.Type

const isAction = Schema.is(Action)

/** What the actions menu can say. */
export const ActionMenuMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
})

const ITEMS = [
  { value: 'Rename', label: 'Rename' },
  { value: 'Duplicate', label: 'Duplicate' },
  { value: 'Share', label: 'Share', disabled: true },
  { value: 'Archive', label: 'Archive' },
  { value: 'Delete', label: 'Delete' },
]

/** A menu of document actions. The Model owns whether it is open; the
 *  kit owns the keyboard, focus, placement, and the data attributes. */
export const ActionMenu = Html.component({
  name: 'ActionMenu',
  model: Schema.Struct({
    isOpen: Schema.Boolean,
    lastAction: Schema.NullOr(Action),
  }),
  message: ActionMenuMessage,
}).make({
  init: () => ({ isOpen: false, lastAction: null }),
  update: {
    RequestedOpen: $ => $.evolve({ isOpen: true }),
    RequestedClose: $ => $.evolve({ isOpen: false }),
    Picked: ($, { value }) =>
      isAction(value) ? $.evolve({ lastAction: value }) : $.model,
  },
  view: (h, model) =>
    h.div.pipe(css(cluster)).children(
      Menu(h, {
        props: {
          open: model.isOpen,
          items: ITEMS,
          align: 'start',
          sideOffset: 6,
        },
        onEmit: {
          RequestedOpen: () => ActionMenuMessage.RequestedOpen(),
          RequestedClose: () => ActionMenuMessage.RequestedClose(),
          Picked: ({ value }) =>
            ActionMenuMessage.Picked({ value }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
        // Every part takes a builder and returns it, so css pipes onto
        // the part like onto any element.
        view: menu =>
          h.div(
            menu
              .trigger({
                element: h.button.pipe(css(triggerButton)),
              })
              .children(
                h.span
                  .pipe(css(spread))
                  .children('Actions', h.span.pipe(css(chevron))),
              ),
            menu.positioner(h.div.pipe(css(positioner))).children(
              menu.popup(h.div.pipe(css(popup))).children(
                ITEMS.flatMap(({ value, label }) => [
                  value === 'Delete' &&
                    menu.separator(h.div.pipe(css(separator))),
                  menu
                    .item({
                      element: h.div.pipe(
                        css(
                          menuItem({
                            tone:
                              value === 'Delete'
                                ? 'Danger'
                                : 'Default',
                          }),
                        ),
                      ),
                      value,
                    })
                    .children(label),
                ]),
              ),
            ),
          ),
      }),
      h.span
        .pipe(css(hint))
        .children(
          model.lastAction === null
            ? 'Nothing chosen yet.'
            : `Last chose ${model.lastAction}.`,
        ),
    ),
})
