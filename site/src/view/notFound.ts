import type { Html } from '@effect/ui/html'
import { Style } from '@pleat/core'
import { css } from '@pleat/ui'

import * as Design from '../design.ts'
import { pageHref } from '../route.ts'
import { Pleats } from './pleat.ts'

const { space } = Design.tokens

// STYLES

const notFound = Style.make({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: space[5],
  maxWidth: '40rem',
  marginInline: 'auto',
  textAlign: 'center',
})

const folds = Style.make({ width: 'min(100%, 28rem)' })

const lede = Style.merge(Design.lede, Style.make({ marginInline: 'auto' }))

const actions = Style.merge(
  Design.row(space[4]),
  Style.make({ justifyContent: 'center' }),
)

// VIEW

// NOTE: one prerendered 404.html answers every missing path, so the page
// must not depend on the path or hydration would disagree with it.
/** The page for any path that isn't a docs page. It is served with status 404. */
export const NotFoundPage = <M>(h: Html.H<M>) =>
  h.article.pipe(css(notFound)).children(
    h.div.pipe(css(folds)).children(Pleats(h, 'Small')),
    h.span.pipe(css(Design.eyebrow)).children('404 · Not found'),
    h.h1.pipe(css(Design.display)).children('Nothing is folded here'),
    h.p.pipe(css(lede)).children('There is no page at this address. It may have moved.'),
    h.div.pipe(css(actions)).children(
      h.a
        .attr('href', pageHref('Home'))
        .pipe(css(Design.button({ tone: 'Primary' })))
        .children('Go home'),
      h.a
        .attr('href', pageHref('Guide'))
        .pipe(css(Design.link))
        .children('Read the guide'),
    ),
  )
