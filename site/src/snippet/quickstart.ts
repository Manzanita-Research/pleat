import type { Html } from '@effect/ui/html'
import { Recipe, Style, When } from '@pleat/core'
import { css } from '@pleat/ui'

const card = Style.make({
  display: 'grid',
  gap: 12,
  padding: 20,
  borderRadius: 12,
}).pipe(
  Style.when(When.hover, {
    boxShadow: '0 8px 24px -12px rgb(0 0 0 / 0.3)',
  }),
)

const badge = Recipe.make({
  variants: {
    status: {
      Draft: { color: 'oklch(50% 0.02 60)' },
      Live: { color: 'oklch(48% 0.12 150)' },
    },
  },
})

type Post = Readonly<{ title: string; status: 'Draft' | 'Live' }>

export const PostCard = <M>(h: Html.H<M>, post: Post) =>
  h.article
    .pipe(css(card))
    .children(
      h.h2(post.title),
      h.span
        .pipe(css(badge({ status: post.status })))
        .children(post.status),
    )
