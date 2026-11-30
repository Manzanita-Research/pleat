import { Effect } from 'effect'

import { HtmlLocator, HtmlScene } from '@effect/ui/html/testing'
import { Locator } from '@effect/ui/testing'
import { describe, expect, it } from '@effect/vitest'
import { computedStyle, styleOf } from '@pleat/ui/testing'

import { button, tokens } from './design.ts'
import { ContrastPage } from './view/contrast.ts'
import { HomePage } from './view/home.ts'

const save = HtmlLocator.role('button', { name: 'Save changes' })
const saving = HtmlLocator.role('button', { name: 'Saving…' })

describe('recipe playground', () => {
  it.effect('the view wires recipe choices and pending state to the Model', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(HomePage, {})
      s.expect(save).toExist()
      expect(styleOf(s.get(save))).toBe(
        button({ tone: 'Primary', size: 'Medium', isPending: false }),
      )

      s.click(HtmlLocator.role('button', { name: 'Quiet' }))
        .click(HtmlLocator.role('button', { name: 'Large' }))
        .click(HtmlLocator.role('button', { name: 'true' }))
        .expect(saving)
        .toExist()
      expect(styleOf(s.get(saving))).toBe(
        button({ tone: 'Quiet', size: 'Large', isPending: true }),
      )

      s.click(HtmlLocator.role('button', { name: 'false' }))
        .expect(save)
        .toExist()
    }),
  )

  it.effect(
    'the choices are pressed buttons, and the pressed one is styled as such',
    () =>
      Effect.gen(function* () {
        const s = yield* HtmlScene.make(HomePage, {})
        const quiet = HtmlLocator.role('button', { name: 'Quiet' })
        s.expect(quiet).toHaveAttribute('aria-pressed', 'false')
        const before = computedStyle(s.get(quiet))
        s.click(quiet).expect(quiet).toHaveAttribute('aria-pressed', 'true')
        // The pressed look is a condition on aria-pressed, so every choice carries the
        // same style and only the attribute moves.
        const neutral = HtmlLocator.role('button', { name: 'Neutral' })
        expect(styleOf(s.get(quiet))).toBe(styleOf(s.get(neutral)))
        expect(before.backgroundColor).toBe('transparent')
        expect(computedStyle(s.get(quiet)).backgroundColor).toBe(
          tokens.color.ink.reference,
        )
        expect(computedStyle(s.get(neutral)).backgroundColor).toBe('transparent')
      }),
  )
})

const buttonLabel = (metric: string) =>
  Locator.inside(
    Locator.attr('data-pair', 'Button label'),
    Locator.attr('data-metric', metric),
  )

describe('contrast workbench', () => {
  it.effect('a slider rescores the pairs and the decode as the reader edits', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(ContrastPage, {})
      const orange = HtmlLocator.role('button', { name: 'Orange button' })
      const lightness = HtmlLocator.label('Lightness', { exact: false })
      // Black on #ff6600: WCAG 2 passes it and APCA doesn't.
      s.expect(orange)
        .toHaveAttribute('aria-pressed', 'true')
        .expect(HtmlLocator.role('button', { name: 'On accent' }))
        .toHaveAttribute('aria-pressed', 'true')
        .expect(buttonLabel('APCA'))
        .toHaveText(/Fail$/)
        .expect(buttonLabel('WCAG 2'))
        .toHaveText(/Pass$/)
        .expect(Locator.text('Theme.decode rejects these values', { exact: true }))
        .toExist()

      // White on the same orange: the metrics trade places.
      s.type(lightness, '100')
        .expect(lightness)
        .toHaveValue('100')
        .expect(buttonLabel('APCA'))
        .toHaveText(/Pass$/)
        .expect(buttonLabel('WCAG 2'))
        .toHaveText(/Fail$/)
        .expect(orange)
        .toHaveAttribute('aria-pressed', 'false')
    }),
  )
})
