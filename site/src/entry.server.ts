import { document } from 'virtual:@effect/ui/document'

import * as HtmlServerHttp from '@effect/ui/html/HtmlServerHttp'
import { withPleat } from '@pleat/ui/server'

import { App } from './App.ts'
import { AppRoute, PATHS } from './route.ts'

/** Serves every docs page, with its Pleat rules in `<style data-pleat>`. An unknown path,
 *  `/404` included, renders the not-found page with HTTP 404. */
export default HtmlServerHttp.layerHttp(App, {
  routes: AppRoute,
  document: withPleat(document),
})

/** The docs pages and the not-found document generated during the build. */
export const prerender: ReadonlyArray<string> = PATHS
