import type { View } from '@effect/ui'
import type { Html } from '@effect/ui/html'
import { Style, When } from '@pleat/core'
import { css } from '@pleat/ui'

import * as Design from '../design.ts'

const { color, space, text, radius } = Design.tokens

const INLINE = /(`[^`]+`|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g

/** Text with `code`, [links](/path), and **bold**. */
export const Rich = <M>(
  h: Html.H<M>,
  text: string,
): ReadonlyArray<View.Content<M> | string> =>
  text.split(INLINE).flatMap((part): ReadonlyArray<View.Content<M> | string> => {
    if (part === '') {
      return []
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return [h.code.pipe(css(Design.inlineCode)).children(part.slice(1, -1))]
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return [h.strong(part.slice(2, -2))]
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    if (link !== null) {
      const [, label = '', href = ''] = link
      return [h.a.attr('href', href).pipe(css(Design.link)).children(label)]
    }
    return [part]
  })

/** A paragraph of body text, with `Rich` markup. */
export const Paragraph = <M>(h: Html.H<M>, text: string) =>
  h.p.pipe(css(Design.body)).children(Rich(h, text))

/** A bulleted list, each item with `Rich` markup. */
export const Bullets = <M>(h: Html.H<M>, items: ReadonlyArray<string>) =>
  h.ul
    .pipe(css(Design.list))
    .children(items.map(item => h.li.pipe(css(Design.listItem)).children(Rich(h, item))))

// NOTE: sections are separated by hairlines rather than boxes, and the
// heading sits a little closer to its own text than to the rule above it.
const sectionStyle = Style.merge(
  Design.prose,
  Style.make({
    scrollMarginTop: '6rem',
    paddingBlockStart: space[6],
    borderTop: `1px solid ${color.line}`,
  }),
)

const sectionHeading = Style.merge(
  Design.heading,
  Style.make({ marginBlockEnd: space[1] }),
)

const anchor = Style.make({
  color: 'inherit',
  textDecoration: 'none',
  borderRadius: radius.sm,
}).pipe(
  Style.merge(Design.focusRing),
  Style.when(When.after, {
    content: '"§"',
    marginInlineStart: '0.35em',
    fontSize: '0.6em',
    verticalAlign: '0.25em',
    color: color.accent,
    opacity: 0,
  }),
  Style.when(When.all(When.hover, When.after), { opacity: 1 }),
  Style.when(When.all(When.focusVisible, When.after), { opacity: 1 }),
)

/** A page section with a linked heading. Its id is the anchor `OnThisPage` points at. */
export const Section = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  id: string,
  title: string,
  children: C,
) =>
  h.section
    .id(id)
    .pipe(css(sectionStyle))
    .children(
      h.h2
        .pipe(css(sectionHeading))
        .children(h.a.attr('href', `#${id}`).pipe(css(anchor)).children(title)),
      children,
    )

/** A titled group inside a section. */
export const Subsection = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  title: string,
  children: C,
) =>
  h.div
    .pipe(css(Design.stack(space[3])))
    .children(h.h3.pipe(css(Design.subheading)).children(title), children)

const RAIL_WIDTH = '12rem'

const rail = Style.make({ display: 'none' }).pipe(
  Style.when(When.minWidth('86rem'), {
    display: 'flex',
    flexDirection: 'column',
    gap: space[3],
    position: 'fixed',
    top: '8.25rem',
    insetInlineEnd: 'max(2rem, calc(50% - 40rem))',
    width: RAIL_WIDTH,
    maxHeight: 'calc(100vh - 10rem)',
    overflowY: 'auto',
  }),
)

const railList = Style.make({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  borderInlineStart: `1px solid ${color.line}`,
})

const railLink = Style.make({
  display: 'block',
  paddingBlock: '0.3125rem',
  paddingInlineStart: space[3],
  marginInlineStart: -1,
  borderInlineStart: '1px solid transparent',
  fontSize: text.sm,
  lineHeight: 1.4,
  color: color.muted,
  textDecoration: 'none',
}).pipe(
  Style.merge(Design.focusRing),
  Style.when(When.hover, {
    color: color.ink,
    borderInlineStartColor: color.accent,
  }),
)

/** An "On this page" list of a page's sections, shown in a rail beside the article on wide
 *  screens. Pass the same ids and titles as the page's `Section` calls. */
export const OnThisPage = <M>(
  h: Html.H<M>,
  entries: ReadonlyArray<readonly [id: string, title: string]>,
) =>
  h.nav
    .attr('aria-label', 'On this page')
    .pipe(css(rail))
    .children(
      h.span.pipe(css(Design.eyebrow)).children('On this page'),
      h.ul
        .pipe(css(railList))
        .children(
          entries.map(([id, title]) =>
            h.li(h.a.attr('href', `#${id}`).pipe(css(railLink)).children(title)),
          ),
        ),
    )
