import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite'

import { DevToolsVite } from '@effect/ui-devtools/node'
import { plugin as effectUi } from '@effect/ui/html/HtmlServerVite'

const SOURCE_CONDITION = '@pleat/source'

export default defineConfig({
  plugins: [
    // NOTE: renders every page through the server entry in dev, and in a build
    // prerenders the paths it exports. `/404` answers 404, so it becomes `404.html`.
    effectUi({ entry: '/src/entry.server.ts', serverOutDir: 'dist/server' }),
    // NOTE: the DevTools MCP server, on loopback, in `vite dev` only.
    DevToolsVite.plugin({ dispatch: true }),
  ],
  build: { outDir: 'dist/client' },
  resolve: { conditions: [SOURCE_CONDITION, ...defaultClientConditions] },
  ssr: { resolve: { conditions: [SOURCE_CONDITION, ...defaultServerConditions] } },
})
