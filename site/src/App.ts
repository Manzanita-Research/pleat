import { Schema } from 'effect'

import { Head, Router, UiSchema } from '@effect/ui'
import { Html, HtmlHead } from '@effect/ui/html'

import { FONT_URLS } from './design.ts'
import { AppRoute } from './route.ts'
import { AlgebraPage } from './view/algebra.ts'
import { ContrastPage } from './view/contrast.ts'
import { GenerativePage } from './view/generative.ts'
import { GuidePage } from './view/guide.ts'
import { HomePage } from './view/home.ts'
import { Layout } from './view/layout.ts'
import { NotFoundPage } from './view/notFound.ts'
import { ReferencePage } from './view/reference.ts'
import { ThemingPage } from './view/theming.ts'
import { UiKitPage } from './view/uiKit.ts'

// MODEL

/** The color theme a reader picked in the header. `System` follows the OS. */
export const ThemeChoice = Schema.Literals(['System', 'Light', 'Dark'])
/** The color theme a reader picked in the header. */
export type ThemeChoice = typeof ThemeChoice.Type

/** What the shell around every page holds: the route, the theme, and the small-screen
 *  menu. Each page with state of its own is a component below it. */
export const AppModel = Schema.Struct({
  route: AppRoute,
  theme: ThemeChoice,
  isMenuOpen: Schema.Boolean,
})
/** What the shell around every page holds. */
export type AppModel = typeof AppModel.Type

// MESSAGE

/** What happens in the shell. */
export const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  ClickedTheme: { theme: ThemeChoice },
  ClickedMenuToggle: {},
})
/** What happens in the shell. */
export type AppMessage = typeof AppMessage.Type

// HEAD

const TITLE_SUFFIX = 'Pleat'

const routeTitle = (route: AppRoute): string =>
  AppRoute.match(route, {
    Home: () => 'Pleat | Algebraic styles for Effect UI',
    Guide: () => `Guide | ${TITLE_SUFFIX}`,
    Algebra: () => `The algebra | ${TITLE_SUFFIX}`,
    Generative: () => `Generative interfaces | ${TITLE_SUFFIX}`,
    Theming: () => `Theming | ${TITLE_SUFFIX}`,
    UiKit: () => `Effect UI Kit | ${TITLE_SUFFIX}`,
    Contrast: () => `Contrast | ${TITLE_SUFFIX}`,
    Reference: () => `Reference | ${TITLE_SUFFIX}`,
    NotFound: () => `Not found | ${TITLE_SUFFIX}`,
  })

const ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Crect width='20' height='20' rx='4' fill='%232f45c9'/%3E%3Cpath d='M3 15 6.5 5.5 10 15l3.5-9.5L17 15' fill='none' stroke='%23f7f3ec' stroke-width='1.9' stroke-linejoin='round' stroke-linecap='round'/%3E%3C/svg%3E"

// APP

/** The docs site: the shell, and the page the route picks. */
export const App = Html.component({
  name: 'App',
  props: Schema.Struct({ route: AppRoute }),
  model: AppModel,
  message: AppMessage,
}).make({
  init: $ => ({ route: $.props.route, theme: 'System', isMenuOpen: false }),
  update: {
    ChangedRoute: ($, { route }) => $.evolve({ route, isMenuOpen: false }),
    ClickedTheme: ($, { theme }) => $.evolve({ theme }),
    ClickedMenuToggle: $ => $.evolve({ isMenuOpen: !$.model.isMenuOpen }),
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, route =>
      AppMessage.ChangedRoute({ route }),
    ),
  ],
  head: ({ model }) => [
    Head.title(routeTitle(model.route)),
    HtmlHead.lang('en'),
    HtmlHead.link({ rel: 'icon', href: ICON }),
    HtmlHead.meta({
      name: 'description',
      content:
        'Algebraic, typed styles for Effect UI and Effect v4. Every rule compiled before the first render.',
    }),
    HtmlHead.meta({ name: 'color-scheme', content: 'light dark' }),
    ...FONT_URLS.map(url =>
      HtmlHead.link({
        rel: 'preload',
        href: url,
        as: 'font',
        type: 'font/woff2',
        crossorigin: '',
      }),
    ),
  ],
  view: (h, model) =>
    Layout(h, {
      model,
      onClickedTheme: theme => AppMessage.ClickedTheme({ theme }),
      onClickedMenuToggle: AppMessage.ClickedMenuToggle(),
      // NOTE: each page is keyed by its path, so a page with state starts fresh when
      // a reader comes back to it, as a new page load would.
      content: AppRoute.match(model.route, {
        Home: route => HomePage(h, { key: AppRoute.printPath(route) }),
        Guide: () => GuidePage(h),
        Algebra: () => AlgebraPage(h),
        Generative: route => GenerativePage(h, { key: AppRoute.printPath(route) }),
        Theming: route => ThemingPage(h, { key: AppRoute.printPath(route) }),
        UiKit: () => UiKitPage(h),
        Contrast: route => ContrastPage(h, { key: AppRoute.printPath(route) }),
        Reference: () => ReferencePage(h),
        NotFound: () => NotFoundPage(h),
      }),
    }),
})
