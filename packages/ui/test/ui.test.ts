import { Effect, Layer, Schema } from 'effect'
import { describe, expect, test } from 'vitest'

import { UiSchema } from '@effect/ui'
import { Switch } from '@effect/ui-kit'
import { Html, HtmlServer } from '@effect/ui/html'
import { HtmlLocator, HtmlScene } from '@effect/ui/html/testing'
import { Recipe, Sheet, Style, Theme, Token, Var, When } from '@pleat/core'

import { css, cssClass, layer } from '../src/index.ts'
import { styleTag, withPleat } from '../src/server.ts'
import { computedStyle, styleOf } from '../src/testing.ts'

const card = Style.make({ display: 'grid', gap: 12, padding: 16 }).pipe(
  Style.when(When.hover, { backgroundColor: 'rgb(240, 240, 240)' }),
)
const selectedRing = Style.make({ outline: '2px solid rgb(29, 78, 216)' })
const roomy = Style.make({ padding: 32, paddingTop: 8 })
const unusedOnThisPage = Style.make({ color: 'rgb(1, 1, 1)', letterSpacing: '0.3em' })
const progress = Var.number('progress')
const bar = Style.make({ width: `calc(${progress} * 1%)` })

const button = Recipe.make({
  name: 'Button',
  variants: { tone: { Primary: { color: 'white' }, Neutral: { color: 'black' } } },
  defaults: { tone: 'Neutral' },
})

const track = Style.make({ backgroundColor: 'rgb(200, 200, 200)', opacity: 1 }).pipe(
  Style.when(When.checked, { backgroundColor: 'rgb(29, 78, 216)' }),
  Style.when(When.disabled, { opacity: 0.5 }),
  Style.when(When.all(When.dark, When.checked), { backgroundColor: 'rgb(96, 165, 250)' }),
)
const thumb = Style.make({ translate: '0px' }).pipe(
  Style.when(When.checked, { translate: '16px' }),
)

const PageMessage = UiSchema.TaggedEnum({ Toggled: { checked: Schema.Boolean } })

const Page = Html.component({
  name: 'Page',
  props: Schema.Struct({ isSelected: Schema.Boolean, percent: Schema.Finite }),
  model: Schema.Struct({ isOn: Schema.Boolean }),
  message: PageMessage,
}).make({
  init: () => ({ isOn: false }),
  update: { Toggled: ($, { checked }) => $.evolve({ isOn: checked }) },
  view: (h, model) =>
    h.main.pipe(css(card, h.props.isSelected && selectedRing)).children(
      h.div.pipe(css(bar, Var.bind(progress, h.props.percent))),
      h.button
        .attr('type', 'button')
        .pipe(css(button({ tone: 'Primary' })))
        .children('Save'),
      h.p
        .class('prose')
        .pipe(css(card))
        .children('Mixed with a class Pleat does not own.'),
      h.label.children(
        Switch(h, {
          props: { checked: model.isOn },
          onToggle: ({ checked }) => PageMessage.Toggled({ checked }),
          view: parts =>
            parts
              .root(h.button.pipe(css(track)))
              .children(parts.thumb(h.span.pipe(css(thumb)))),
        }),
        'Notifications',
      ),
    ),
})

const render = (props: { isSelected: boolean; percent: number }) =>
  Effect.runPromise(HtmlServer.renderToHtml(Page, props))

// NOTE: a builder is a value, so css can be tested on one without rendering.
const builder = (classes?: string, style?: string) => {
  const attr = (attrs: Readonly<Record<string, string>>) => ({
    elementAttrs: attrs,
    attr: (name: string, value: string | undefined) => {
      const { [name]: _, ...rest } = attrs
      return attr(value === undefined ? rest : { ...rest, [name]: value })
    },
  })
  return attr({
    ...(classes === undefined ? {} : { class: classes }),
    ...(style === undefined ? {} : { style }),
  })
}

describe('css', () => {
  test('puts one class attribute with merged atoms on each element', async () => {
    const { html } = await render({ isSelected: true, percent: 42 })
    const merged = Style.merge(card, selectedRing)
    expect(html).toContain(`<main class="${merged.className}"`)
    expect(html).toContain(`class="${button({ tone: 'Primary' }).className}"`)
    expect(html).toContain(`class="${card.className} prose"`)
  })

  test('skips falsy parts the way Effect UI class tokens do', async () => {
    const { html } = await render({ isSelected: false, percent: 42 })
    expect(html).toContain(`<main class="${card.className}"`)
    expect(css(false, null, undefined)(builder()).elementAttrs).toEqual({})
  })

  test('is a monoid action: piping twice is piping the merge', () => {
    const styles = [Style.empty, card, selectedRing, roomy, button({ tone: 'Primary' })]
    for (const a of styles) {
      for (const b of styles) {
        const twice = css(b)(css(a)(builder()))
        const once = css(Style.merge(a, b))(builder())
        expect(twice.elementAttrs).toEqual(once.elementAttrs)
        expect(css(a, b)(builder()).elementAttrs).toEqual(once.elementAttrs)
        for (const c of styles) {
          expect(css(c)(twice).elementAttrs).toEqual(
            css(Style.mergeAll([a, b, c]))(builder()).elementAttrs,
          )
        }
      }
    }
  })

  test('a later css wins where styles overlap, instead of leaving it to the cascade', () => {
    const styled = css(roomy)(css(card)(builder()))
    expect(styleOf({ attrs: styled.elementAttrs })).toBe(Style.merge(card, roomy))
    expect(computedStyle({ attrs: styled.elementAttrs })).toMatchObject({
      padding: '32px',
      paddingTop: '8px',
      gap: '12px',
    })
  })

  test('returns the same builder when there is nothing to change', () => {
    const styled = css(card)(builder())
    expect(css(card)(styled)).toBe(styled)
    expect(css()(styled)).toBe(styled)
  })

  test('keeps classes Pleat does not own, whichever side of css they are set', () => {
    expect(css(card)(builder('prose  lg:flex')).elementAttrs['class']).toBe(
      `${card.className} prose lg:flex`,
    )
    expect(css(selectedRing)(css(card)(builder('prose'))).elementAttrs['class']).toBe(
      `${Style.merge(card, selectedRing).className} prose`,
    )
  })

  test('binds variables in the inline style, next to what is there', async () => {
    const { html } = await render({ isSelected: false, percent: 42 })
    expect(html).toContain(`class="${bar.className}" style="--progress:42"`)
    expect(
      css(Var.bind(progress, 7))(builder(undefined, 'color:red;--progress:3;top:0'))
        .elementAttrs['style'],
    ).toBe('color:red;top:0;--progress:7')
    expect(
      css(Var.bind(progress, 7))(
        builder(undefined, 'background:url("a;--progress:1");--x:calc(1;2)'),
      ).elementAttrs['style'],
    ).toBe('background:url("a;--progress:1");--x:calc(1;2);--progress:7')
  })

  test('applies a theme to one element in the same inline style as other bindings', () => {
    const brand = Token.make(
      { accent: Token.color, onAccent: Token.color },
      { prefix: 'b-' },
    )
    const theme = Theme.make(brand, { accent: '#ff6600', onAccent: brand.accent })
    const styled = css(bar, Var.bind(progress, 42), ...Theme.bindings(theme))(builder())
    expect(styled.elementAttrs).toEqual({
      class: bar.className,
      style: '--progress:42;--b-accent:#ff6600;--b-on-accent:var(--b-accent)',
    })
  })

  test('styles the element a ui-kit part decorates, and the part keeps its attributes', async () => {
    const { html } = await render({ isSelected: false, percent: 1 })
    expect(html).toMatch(
      new RegExp(
        `<button[^>]*class="${track.className}"[^>]*role="switch"|<button[^>]*role="switch"[^>]*class="${track.className}"`,
      ),
    )
    expect(html).toMatch(new RegExp(`<span[^>]*class="${thumb.className}"`))
  })
})

describe('cssClass', () => {
  test('returns the classes css would put on the element', () => {
    expect(cssClass(card)).toBe(card.className)
    expect(cssClass(card, false, selectedRing)).toBe(
      Style.merge(card, selectedRing).className,
    )
    expect(cssClass()).toBe('')
  })
})

describe('withPleat', () => {
  const document = (rendered: HtmlServer.Rendered<unknown>) =>
    HtmlServer.document(
      '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/app.css"></head><body><!--app-html--></body></html>',
      rendered,
    )

  test("opens the head with the page's own rules", async () => {
    const page = withPleat(document)(await render({ isSelected: true, percent: 42 }))
    expect(page).toContain(
      '<head><meta charset="utf-8"><style data-pleat>@layer theme, base, components, pleat',
    )
    expect(page.indexOf('<style data-pleat>')).toBeLessThan(page.indexOf('/app.css'))
    for (const className of Style.merge(card, selectedRing).className.split(' ')) {
      expect(page).toContain(`.${className}`)
    }
    for (const className of unusedOnThisPage.className.split(' ')) {
      expect(page).not.toContain(className)
    }
  })

  test("follows a charset that Vite's dev client comes before", async () => {
    const vite = (rendered: HtmlServer.Rendered<unknown>) =>
      HtmlServer.document(
        '<!doctype html><html><head><script type="module" src="/@vite/client"></script><meta charset="UTF-8" /><link rel="stylesheet" href="/app.css"></head><body><!--app-html--></body></html>',
        rendered,
      )
    const page = withPleat(vite)(await render({ isSelected: false, percent: 0 }))
    expect(page).toContain('<meta charset="UTF-8" /><style data-pleat>')
  })

  test('puts the style in the head tags of a document with no <head>', async () => {
    const rendered = await render({ isSelected: false, percent: 0 })
    const fragment = (page: HtmlServer.Rendered<unknown>) => `${page.head}${page.html}`
    expect(withPleat(fragment)(rendered)).toBe(
      `${styleTag(rendered)}${rendered.head}${rendered.html}`,
    )
  })

  test('ships every rule when asked, and a nonce when given one', async () => {
    const rendered = await render({ isSelected: false, percent: 0 })
    const page = withPleat(document, { isCritical: false, nonce: 'abc123' })(rendered)
    expect(page).toContain('<style data-pleat nonce="abc123">')
    for (const className of unusedOnThisPage.className.split(' ')) {
      expect(page).toContain(`.${className}`)
    }
    expect(styleTag(rendered)).toBe(Sheet.styleTag(rendered.html))
  })
})

describe('testing', () => {
  const toggle = HtmlLocator.role('switch')

  test('reads a style back off a scene node', () => {
    const scene = HtmlScene.start(Page, { isSelected: true, percent: 10 })
    expect(styleOf(scene.get(HtmlLocator.role('main')))).toBe(
      Style.merge(card, selectedRing),
    )
    expect(styleOf(scene.get(HtmlLocator.role('button', { name: 'Save' })))).toBe(
      button({ tone: 'Primary' }),
    )
  })

  test("resolves ui-kit state from the node's own attributes", () => {
    const scene = HtmlScene.start(Page, { isSelected: false, percent: 10 })
    expect(computedStyle(scene.get(toggle)).backgroundColor).toBe('rgb(200, 200, 200)')
    scene.click(toggle)
    expect(scene.get(toggle).attrs?.['data-checked']).toBe('')
    expect(computedStyle(scene.get(toggle)).backgroundColor).toBe('rgb(29, 78, 216)')
  })

  test('holds pointer and environment conditions only when the test names them', () => {
    const scene = HtmlScene.start(Page, { isSelected: false, percent: 10 }).click(toggle)
    const main = scene.get(HtmlLocator.role('main'))
    expect(computedStyle(main).backgroundColor).toBeUndefined()
    expect(computedStyle(main, When.hover).backgroundColor).toBe('rgb(240, 240, 240)')
    expect(computedStyle(scene.get(toggle), When.dark).backgroundColor).toBe(
      'rgb(96, 165, 250)',
    )
  })

  test('puts the inline style on top, bindings included', () => {
    const node = {
      attrs: { class: `${bar.className} prose`, style: '--progress:42;padding-top:4px' },
    }
    expect(computedStyle(node)).toEqual({
      width: 'calc(var(--progress) * 1%)',
      '--progress': '42',
      paddingTop: '4px',
    })
  })

  test('decides attribute selectors and leaves the rest false', () => {
    const state = Style.make({ color: 'black' }).pipe(
      Style.when(When.current, { color: 'blue' }),
      Style.when(When.not(When.disabled), { cursor: 'pointer' }),
      Style.when(When.not(When.hover), { opacity: 0.9 }),
      Style.when(When.side('top'), { marginBottom: 4 }),
      Style.when(When.firstChild, { marginTop: 0 }),
    )
    const node = (attrs: Record<string, string>) => ({
      attrs: { class: state.className, ...attrs },
    })
    expect(computedStyle(node({ 'aria-current': 'page', 'data-side': 'top' }))).toEqual({
      color: 'blue',
      cursor: 'pointer',
      marginBottom: '4px',
    })
    expect(computedStyle(node({ 'aria-current': 'false', disabled: '' }))).toEqual({
      color: 'black',
    })
    expect(computedStyle(node({}), When.firstChild, When.not(When.hover))).toEqual({
      color: 'black',
      cursor: 'pointer',
      opacity: '0.9',
      marginTop: '0',
    })
  })
})

describe('layer', () => {
  test('builds on a server, where there is no page to connect to', async () => {
    await Effect.runPromise(Effect.scoped(Layer.build(layer)))
    expect(Sheet.styleTag('')).toContain('<style data-pleat>')
  })
})
