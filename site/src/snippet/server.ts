import { document } from 'virtual:@effect/ui/document'

import * as HtmlServerHttp from '@effect/ui/html/HtmlServerHttp'
import { withPleat } from '@pleat/ui/server'

import { App, AppRoute, PATHS } from './main.ts'

// Each page gets a <style data-pleat> with the rules it uses. The
// browser inserts any others the first time a view uses them.
export default HtmlServerHttp.layerHttp(App, {
  routes: AppRoute,
  document: withPleat(document),
})

// Effect UI's Vite plugin prerenders these paths at build time.
export const prerender: ReadonlyArray<string> = PATHS
