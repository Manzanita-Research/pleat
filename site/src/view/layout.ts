import type { View } from '@effect/ui'
import type { Html } from '@effect/ui/html'
import { Style, When } from '@pleat/core'
import { css } from '@pleat/ui'

import type { AppModel, ThemeChoice } from '../App.ts'
import * as Design from '../design.ts'
import { type PageTag, pageHref } from '../route.ts'

const { color, font, radius, space, text } = Design.tokens

/** The Pleat repository on GitHub. */
export const REPOSITORY_URL = 'https://github.com/Manzanita-Research/pleat'

const HEADER_HEIGHT = '3.75rem'

const wide = When.minWidth('64rem')
const showTopNav = When.minWidth('60rem')

// STYLES

const skipLink = Style.make({
  position: 'absolute',
  insetInlineStart: space[3],
  top: space[2],
  zIndex: 30,
  paddingBlock: space[2],
  paddingInline: space[3],
  borderRadius: radius.md,
  backgroundColor: color.ink,
  color: color.canvas,
  fontSize: text.sm,
  textDecoration: 'none',
  transform: 'translateY(-200%)',
}).pipe(Style.when(When.focus, { transform: 'none' }))

const header = Style.make({
  position: 'sticky',
  top: 0,
  zIndex: 20,
  backgroundColor: color.canvas,
  borderBottom: `1px solid ${color.line}`,
})

const headerInner = Style.merge(
  Design.container,
  Style.make({
    height: HEADER_HEIGHT,
    display: 'flex',
    alignItems: 'center',
    gap: space[5],
  }),
)

const wordmark = Style.make({
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[2],
  textDecoration: 'none',
  fontFamily: font.outline,
  fontSize: '1.625rem',
  lineHeight: 1,
  borderRadius: radius.sm,
}).pipe(Style.merge(Design.focusRing))

const markStyle = Style.make({
  width: 22,
  height: 22,
  color: color.accent,
  flexShrink: 0,
})

const topNav = Style.make({
  display: 'none',
  alignItems: 'center',
  gap: space[1],
  marginInlineStart: 'auto',
}).pipe(Style.when(showTopNav, { display: 'flex' }))

const topLink = Style.make({
  position: 'relative',
  paddingBlock: space[2],
  paddingInline: space[3],
  borderRadius: radius.md,
  textDecoration: 'none',
  fontSize: text.sm,
  color: color.muted,
}).pipe(
  Style.merge(Design.focusRing),
  Style.when(When.hover, { color: color.ink }),
  Style.when(When.current, { color: color.ink }),
  Style.when(When.all(When.current, When.after), {
    content: '""',
    position: 'absolute',
    insetInline: space[3],
    bottom: 3,
    height: 1.5,
    backgroundColor: color.accent,
  }),
)

const headerTools = Style.make({
  display: 'flex',
  alignItems: 'center',
  gap: space[3],
  marginInlineStart: 'auto',
}).pipe(Style.when(showTopNav, { marginInlineStart: space[2] }))

const iconSegment = Style.make({ display: 'inline-flex', gap: 2 })

const iconButton = Style.make({
  display: 'inline-grid',
  placeItems: 'center',
  width: 30,
  height: 30,
  border: 'none',
  borderRadius: 999,
  padding: 0,
  color: color.muted,
  backgroundColor: 'transparent',
  cursor: 'pointer',
}).pipe(
  Style.merge(Design.focusRing),
  Style.when(When.motionSafe, {
    transition: 'background-color 140ms ease, color 140ms ease',
  }),
  Style.when(When.hover, { color: color.ink }),
  Style.when(When.aria('pressed', 'true'), {
    backgroundColor: color.ink,
    color: color.canvas,
  }),
)

const icon = Style.make({ width: 16, height: 16, flexShrink: 0 })

const menuButton = Style.merge(
  Design.button({ tone: 'Neutral', size: 'Small' }),
  Style.make({ borderRadius: 999 }),
).pipe(Style.when(showTopNav, { display: 'none' }))

const menuPanel = Style.make({
  borderBottom: `1px solid ${color.line}`,
  backgroundColor: color.canvas,
  boxShadow: Design.tokens.shadow.overlay,
}).pipe(Style.when(showTopNav, { display: 'none' }))

const menuInner = Style.merge(
  Design.container,
  Style.make({
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space[5],
    paddingBlock: space[5],
  }),
).pipe(
  Style.when(When.minWidth('36rem'), {
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  }),
)

const docsShell = Style.merge(
  Design.container,
  Style.make({ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: space[7] }),
).pipe(
  Style.when(wide, {
    gridTemplateColumns: '13rem minmax(0, 1fr)',
    gap: space[8],
  }),
)

const sidebar = Style.make({ display: 'none' }).pipe(
  Style.when(wide, {
    display: 'flex',
    flexDirection: 'column',
    gap: space[6],
    position: 'sticky',
    top: HEADER_HEIGHT,
    alignSelf: 'start',
    maxHeight: `calc(100vh - ${HEADER_HEIGHT})`,
    overflowY: 'auto',
    paddingBlock: space[8],
    paddingInlineEnd: space[3],
  }),
)

const navGroup = Style.make({ display: 'flex', flexDirection: 'column', gap: space[2] })

const navList = Style.make({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 1,
})

const navLink = Style.make({
  display: 'block',
  paddingBlock: '0.3125rem',
  paddingInlineStart: space[3],
  marginInlineStart: -1,
  borderInlineStart: '1px solid transparent',
  textDecoration: 'none',
  fontSize: text.sm,
  color: color.muted,
}).pipe(
  Style.merge(Design.focusRing),
  Style.when(When.hover, { color: color.ink }),
  Style.when(When.current, {
    color: color.ink,
    borderInlineStartColor: color.accent,
  }),
)

const navRule = Style.make({ borderInlineStart: `1px solid ${color.line}` })

// NOTE: on the widest screens the docs keep a column free for the fixed
// "On this page" rail from prose.ts.
const docsMain = Style.make({
  minWidth: 0,
  paddingBlock: space[7],
}).pipe(
  Style.when(wide, { paddingBlock: space[8] }),
  Style.when(When.minWidth('86rem'), { paddingInlineEnd: '15rem' }),
)

const homeMain = Style.make({ flexGrow: 1 })

const standaloneMain = Style.merge(
  Design.container,
  Style.make({ flexGrow: 1, paddingBlock: space[9] }),
)

const main = Style.make({ flexGrow: 1 })

const footer = Style.make({
  borderTop: `1px solid ${color.line}`,
  fontSize: text.sm,
  color: color.muted,
})

const footerInner = Style.merge(
  Design.container,
  Style.make({
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space[6],
    paddingBlock: space[8],
  }),
).pipe(
  Style.when(When.minWidth('48rem'), {
    gridTemplateColumns: 'minmax(0, 2fr) repeat(2, minmax(0, 1fr))',
  }),
)

const footerBrand = Style.make({
  display: 'flex',
  flexDirection: 'column',
  gap: space[4],
  maxWidth: '22rem',
})

const footerLinks = Style.make({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: space[2],
})

const footerLink = Style.make({ color: color.ink, textDecoration: 'none' }).pipe(
  Style.merge(Design.focusRing),
  Style.when(When.hover, {
    textDecorationLine: 'underline',
    textDecorationColor: color.accent,
    textUnderlineOffset: '0.2em',
  }),
)

const colophon = Style.merge(
  Design.container,
  Style.make({
    display: 'flex',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space[3],
    paddingBlock: space[4],
    borderTop: `1px solid ${color.line}`,
    fontSize: text.xs,
  }),
)

// NAVIGATION

type LinkedTag = Exclude<PageTag, 'NotFound'>

type NavLink = readonly [label: string, tag: LinkedTag]

type NavGroup = Readonly<{ title: string; links: ReadonlyArray<NavLink> }>

/** The docs sidebar, grouped. New pages add a link to the group they belong to. */
export const NAV_GROUPS: ReadonlyArray<NavGroup> = [
  {
    title: 'Start',
    links: [
      ['Overview', 'Home'],
      ['Guide', 'Guide'],
    ],
  },
  {
    title: 'Concepts',
    links: [
      ['The algebra', 'Algebra'],
      ['Theming', 'Theming'],
      ['The grid', 'Grid'],
    ],
  },
  {
    title: 'Integrations',
    links: [
      ['Generative interfaces', 'Generative'],
      ['Effect UI Kit', 'UiKit'],
    ],
  },
  {
    title: 'Reference',
    links: [['API reference', 'Reference']],
  },
]

const TOP_LINKS: ReadonlyArray<NavLink> = [
  ['Guide', 'Guide'],
  ['Algebra', 'Algebra'],
  ['Theming', 'Theming'],
  ['Grid', 'Grid'],
  ['UI Kit', 'UiKit'],
  ['Generative', 'Generative'],
  ['Reference', 'Reference'],
]

const PageLink = <M>(h: Html.H<M>, model: AppModel, tag: LinkedTag) =>
  h.a
    .attr('href', pageHref(tag))
    .attr('aria-current', model.route._tag === tag ? 'page' : undefined)

const NavGroups = <M>(h: Html.H<M>, model: AppModel) =>
  NAV_GROUPS.map(group =>
    h.div
      .pipe(css(navGroup))
      .children(
        h.span.pipe(css(Design.eyebrow)).children(group.title),
        h.ul
          .pipe(css(navList, navRule))
          .children(
            group.links.map(([label, tag]) =>
              h.li(PageLink(h, model, tag).pipe(css(navLink)).children(label)),
            ),
          ),
      ),
  )

// ICONS

const ICON_PATHS: Readonly<Record<ThemeChoice | 'Menu' | 'Close', string>> = {
  System: 'M2.5 3.5h11v7h-11zM6 13.5h4M8 10.5v3',
  Light:
    'M8 5.25a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5zM8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.06 1.06M11.54 11.54l1.06 1.06M3.4 12.6l1.06-1.06M11.54 4.46l1.06-1.06',
  Dark: 'M13.5 9.6A5.75 5.75 0 0 1 6.4 2.5a5.75 5.75 0 1 0 7.1 7.1z',
  Menu: 'M2.5 4.5h11M2.5 8h11M2.5 11.5h11',
  Close: 'M4 4l8 8M12 4l-8 8',
}

const Icon = <M>(h: Html.H<M>, name: keyof typeof ICON_PATHS) =>
  h.svg
    .attrs({
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.4',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    })
    .pipe(css(icon))
    .children(h.path.attr('d', ICON_PATHS[name]))

/** The mark: the profile of a pleat, four creases seen edge on. */
const Mark = <M>(h: Html.H<M>) =>
  h.svg
    .attrs({
      viewBox: '0 0 20 20',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.9',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    })
    .pipe(css(markStyle))
    .children(h.path.attr('d', 'M2 15 6 5l4 10 4-10 4 10'))

/** The wordmark, linking home. */
export const Wordmark = <M>(h: Html.H<M>) =>
  h.a
    .attr('href', pageHref('Home'))
    .attr('aria-label', 'Pleat home')
    .pipe(css(wordmark))
    .children(Mark(h), 'Pleat')

// VIEW

const THEMES: ReadonlyArray<ThemeChoice> = ['System', 'Light', 'Dark']

const THEME_LABELS: Readonly<Record<ThemeChoice, string>> = {
  System: 'Match the system theme',
  Light: 'Light theme',
  Dark: 'Dark theme',
}

/** What the shell shows, and the messages its controls send. */
export type LayoutOptions<M, C extends View.Content<M>> = Readonly<{
  model: AppModel
  onClickedTheme: (theme: ThemeChoice) => M
  onClickedMenuToggle: M
  content: C
}>

/** The three-way theme switch in the header. */
export const ThemeSwitch = <M>(
  h: Html.H<M>,
  model: AppModel,
  onClickedTheme: (theme: ThemeChoice) => M,
) =>
  h.div
    .attr('role', 'group')
    .attr('aria-label', 'Color theme')
    .pipe(css(iconSegment))
    .children(
      THEMES.map(theme =>
        h.button
          .attrs({
            type: 'button',
            'aria-label': THEME_LABELS[theme],
            title: THEME_LABELS[theme],
            'aria-pressed': model.theme === theme ? 'true' : 'false',
          })
          .on('click', onClickedTheme(theme))
          .pipe(css(iconButton))
          .children(Icon(h, theme)),
      ),
    )

const Header = <M>(h: Html.H<M>, options: LayoutOptions<M, View.Content<M>>) => {
  const { model } = options
  return h.header.pipe(css(header)).children(
    h.div.pipe(css(headerInner)).children(
      Wordmark(h),
      h.nav
        .attr('aria-label', 'Main')
        .pipe(css(topNav))
        .children(
          TOP_LINKS.map(([label, tag]) =>
            PageLink(h, model, tag).pipe(css(topLink)).children(label),
          ),
          h.a.attr('href', REPOSITORY_URL).pipe(css(topLink)).children('GitHub'),
        ),
      h.div.pipe(css(headerTools)).children(
        ThemeSwitch(h, model, options.onClickedTheme),
        h.button
          .attrs({
            type: 'button',
            'aria-expanded': model.isMenuOpen ? 'true' : 'false',
            'aria-controls': 'menu',
          })
          .on('click', options.onClickedMenuToggle)
          .pipe(css(menuButton))
          .children(Icon(h, model.isMenuOpen ? 'Close' : 'Menu'), 'Menu'),
      ),
    ),
    model.isMenuOpen &&
      h.nav
        .id('menu')
        .attr('aria-label', 'Docs')
        .pipe(css(menuPanel))
        .children(h.div.pipe(css(menuInner)).children(NavGroups(h, model))),
  )
}

const FOOTER_COLUMNS: ReadonlyArray<
  readonly [
    title: string,
    links: ReadonlyArray<readonly [label: string, href: () => string]>,
  ]
> = [
  [
    'Docs',
    [
      ['Guide', () => pageHref('Guide')],
      ['The algebra', () => pageHref('Algebra')],
      ['Theming', () => pageHref('Theming')],
      ['The grid', () => pageHref('Grid')],
      ['Effect UI Kit', () => pageHref('UiKit')],
      ['Generative interfaces', () => pageHref('Generative')],
      ['API reference', () => pageHref('Reference')],
    ],
  ],
  [
    'Project',
    [
      ['GitHub', () => REPOSITORY_URL],
      ['Benchmarks', () => `${REPOSITORY_URL}/blob/main/bench/RESULTS.md`],
      ['MIT license', () => `${REPOSITORY_URL}/blob/main/LICENSE`],
    ],
  ],
]

const Footer = <M>(h: Html.H<M>) =>
  h.footer.pipe(css(footer)).children(
    h.div.pipe(css(footerInner)).children(
      h.div
        .pipe(css(footerBrand))
        .children(
          Wordmark(h),
          h.p(
            'Algebraic, typed styles for Effect UI and Effect v4. Made by Manzanita Research.',
          ),
        ),
      FOOTER_COLUMNS.map(([title, links]) =>
        h.div
          .pipe(css(Design.stack(space[3])))
          .children(
            h.span.pipe(css(Design.eyebrow)).children(title),
            h.ul
              .pipe(css(footerLinks))
              .children(
                links.map(([label, href]) =>
                  h.li(h.a.attr('href', href()).pipe(css(footerLink)).children(label)),
                ),
              ),
          ),
      ),
    ),
    h.div
      .pipe(css(colophon))
      .children(
        h.span('Set in Terminal Grotesque and Commit Mono. Styled only with Pleat.'),
        h.span(
          'Built with Effect UI, typed with Effect, deployed by Alchemy to Cloudflare.',
        ),
      ),
  )

const Body = <M, C extends View.Content<M>>(
  h: Html.H<M>,
  model: AppModel,
  content: C,
) => {
  if (model.route._tag === 'Home') {
    return h.main.id('content').pipe(css(homeMain)).children(content)
  }
  if (model.route._tag === 'NotFound') {
    return h.main.id('content').pipe(css(standaloneMain)).children(content)
  }
  return h.div
    .pipe(css(main))
    .children(
      h.div
        .pipe(css(docsShell))
        .children(
          h.nav
            .attr('aria-label', 'Docs')
            .pipe(css(sidebar))
            .children(NavGroups(h, model)),
          h.main.id('content').pipe(css(docsMain)).children(content),
        ),
    )
}

/** The shell around every page: skip link, header, sidebar, and footer. */
export const Layout = <M, C extends View.Content<M>>(
  h: Html.H<M>,
  options: LayoutOptions<M, C>,
) =>
  h.div
    .attr('data-theme', options.model.theme)
    .pipe(css(Design.page))
    .children(
      h.a.attr('href', '#content').pipe(css(skipLink)).children('Skip to content'),
      Header(h, options),
      Body(h, options.model, options.content),
      Footer(h),
    )
