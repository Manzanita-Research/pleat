import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { type Server, createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Browser, Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { launch } from './chromium.ts'

// The claim under test: the docs site, as built, works in a browser. Each prerendered page
// hydrates without an error, keeps the one sheet the server sent, and answers a reader's
// clicks and keys; a link moves between pages without a reload. The kit page's parts change
// their computed styles when their state changes, and the theming page's shape workbench
// rebinds its theme when a reader picks another light. The grid page's overlay shows on the
// G key and hides from its button. Run `pnpm site:build` first.

const CLIENT = fileURLToPath(new URL('../../site/dist/client', import.meta.url))
const SCREENSHOTS = fileURLToPath(new URL('./screenshots', import.meta.url))

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

/** The file Cloudflare's asset layer would serve for a path: the file itself, the page with
 *  that name, or `404.html`. */
const resolveAsset = (pathname: string): Readonly<{ file: string; status: number }> => {
  const path = normalize(decodeURIComponent(pathname)).replace(/\/+$/, '')
  const candidates = path === '' ? ['index.html'] : [path, `${path}.html`]
  for (const candidate of candidates) {
    const file = join(CLIENT, candidate)
    if (file.startsWith(CLIENT) && extname(file) !== '' && existsSync(file)) {
      return { file, status: 200 }
    }
  }
  return { file: join(CLIENT, '404.html'), status: 404 }
}

let browser: Browser
let server: Server
let origin = ''

beforeAll(async () => {
  if (!existsSync(join(CLIENT, 'index.html'))) {
    throw new Error('The docs site is not built. Run `pnpm site:build` first.')
  }
  server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')
    const { file, status } = resolveAsset(pathname)
    readFile(file).then(
      body => {
        response.writeHead(status, {
          'content-type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
        })
        response.end(body)
      },
      () => {
        response.writeHead(500)
        response.end()
      },
    )
  })
  await new Promise<void>(resolve => {
    server.listen(0, '127.0.0.1', resolve)
  })
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  await mkdir(SCREENSHOTS, { recursive: true })
  browser = await launch()
})

afterAll(async () => {
  await browser?.close()
  await new Promise<void>(resolve => {
    server?.close(() => resolve())
  })
})

type Visit = Readonly<{ page: Page; problems: Array<string> }>

/** Opens a page and records every uncaught error, console error, and failed request. */
const visit = async (
  path: string,
  colorScheme: 'light' | 'dark' = 'light',
): Promise<Visit> => {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    colorScheme,
  })
  const problems: Array<string> = []
  page.on('pageerror', error => problems.push(`uncaught: ${error.message}`))
  page.on('console', message => {
    if (message.type() === 'error') {
      problems.push(`console: ${message.text()}`)
    }
  })
  page.on('requestfailed', request => problems.push(`failed: ${request.url()}`))
  await page.goto(`${origin}${path}`, { waitUntil: 'load' })
  return { page, problems }
}

const DARK_THEME = 'button[aria-label="Dark theme"]'

/** Waits until the page answers a click, which it only does once hydrated. Picking the dark
 *  theme twice is the same as picking it once, so the click can repeat until it lands. */
const hydrate = async (page: Page): Promise<void> => {
  await expect
    .poll(
      async () => {
        await page.click(DARK_THEME)
        return page.getAttribute('[data-theme]', 'data-theme')
      },
      { timeout: 15_000 },
    )
    .toBe('Dark')
}

const screenshot = (page: Page, name: string): Promise<Buffer> =>
  page.screenshot({ path: join(SCREENSHOTS, `${name}.png`), fullPage: true })

/** The text color the page's shell resolves to, which every theme sets through a token. */
const textColor = (page: Page): Promise<string> =>
  page.$eval('[data-theme]', element => getComputedStyle(element).color)

/** Chrome reports the 404 status of the not-found page's own document as a console error. */
const isExpected = (problem: string, status: number): boolean =>
  status === 404 && problem.includes('status of 404')

const PAGES = [
  {
    path: '/',
    name: 'home',
    title: 'Pleat | Algebraic styles for Effect UI',
    status: 200,
  },
  { path: '/guide', name: 'guide', title: 'Guide | Pleat', status: 200 },
  { path: '/algebra', name: 'algebra', title: 'The algebra | Pleat', status: 200 },
  { path: '/theming', name: 'theming', title: 'Theming | Pleat', status: 200 },
  { path: '/grid', name: 'grid', title: 'The grid | Pleat', status: 200 },
  {
    path: '/generative',
    name: 'generative',
    title: 'Generative interfaces | Pleat',
    status: 200,
  },
  { path: '/ui-kit', name: 'ui-kit', title: 'Effect UI Kit | Pleat', status: 200 },
  { path: '/reference', name: 'reference', title: 'Reference | Pleat', status: 200 },
  { path: '/no-such-page', name: 'not-found', title: 'Not found | Pleat', status: 404 },
] as const

describe('every page hydrates', () => {
  test.each(PAGES)('$path', async ({ path, name, title, status }) => {
    const { page, problems } = await visit(path)
    try {
      expect(await page.title()).toBe(title)
      const serverHeading = await page.textContent('h1')
      const lightText = await textColor(page)
      await screenshot(page, `${name}-light`)

      await hydrate(page)

      // Hydration kept the server's page: same heading, and still exactly one sheet.
      expect(await page.textContent('h1')).toBe(serverHeading)
      expect(await page.$$eval('style[data-pleat]', sheets => sheets.length)).toBe(1)
      // The dark theme is a token theme at an attribute, so the text color changes with it.
      await expect.poll(() => textColor(page)).not.toBe(lightText)
      await screenshot(page, `${name}-dark`)
      expect(problems.filter(problem => !isExpected(problem, status))).toEqual([])
    } finally {
      await page.close()
    }
  })
})

describe('the shell', () => {
  test('a link moves between pages without a reload', async () => {
    const { page, problems } = await visit('/')
    try {
      await hydrate(page)
      await page.evaluate(() => {
        document.documentElement.setAttribute('data-same-document', '')
      })

      await page.locator('a[href="/ui-kit"]:visible').first().click()
      await expect.poll(() => page.title()).toBe('Effect UI Kit | Pleat')
      expect(new URL(page.url()).pathname).toBe('/ui-kit')
      // A reload would have dropped the mark and the theme the reader picked.
      expect(await page.$('html[data-same-document]')).not.toBeNull()
      expect(await page.getAttribute('[data-theme]', 'data-theme')).toBe('Dark')
      // The rules the new page needs were inserted into the same sheet.
      expect(await page.$$eval('style[data-pleat]', sheets => sheets.length)).toBe(1)
      await page.waitForSelector('[data-demo="menu"] button')

      await page.goBack()
      await expect.poll(() => page.title()).toBe('Pleat | Algebraic styles for Effect UI')
      expect(await page.$('html[data-same-document]')).not.toBeNull()
      expect(problems).toEqual([])
    } finally {
      await page.close()
    }
  })

  test('the recipe playground restyles its button', async () => {
    const { page, problems } = await visit('/')
    try {
      await hydrate(page)
      const quiet = page.locator('[role="group"][aria-label="tone"] button', {
        hasText: 'Quiet',
      })
      expect(await quiet.getAttribute('aria-pressed')).toBe('false')
      await quiet.click()
      await expect.poll(() => quiet.getAttribute('aria-pressed')).toBe('true')
      expect(problems).toEqual([])
    } finally {
      await page.close()
    }
  })
})

describe('the kit page', () => {
  test('a Switch turns on, and its track and thumb follow', async () => {
    const { page, problems } = await visit('/ui-kit')
    try {
      await hydrate(page)
      const mentions = '[data-demo="switch"] [role="switch"] >> nth=1'
      const track = page.locator(mentions)
      const thumb = track.locator('span').first()
      const trackColor = () =>
        track.evaluate(element => getComputedStyle(element).backgroundColor)
      const thumbShift = () =>
        thumb.evaluate(element => getComputedStyle(element).translate)

      expect(await track.getAttribute('aria-checked')).toBe('false')
      const offColor = await trackColor()
      const offShift = await thumbShift()

      await track.click()
      await expect.poll(() => track.getAttribute('aria-checked')).toBe('true')
      // When.checked on the track, and When.within(track, When.checked) on the thumb.
      await expect.poll(trackColor).not.toBe(offColor)
      await expect.poll(thumbShift).not.toBe(offShift)

      // The third switch is disabled: a click changes nothing.
      const billing = page.locator('[data-demo="switch"] [role="switch"] >> nth=2')
      await billing.click({ force: true })
      expect(await billing.getAttribute('aria-checked')).toBe('true')
      expect(problems).toEqual([])
    } finally {
      await page.close()
    }
  })

  test('a Menu opens, highlights, picks, and closes', async () => {
    const { page, problems } = await visit('/ui-kit')
    try {
      await hydrate(page)
      const demo = page.locator('[data-demo="menu"]')
      const trigger = demo.locator('button', { hasText: 'Actions' })
      const items = page.locator('[role="menuitem"]')

      const popup = page.locator('[role="menu"]')
      const popupStyle = (property: 'opacity' | 'transitionDuration') =>
        popup.evaluate((element, name) => getComputedStyle(element)[name], property)

      // Enter on the trigger opens the Menu from the keyboard. The kit marks that
      // `data-instant`, and When.instant outranks the popup's transition.
      await trigger.focus()
      await page.keyboard.press('Enter')
      await page.waitForSelector('[role="menu"][data-open][data-instant]')
      expect(await popupStyle('transitionDuration')).toBe('0s')
      await page.keyboard.press('Escape')
      await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('false')
      await expect.poll(() => page.locator('[role="menu"][data-open]').count()).toBe(0)

      await trigger.focus()
      await page.keyboard.press('ArrowDown')
      await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true')
      await page.waitForSelector('[role="menu"][data-open]')
      await page.waitForSelector('[role="menuitem"][data-highlighted]')
      // The popup enters from When.starting and settles fully opaque.
      await expect.poll(() => popupStyle('opacity'), { timeout: 5000 }).toBe('1')

      // When.highlighted gives one item, and only that one, its background.
      const backgrounds = await items.evaluateAll(elements =>
        elements.map(element => ({
          isHighlighted: element.hasAttribute('data-highlighted'),
          background: getComputedStyle(element).backgroundColor,
        })),
      )
      const highlighted = backgrounds.filter(item => item.isHighlighted)
      const resting = backgrounds.filter(item => !item.isHighlighted)
      expect(highlighted).toHaveLength(1)
      expect(resting.length).toBeGreaterThan(0)
      for (const item of resting) {
        expect(item.background).not.toBe(highlighted[0]?.background)
      }
      await screenshot(page, 'ui-kit-menu-open')

      await page.keyboard.press('Enter')
      await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('false')
      await expect.poll(() => demo.textContent()).toMatch(/Last chose \w+\./)
      expect(problems).toEqual([])
    } finally {
      await page.close()
    }
  })

  test('a Collapsible opens its panel', async () => {
    const { page, problems } = await visit('/ui-kit')
    try {
      await hydrate(page)
      const closed = page.locator(
        '[data-demo="collapsible"] button[aria-expanded="false"]',
      )
      const closedBefore = await closed.count()
      expect(closedBefore).toBeGreaterThan(0)
      await closed.first().click()
      await expect.poll(() => closed.count()).toBe(closedBefore - 1)
      await page.waitForSelector('[data-demo="collapsible"] button[data-panel-open]')
      expect(problems).toEqual([])
    } finally {
      await page.close()
    }
  })
})

describe('the theming page', () => {
  test('a light preset rebinds the shape workbench', async () => {
    const { page, problems } = await visit('/theming')
    try {
      await hydrate(page)
      const workbench = page.locator('[data-demo="shapes"]')
      const specimen = workbench.locator('[data-testid="shape-specimen"]')
      const presets = workbench.locator('[role="group"][aria-label="Example lights"]')
      const night = presets.locator('button', { hasText: 'Night' })
      const ground = () =>
        specimen.evaluate(element => getComputedStyle(element).backgroundColor)

      // The workbench starts on Paper, whose ground is #f9f5eb.
      await page.locator('#shapes').scrollIntoViewIfNeeded()
      await workbench.scrollIntoViewIfNeeded()
      expect(await night.getAttribute('aria-pressed')).toBe('false')
      expect(await ground()).toBe('rgb(249, 245, 235)')
      await workbench.screenshot({ path: join(SCREENSHOTS, 'theming-shapes-paper.png') })

      // Night's ground is #19161d, bound to the specimen with Theme.bindings.
      await night.click()
      await expect.poll(() => night.getAttribute('aria-pressed')).toBe('true')
      await expect.poll(ground).toBe('rgb(25, 22, 29)')
      await workbench.screenshot({ path: join(SCREENSHOTS, 'theming-shapes-night.png') })
      expect(problems).toEqual([])
    } finally {
      await page.close()
    }
  })
})

describe('the grid page', () => {
  test('the G key shows the overlay, and the button hides it', async () => {
    const { page, problems } = await visit('/grid')
    try {
      await hydrate(page)
      const overlay = page.locator('[data-demo="grid"] [data-testid="grid-overlay"]')
      const toggle = page.locator('[data-testid="grid-toggle"]')
      const display = () => overlay.evaluate(element => getComputedStyle(element).display)

      const demo = page.locator('[data-demo="grid"]')

      expect(await display()).toBe('none')
      expect(await toggle.getAttribute('aria-pressed')).toBe('false')
      await demo.screenshot({ path: join(SCREENSHOTS, 'grid-field.png') })

      // G outside a text field: focus is on the theme button `hydrate` clicked.
      await page.keyboard.press('g')
      await expect.poll(display).not.toBe('none')
      expect(await toggle.getAttribute('aria-pressed')).toBe('true')
      await demo.screenshot({ path: join(SCREENSHOTS, 'grid-overlay.png') })

      await toggle.click()
      await expect.poll(display).toBe('none')
      expect(await toggle.getAttribute('aria-pressed')).toBe('false')

      // A phone: the field drops to its 28-unit half.
      await page.setViewportSize({ width: 393, height: 852 })
      await toggle.click()
      await expect.poll(display).not.toBe('none')
      await demo.screenshot({ path: join(SCREENSHOTS, 'grid-half.png') })
      expect(problems).toEqual([])
    } finally {
      await page.close()
    }
  })
})
