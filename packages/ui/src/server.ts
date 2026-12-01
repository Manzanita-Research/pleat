/** Server rendering and prerendering with Pleat styles.
 *
 *  ```ts
 *  // src/entry.server.ts
 *  import { HtmlServerHttp } from '@effect/ui/html'
 *  import { document } from 'virtual:@effect/ui/document'
 *  import { withPleat } from '@pleat/ui/server'
 *
 *  export default HtmlServerHttp.layerHttp(App, {
 *    routes: AppRoute,
 *    document: withPleat(document),
 *  })
 *  ```
 *
 *  @packageDocumentation */

import { Sheet } from '@pleat/core'

/** The fields of Effect UI's `HtmlServer.Rendered` that {@link withPleat} reads. */
export type RenderedPage = Readonly<{
  /** The page's markup. */
  html: string
  /** The tags the page's components put in the head. */
  head: string
}>

/** Options for {@link withPleat}. */
export type DocumentOptions = Readonly<{
  /** Put only the rules a page uses in its `<style>`, instead of every rule. Defaults to
   *  `true`: each page ships the CSS it needs inline, and the browser inserts the rest as
   *  views use it. */
  isCritical?: boolean
  /** A Content Security Policy nonce for the `<style>` element. */
  nonce?: string
}>

/** The `<style data-pleat>` element for a rendered page, for documents built by hand. Put
 *  it before every other stylesheet, so Pleat's cascade layer order comes first. */
export const styleTag = (
  rendered: Pick<RenderedPage, 'html'>,
  options: DocumentOptions = {},
): string =>
  Sheet.styleTag(
    options.isCritical === false ? undefined : rendered.html,
    options.nonce === undefined ? {} : { nonce: options.nonce },
  )

// NOTE: a browser looks for `<meta charset>` in a page's first 1024 bytes, so the style
// goes after one that comes before the head's stylesheets. Vite's dev server puts its
// client script ahead of it.
const HEAD_START =
  /<head(?=[\s/>])[^>]*>(?:(?:(?!<link|<style|<\/head)[\s\S])*?<meta\s[^>]*charset\s*=[^>]*>)?/i

/** Wraps an Effect UI `document` function so every page's head opens with Pleat's
 *  `<style data-pleat>`, ahead of the head tags its components set and the app's
 *  stylesheets. Pass the result wherever `document` goes: `HtmlServerHttp.layerHttp`, and
 *  with it `HtmlServerVite`'s dev server and prerendered pages.
 *
 *  The client adopts that element when it hydrates; see `Sheet.mount`. */
export const withPleat =
  <Rendered extends RenderedPage>(
    document: (rendered: Rendered) => string,
    options: DocumentOptions = {},
  ): ((rendered: Rendered) => string) =>
  rendered => {
    const style = styleTag(rendered, options)
    const page = document(rendered)
    const match = HEAD_START.exec(page)
    if (match === null) {
      return document({ ...rendered, head: `${style}${rendered.head}` })
    }
    const at = match.index + match[0].length
    return `${page.slice(0, at)}${style}${page.slice(at)}`
  }
