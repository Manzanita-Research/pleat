import { Effect, Option } from 'effect'

import { Story } from '@effect/ui/testing'
import { describe, expect, it } from '@effect/vitest'

import { brandPresetSource } from './brandPresets.ts'
import { HomeMessage, HomePage } from './view/home.ts'
import { ThemingMessage, ThemingPage } from './view/theming.ts'

describe('site choices', () => {
  it.effect('changing one recipe dimension preserves the other choices', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(HomePage, {})
      s.send(HomeMessage.SelectedTone({ tone: 'Quiet' }))
        .send(HomeMessage.SelectedSize({ size: 'Large' }))
        .send(HomeMessage.UpdatedPending({ isPending: true }))
        .send(HomeMessage.SelectedTone({ tone: 'Neutral' }))
      expect(s.model).toEqual({ tone: 'Neutral', size: 'Large', isPending: true })
    }),
  )

  it.effect('theme axes survive editing a brand and selecting another preset', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(ThemingPage, {})
      s.send(ThemingMessage.SelectedMode({ mode: 'Dark' }))
        .send(ThemingMessage.SelectedBrand({ brand: 'Orchard' }))
        .send(ThemingMessage.SelectedDensity({ density: 'Compact' }))
        .send(ThemingMessage.UpdatedBrandSource({ source: '{"custom":true}' }))
      expect(s.model.brandSource).toBe('{"custom":true}')
      expect(Option.isNone(s.model.brandPreset)).toBe(true)

      s.send(ThemingMessage.ClickedBrandPreset({ preset: 'Injection' }))
      expect(s.model.scope).toEqual({
        mode: 'Dark',
        brand: 'Orchard',
        density: 'Compact',
      })
      expect(s.model.brandPreset).toEqual(Option.some('Injection'))
      expect(s.model.brandSource).toBe(brandPresetSource('Injection'))
    }),
  )
})
