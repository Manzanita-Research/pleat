import { Effect, Option } from 'effect'

import { Subscription } from '@effect/ui'
import { Story } from '@effect/ui/testing'
import { describe, expect, it } from '@effect/vitest'

import { brandPresetSource } from './brandPresets.ts'
import { AppRoute } from './route.ts'
import { HomeMessage, HomePage } from './view/home.ts'
import { ThemingMessage, ThemingPage } from './view/theming.ts'
import { lightPreset } from './view/themingShape.ts'

const THEMING = { route: AppRoute.Theming() }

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
      const s = yield* Story.make(ThemingPage, THEMING)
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
      const s = yield* Story.make(ThemingPage, THEMING)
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

  it.effect('a light from the store replaces the edited one', () =>
    Effect.gen(function* () {
      expect((yield* Story.make(ThemingPage, THEMING)).subscriptions).toEqual([])

      const store = 'http://localhost:8787'
      const s = yield* Story.make(ThemingPage, {
        route: AppRoute.Theming({ search: { store } }),
      })
      const key = Subscription.keyOf('storeLight', [store, 'demo-paper'])
      expect(s.subscriptions).toEqual([key])

      const light = {
        ground: '#19161d',
        ink: '#fff3ff',
        dye: '#0b699f',
        glow: '#ffb4e3',
        tone: { lightness: 0.8, chroma: 0.11 },
      }
      s.send(
        ThemingMessage.UpdatedLightColor({ color: 'Ink', value: '#000000' }),
      ).subscription(key, ThemingMessage.ReceivedStoreLight({ light, version: 3 }))
      expect(s.model.light).toEqual(light)
      expect(Option.isNone(s.model.lightPreset)).toBe(true)
    }),
  )
})
