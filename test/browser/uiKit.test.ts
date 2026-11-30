import { Effect } from 'effect'
import type { Browser, Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { HtmlServer } from '@effect/ui/html'
import { withPleat } from '@pleat/ui/server'

import { bundle } from './bundle.ts'
import { launch } from './chromium.ts'
import { App, palette, triggerBorderClass } from './uiKit.fixture.ts'

// The claim under test: the attributes @effect/ui-kit sets as a user works its parts by
// keyboard and pointer are the ones Pleat's When conditions select, so the state styles
// apply in a real browser, whether the page was built in the browser or rendered on the
// server and hydrated. Each expectation is a literal computed value.

let browser: Browser
let fixtureScript = ''

beforeAll(async () => {
  browser = await launch()
  fixtureScript = await bundle(new URL('./uiKit.fixture.ts', import.meta.url))
})

afterAll(async () => {
  await browser?.close()
})

const TRANSPARENT = 'rgba(0, 0, 0, 0)'

const clientPage = async (): Promise<Page> => {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setContent(
    '<!doctype html><html><head></head><body><div id="root"></div></body></html>',
  )
  await page.addScriptTag({ content: fixtureScript })
  await page.waitForSelector('#root[data-live] [data-testid="menu-trigger"]')
  return page
}

const serverDocument = async (): Promise<string> => {
  const rendered = await Effect.runPromise(HtmlServer.renderToHtml(App, {}))
  const template =
    '<!doctype html><html><head></head><body><div id="root"><!--app-html--></div></body></html>'
  return withPleat((page: typeof rendered) => HtmlServer.document(template, page))(
    rendered,
  )
}

const styleOf = (page: Page, testId: string, property: keyof CSSStyleDeclaration) =>
  page.$eval(
    `[data-testid="${testId}"]`,
    (element, name) =>
      String(getComputedStyle(element)[name as keyof CSSStyleDeclaration]),
    property,
  )

const itemBackgrounds = (page: Page) =>
  page.$$eval('[role="menuitem"]', elements =>
    elements.map(element => ({
      label: element.textContent ?? '',
      isHighlighted: element.hasAttribute('data-highlighted'),
      background: getComputedStyle(element).backgroundColor,
    })),
  )

const driveMenu = async (page: Page): Promise<void> => {
  // Closed: the trigger has its resting border.
  await expect
    .poll(() => styleOf(page, 'menu-trigger', 'borderTopColor'))
    .toBe(palette.line)

  // ArrowDown opens the Menu on its first item. `data-popup-open` and `aria-expanded`
  // select When.open, which turns the trigger's border to the accent.
  await page.focus('[data-testid="menu-trigger"]')
  await page.keyboard.press('ArrowDown')
  await page.waitForSelector('[data-testid="menu-popup"][data-open]')
  expect(await page.getAttribute('[data-testid="menu-trigger"]', 'aria-expanded')).toBe(
    'true',
  )
  await expect
    .poll(() => styleOf(page, 'menu-trigger', 'borderTopColor'))
    .toBe(palette.accent)

  // The popup enters from When.starting and settles at its open look.
  await page.waitForFunction(
    () => {
      const popup = document.querySelector('[data-testid="menu-popup"]')
      return (
        popup !== null &&
        !popup.hasAttribute('data-starting-style') &&
        getComputedStyle(popup).opacity === '1'
      )
    },
    undefined,
    { timeout: 5000 },
  )

  // `data-highlighted` selects When.highlighted: only that item gets the background.
  await page.waitForSelector('[data-testid="rename"][data-highlighted]')
  expect(await itemBackgrounds(page)).toEqual([
    { label: 'Rename', isHighlighted: true, background: palette.sunken },
    { label: 'Archive', isHighlighted: false, background: TRANSPARENT },
    { label: 'Delete', isHighlighted: false, background: TRANSPARENT },
  ])
  expect(await styleOf(page, 'archive', 'opacity')).toBe('0.5')
  expect(await styleOf(page, 'rename', 'opacity')).toBe('1')

  // ArrowDown moves the highlight onto the disabled item, which keeps When.disabled.
  await page.keyboard.press('ArrowDown')
  await page.waitForSelector('[data-testid="archive"][data-highlighted]')
  expect(await itemBackgrounds(page)).toEqual([
    { label: 'Rename', isHighlighted: false, background: TRANSPARENT },
    { label: 'Archive', isHighlighted: true, background: palette.sunken },
    { label: 'Delete', isHighlighted: false, background: TRANSPARENT },
  ])
  expect(await styleOf(page, 'archive', 'opacity')).toBe('0.5')

  await page.keyboard.press('ArrowDown')
  await page.waitForSelector('[data-testid="delete"][data-highlighted]')
  expect((await itemBackgrounds(page)).map(({ background }) => background)).toEqual([
    TRANSPARENT,
    TRANSPARENT,
    palette.sunken,
  ])

  // Escape closes it, and the trigger returns to its resting border.
  await page.keyboard.press('Escape')
  // NOTE: a closed popup is hidden, so wait for it to be attached, not visible.
  await page.waitForSelector('[data-testid="menu-popup"][data-closed]', {
    state: 'attached',
    timeout: 5000,
  })
  expect(await page.getAttribute('[data-testid="menu-trigger"]', 'aria-expanded')).toBe(
    'false',
  )
  await expect
    .poll(() => styleOf(page, 'menu-trigger', 'borderTopColor'))
    .toBe(palette.line)
}

const driveSwitchAndCollapsible = async (page: Page): Promise<void> => {
  expect(await styleOf(page, 'switch', 'backgroundColor')).toBe(palette.line)
  expect(await styleOf(page, 'thumb', 'translate')).toBe('0px')
  await page.click('[data-testid="switch"]')
  await page.waitForSelector('[data-testid="switch"][data-checked]')
  expect(await styleOf(page, 'switch', 'backgroundColor')).toBe(palette.accent)
  expect(await styleOf(page, 'thumb', 'translate')).toBe('16px')

  expect(await styleOf(page, 'details-trigger', 'color')).toBe(palette.ink)
  expect(await page.$('[data-testid="details-panel"]')).toBeNull()
  await page.click('[data-testid="details-trigger"]')
  await page.waitForSelector('[data-testid="details-panel"]')
  // `data-panel-open` on the trigger selects When.open.
  expect(await styleOf(page, 'details-trigger', 'color')).toBe(palette.accent)
  expect(await styleOf(page, 'details-panel', 'backgroundColor')).toBe(palette.sunken)
}

describe('@effect/ui-kit parts styled with Pleat, mounted in the browser', () => {
  test('a Menu applies open, starting, highlighted and disabled styles as the keyboard drives it', async () => {
    const page = await clientPage()
    await driveMenu(page)
    await page.close()
  })

  test('a Switch and a Collapsible apply checked and open styles as they are clicked', async () => {
    const page = await clientPage()
    await driveSwitchAndCollapsible(page)
    await page.close()
  })
})

describe('@effect/ui-kit parts styled with Pleat, rendered on the server and hydrated', () => {
  // The server sends one <style data-pleat> with the rules its HTML uses. The client
  // hydrates the same tree, adopts that element instead of adding a copy of its rules, and
  // every state style still applies once the parts are live.

  // The style rules, at any depth of @layer and @media, that select `className`.
  const ruleCopies = (page: Page, className: string) =>
    page.evaluate(name => {
      const leaves = (rules: CSSRuleList): ReadonlyArray<CSSRule> =>
        // NOTE: with CSS nesting a style rule has `cssRules` too, so a rule with a
        // selector is a leaf here, not a group.
        [...rules].flatMap(rule =>
          'cssRules' in rule && !('selectorText' in rule)
            ? leaves((rule as CSSGroupingRule).cssRules)
            : [rule],
        )
      return [...document.styleSheets, ...document.adoptedStyleSheets]
        .flatMap(sheet => leaves(sheet.cssRules))
        .filter(rule => rule.cssText.includes(`.${name}`)).length
    }, className)

  const hydratedPage = async (): Promise<Page> => {
    const html = await serverDocument()
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setContent(html)
    // The server's styles apply before any script runs.
    expect(await styleOf(page, 'menu-trigger', 'borderTopColor')).toBe(palette.line)
    expect(await styleOf(page, 'switch', 'backgroundColor')).toBe(palette.line)
    await page.evaluate(() => {
      Object.assign(globalThis, {
        serverTrigger: document.querySelector('[data-testid="menu-trigger"]'),
      })
    })
    await page.addScriptTag({ content: fixtureScript })
    await page.waitForSelector('#root[data-live]')
    return page
  }

  test('the client adopts the server stylesheet and its elements', async () => {
    const page = await hydratedPage()
    await driveSwitchAndCollapsible(page)
    expect(await page.$$eval('style[data-pleat]', elements => elements.length)).toBe(1)
    expect(await ruleCopies(page, triggerBorderClass)).toBe(1)
    expect(
      await page.evaluate(
        () =>
          (globalThis as unknown as { serverTrigger: Element }).serverTrigger ===
          document.querySelector('[data-testid="menu-trigger"]'),
      ),
    ).toBe(true)
    await page.close()
  })

  test('a hydrated Menu applies its state styles as the keyboard drives it', async () => {
    const page = await hydratedPage()
    await driveMenu(page)
    expect(await ruleCopies(page, triggerBorderClass)).toBe(1)
    await page.close()
  })
})
