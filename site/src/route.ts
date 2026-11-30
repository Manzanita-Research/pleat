import { Route } from '@effect/ui'

/** The docs pages, one route each. Any other path is `NotFound`. */
export const AppRoute = Route.union({
  Home: Route.make('/'),
  Guide: Route.make('/guide'),
  Algebra: Route.make('/algebra'),
  Generative: Route.make('/generative'),
  Theming: Route.make('/theming'),
  UiKit: Route.make('/ui-kit'),
  Contrast: Route.make('/contrast'),
  Reference: Route.make('/reference'),
  NotFound: Route.make('/*'),
})
/** A docs route. */
export type AppRoute = typeof AppRoute.Type

/** The tag of a docs route. */
export type PageTag = AppRoute['_tag']

/** The link to a page. Call it in a view, so it prints under the Router's base. */
export const pageHref = (tag: Exclude<PageTag, 'NotFound'>): string => {
  switch (tag) {
    case 'Home':
      return AppRoute.Home.href()
    case 'Guide':
      return AppRoute.Guide.href()
    case 'Algebra':
      return AppRoute.Algebra.href()
    case 'Generative':
      return AppRoute.Generative.href()
    case 'Theming':
      return AppRoute.Theming.href()
    case 'UiKit':
      return AppRoute.UiKit.href()
    case 'Contrast':
      return AppRoute.Contrast.href()
    case 'Reference':
      return AppRoute.Reference.href()
  }
}

/** The path the not-found page is prerendered from. Its 404 becomes `404.html`. */
export const NOT_FOUND_PATH = '/404'

/** Every path the build prerenders. */
export const PATHS: ReadonlyArray<string> = [
  '/',
  '/guide',
  '/algebra',
  '/generative',
  '/theming',
  '/ui-kit',
  '/contrast',
  '/reference',
  NOT_FOUND_PATH,
]
