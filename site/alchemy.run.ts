import * as Alchemy from 'alchemy'
import * as Effect from 'effect/Effect'
import { fileURLToPath } from 'node:url'

import * as Cloudflare from '@alchemy.run/cloudflare'

// The build prerenders every page, `404.html` included, into `dist/client`, so the docs
// deploy as an assets-only Worker: no script, and Cloudflare's asset layer serves each request.
const SITE_ROOT = fileURLToPath(new URL('.', import.meta.url))

/** The docs site, built by its own build script and deployed as static assets. StaticSite
 *  migrates the earlier `Docs/Worker` state to `Docs` itself. */
export const Docs = Cloudflare.Website.StaticSite('Docs', {
  name: 'pleat-docs',
  domain: 'pleat.manzanita.dev',
  cwd: SITE_ROOT,
  command: 'pnpm build',
  outdir: 'dist/client',
  memo: {
    include: [
      'src/**',
      'scripts/**',
      'public/**',
      'index.html',
      'vite.config.ts',
      'tsconfig.json',
      'package.json',
      '../package.json',
      '../pnpm-workspace.yaml',
      '../tsconfig.base.json',
      // The site builds the workspace packages from source, so their edits rebuild it.
      '../packages/core/src/**',
      '../packages/core/package.json',
      '../packages/ui/src/**',
      '../packages/ui/package.json',
      '../packages/store/src/**',
      '../packages/store/package.json',
    ],
    lockfile: true,
  },
  assets: {
    notFoundHandling: '404-page',
    htmlHandling: 'auto-trailing-slash',
  },
})

export default Alchemy.Stack(
  'Pleat',
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const docs = yield* Docs
    return { url: docs.url }
  }),
)
