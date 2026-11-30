import { Effect, Layer } from 'effect'

import { Router } from '@effect/ui'
import { DevTools } from '@effect/ui-devtools'
import { BrowserRouter, HtmlHydrate } from '@effect/ui/html'
import { layer as pleat } from '@pleat/ui'

import { App } from './App.ts'
import { AppRoute } from './route.ts'

const root = document.getElementById('root')
const state = document.getElementById('state')

if (root === null || state?.textContent == null) {
  throw new Error('The page has no #root or no #state to hydrate from.')
}

// NOTE: DevTools ships in production too, as the site's demo of Effect UI. It starts as a
// launcher button in the corner; open it to see every message the page handles.
const Main = HtmlHydrate.hydrate(
  App,
  Router.props(AppRoute),
  root,
  JSON.parse(state.textContent),
).pipe(
  Layer.provide([BrowserRouter.layer({ routes: AppRoute }), DevTools.layer(), pleat]),
)

Effect.runFork(Layer.launch(Main))
