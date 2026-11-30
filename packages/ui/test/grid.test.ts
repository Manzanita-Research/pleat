import { Effect, Schema } from 'effect'

import { UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { HtmlLocator, HtmlScene } from '@effect/ui/html/testing'
import { Locator } from '@effect/ui/testing'
import { describe, expect, it } from '@effect/vitest'
import { Grid } from '@pleat/core'

import { gridKey, gridOverlay } from '../src/grid.ts'
import { css } from '../src/index.ts'
import { computedStyle } from '../src/testing.ts'

const grid = Grid.gerstner
const frame = Grid.frame(grid, { fit: 'Container', margin: 1 })
const half = Grid.isHalf(grid)

const BoardMessage = UiSchema.TaggedEnum({ PressedGridKey: {}, ClickedToggle: {} })

const Board = Html.component({
  name: 'Board',
  model: Schema.Struct({ isGridShown: Schema.Boolean }),
  message: BoardMessage,
}).make({
  init: () => ({ isGridShown: false }),
  update: {
    PressedGridKey: $ => $.evolve({ isGridShown: !$.model.isGridShown }),
    ClickedToggle: $ => $.evolve({ isGridShown: !$.model.isGridShown }),
  },
  subscriptions: () => [gridKey(BoardMessage.PressedGridKey())],
  view: (h, model) =>
    h.main.children(
      h.button
        .attr('type', 'button')
        .on('click', BoardMessage.ClickedToggle())
        .children('Toggle grid'),
      h.div
        .pipe(css(frame.host))
        .children(
          h.div
            .pipe(css(frame.field))
            .children(
              gridOverlay(h, grid, { isShown: model.isGridShown, of: 3 }).attr(
                'data-testid',
                'overlay',
              ),
              h.section.children('Block'),
            ),
        ),
    ),
})

const overlay = Locator.testId('overlay')
const toggle = HtmlLocator.role('button', { name: 'Toggle grid' })

describe('gridOverlay', () => {
  it.effect('draws the ruler and tracks, and hides while isShown is false', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Board, {})
      s.expect(overlay).toHaveAttribute('aria-hidden', 'true')
      expect(computedStyle(s.get(overlay)).display).toBe('none')

      // The ruler numbers every unit, and only the units past the half drop out there.
      const unit = (n: number) =>
        s.get(Locator.inside(overlay, Locator.text(String(n), { exact: true })))
      expect(computedStyle(unit(1), half).display).toBe('grid')
      expect(computedStyle(unit(28), half).display).toBe('grid')
      expect(computedStyle(unit(29), half).display).toBe('none')
      expect(computedStyle(unit(58)).display).toBe('grid')

      // 58 numbers, then the 3 tracks asked for and the half's 3.
      s.expect(Locator.inside(overlay, Locator.tag('span'))).toHaveCount(58 + 3 + 3)

      s.click(toggle)
      expect(computedStyle(s.get(overlay)).display).toBeUndefined()
      expect(computedStyle(s.get(overlay)).pointerEvents).toBe('none')
    }),
  )
})

describe('gridKey', () => {
  it.effect('G toggles the overlay, except while typing in a field', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Board, {})
      s.fireDocument('keydown', { key: 'g', editable: true }).expectIgnored()
      expect(computedStyle(s.get(overlay)).display).toBe('none')

      s.fireDocument('keydown', { key: 'g' })
      expect(computedStyle(s.get(overlay)).display).toBeUndefined()

      s.fireDocument('keydown', { key: 'g' })
      expect(computedStyle(s.get(overlay)).display).toBe('none')
    }),
  )
})
