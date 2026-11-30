import { Effect, Option } from 'effect'

import { Story } from '@effect/ui/testing'
import { describe, expect, it } from '@effect/vitest'

import { brandPresetSource } from './brandPresets.ts'
import { GridMessage, GridPage } from './view/grid.ts'
import { HomeMessage, HomePage } from './view/home.ts'
import { ThemingMessage, ThemingPage } from './view/theming.ts'
import { lightPreset } from './view/themingShape.ts'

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

  it.effect('editing a light keeps the rest of it and clears the preset', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(ThemingPage, {})
      s.send(ThemingMessage.ClickedLightPreset({ preset: 'Night' }))
        .send(ThemingMessage.UpdatedLightColor({ color: 'Dye', value: '#0b699f' }))
        .send(ThemingMessage.UpdatedToneChroma({ chroma: 0.05 }))
      expect(s.model.light.ground).toBe('#19161d')
      expect(s.model.light.dye).toBe('#0b699f')
      expect(s.model.light.tone).toEqual({ lightness: 0.8, chroma: 0.05 })
      expect(Option.isNone(s.model.lightPreset)).toBe(true)

      s.send(ThemingMessage.ClickedLightPreset({ preset: 'Paper' }))
      expect(s.model.light).toEqual(lightPreset('Paper'))
      expect(s.model.lightPreset).toEqual(Option.some('Paper'))
    }),
  )

  it.effect('the G key and the button both toggle the grid overlay', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(GridPage, {})
      s.send(GridMessage.PressedGridKey())
      expect(s.model.isGridShown).toBe(true)
      s.send(GridMessage.ClickedGridToggle())
      expect(s.model.isGridShown).toBe(false)
    }),
  )
})
