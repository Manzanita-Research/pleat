import { Effect } from 'effect'

import { Collapsible, CollapsibleEvents, Menu, MenuEvents } from '@effect/ui-kit'
import { HtmlLocator, HtmlScene } from '@effect/ui/html/testing'
import { Locator, Story } from '@effect/ui/testing'
import { describe, expect, it } from '@effect/vitest'
import { computedStyle, styleOf } from '@pleat/ui/testing'

import { tokens } from '../design.ts'
import { Questions, QuestionsMessage } from '../snippet/uiKit/collapsible.ts'
import { menuItem, popup, triggerButton } from '../snippet/uiKit/kit.ts'
import { ActionMenu, ActionMenuMessage } from '../snippet/uiKit/menu.ts'
import { Notifications, switchTrack } from '../snippet/uiKit/switch.ts'

const actions = HtmlLocator.role('button', { name: 'Actions' })

describe('ActionMenu', () => {
  it.effect('story: opens, closes, and remembers the last action', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(ActionMenu, {})
      s.send(ActionMenuMessage.RequestedOpen())
      expect(s.model.isOpen).toBe(true)
      s.send(ActionMenuMessage.Picked({ value: 'Archive' }))
        .send(ActionMenuMessage.RequestedClose())
        .send(ActionMenuMessage.Picked({ value: 'Nothing' }))
      expect(s.model).toEqual({ isOpen: false, lastAction: 'Archive' })
    }),
  )

  it.effect('scene: maps the kit’s events and styles its parts', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(ActionMenu, {})
      expect(styleOf(s.get(actions))).toBe(triggerButton)
      expect(computedStyle(s.get(actions)).borderColor).toBe(tokens.color.line.reference)

      s.childEmit(
        Menu,
        MenuEvents.RequestedOpen({ reason: 'trigger-press', triggerId: null }),
      )
      // An open trigger gets data-popup-open, which When.open selects.
      s.expect(actions).toHaveAttribute('aria-expanded', 'true')
      expect(computedStyle(s.get(actions)).borderColor).toBe(
        tokens.color.accent.reference,
      )

      const menu = s.get(HtmlLocator.role('menu'))
      expect(styleOf(menu)).toBe(popup)
      const share = s.get(HtmlLocator.role('menuitem', { name: 'Share' }))
      expect(styleOf(share)).toBe(menuItem({ tone: 'Default' }))
      expect(computedStyle(share).opacity).toBe('0.45')
      const remove = s.get(HtmlLocator.role('menuitem', { name: 'Delete' }))
      expect(computedStyle(remove).color).toBe(tokens.color.accent.reference)

      s.childEmit(Menu, MenuEvents.Picked({ value: 'Archive' }))
        .childEmit(Menu, MenuEvents.RequestedClose({ reason: 'item-press' }))
        .expect(Locator.text('Last chose Archive.'))
        .toExist()
        .expect(actions)
        .toHaveAttribute('aria-expanded', 'false')
    }),
  )
})

describe('Notifications', () => {
  it.effect('scene: a click toggles a switch, and the track reads its state', () =>
    Effect.gen(function* () {
      const mentions = HtmlLocator.role('switch', { name: /^Mentions/ })
      const s = yield* HtmlScene.make(Notifications, {})
      expect(styleOf(s.get(mentions))).toBe(switchTrack({ size: 'Small' }))
      expect(computedStyle(s.get(mentions)).backgroundColor).toBe(
        tokens.color.line.reference,
      )

      s.click(mentions).expect(mentions).toHaveAttribute('aria-checked', 'true')
      expect(computedStyle(s.get(mentions)).backgroundColor).toBe(
        tokens.color.accent.reference,
      )

      const billing = s.get(HtmlLocator.role('switch', { name: /^Billing alerts/ }))
      expect(computedStyle(billing).opacity).toBe('0.5')
    }),
  )
})

describe('Questions', () => {
  it.effect('scene: opens a question the kit reports toggled', () =>
    Effect.gen(function* () {
      const transitions = HtmlLocator.role('button', { name: /^How do transitions work/ })
      const s = yield* HtmlScene.make(Questions, {})
      s.expect(transitions).toHaveAttribute('aria-expanded', 'false')
      s.childEmit(
        Collapsible,
        'Transitions',
        CollapsibleEvents.Toggled({ open: true, reason: 'trigger-press' }),
      )
        .expect(transitions)
        .toHaveAttribute('aria-expanded', 'true')
    }),
  )

  it.effect('story: keeps several questions open', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(Questions, {})
      s.send(QuestionsMessage.Toggled({ question: 'Inline', isOpen: true }))
        .send(QuestionsMessage.Toggled({ question: 'Attributes', isOpen: false }))
        .send(QuestionsMessage.Toggled({ question: 'Transitions', isOpen: true }))
      expect(s.model.openQuestions).toEqual(['Inline', 'Transitions'])
    }),
  )
})
