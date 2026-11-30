import type { Html } from '@effect/ui/html'
import { Style } from '@pleat/core'
import { css } from '@pleat/ui'

import { CodeBlock } from '../code.ts'
import * as Design from '../design.ts'
import recipeSource from '../snippet/recipe.ts?raw'
import serverSource from '../snippet/server.ts?raw'
import stylesSource from '../snippet/styles.ts?raw'
import tokensSource from '../snippet/tokens.ts?raw'
import varSource from '../snippet/var.ts?raw'
import viewSource from '../snippet/view.ts?raw'
import { Bullets, OnThisPage, Paragraph, Rich, Section } from './prose.ts'

const { space } = Design.tokens

const article = Style.make({
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
  minWidth: 0,
})

const intro = Style.merge(
  Design.prose,
  Style.make({ gap: space[4], paddingBlockEnd: space[6] }),
)

/** A page's header: an eyebrow, the title, and a lede with `Rich` markup. */
export const PageIntro = <M>(
  h: Html.H<M>,
  eyebrow: string,
  title: string,
  lede: string,
) =>
  h.header
    .pipe(css(intro))
    .children(
      h.span.pipe(css(Design.eyebrow)).children(eyebrow),
      h.h1.pipe(css(Design.display)).children(title),
      h.p.pipe(css(Design.lede)).children(Rich(h, lede)),
    )

/** The column every docs page's article lays out in. */
export const articleStyle = article

const CONTENTS: ReadonlyArray<readonly [id: string, title: string]> = [
  ['install', 'Install'],
  ['tokens', 'Tokens and themes'],
  ['styles', 'Styles'],
  ['views', 'Use styles in views'],
  ['recipes', 'Variants with recipes'],
  ['variables', 'Continuous values'],
  ['server', 'Server rendering and static pages'],
  ['tailwind', 'Alongside Tailwind'],
]

/** The guide: install, tokens, styles, views, recipes, variables, and server rendering. */
export const GuidePage = <M>(h: Html.H<M>) =>
  h.article
    .pipe(css(article))
    .children(
      OnThisPage(h, CONTENTS),
      PageIntro(
        h,
        'Guide',
        'Style an Effect UI app',
        'Install two packages, define tokens, write styles, and use them in views. Server rendering and static generation need one line in the server entry.',
      ),
      Section(h, 'install', 'Install', [
        CodeBlock(h, 'pnpm add @pleat/core @pleat/ui'),
        Paragraph(
          h,
          '`@pleat/core` has the algebra and depends only on Effect. `@pleat/ui` connects it to Effect UI views and to Effect UI’s server rendering. Both expect Effect v4; there is no build plugin to configure.',
        ),
      ]),
      Section(h, 'tokens', 'Tokens and themes', [
        Paragraph(
          h,
          'Tokens are named custom properties with a kind (`color`, `length`, `fontFamily`…). A theme gives every token a value, checked against its kind. Applying a theme to a selector sets the properties there, so switching themes is an attribute in your view and costs no re-render of styles.',
        ),
        CodeBlock(h, tokensSource, 'tokens.ts'),
        Paragraph(
          h,
          'Put the theme choice in your Model and render it as `data-theme` on your root element. This site does exactly that with the switch in the header.',
        ),
      ]),
      Section(h, 'styles', 'Styles', [
        Paragraph(
          h,
          'A style is a value. `Style.make` takes declarations, `Style.when` adds declarations under a condition, and `Style.merge` applies one style after another. Define styles where the module loads, not inside views: that is when their rules are created.',
        ),
        CodeBlock(h, stylesSource, 'styles.ts'),
        Bullets(h, [
          'Conditions include `When.hover`, `When.focusVisible`, `When.active`, `When.dark`, `When.minWidth(...)`, `When.container(...)`, and the states `@effect/ui-kit` sets: `When.open`, `When.selected`, `When.disabled`, `When.highlighted`, `When.checked`, `When.invalid`.',
          'When two conditions hold at once and set the same property, the stronger one wins: environment < ancestors < element state < interaction < disabled and invalid. `When.all(a, b)` outranks both `a` and `b`. The [algebra page](/algebra#conditions) has the full order.',
          'Rules live in the `pleat` cascade layer, so anything you write outside a layer, Tailwind included, wins over Pleat.',
        ]),
      ]),
      Section(h, 'views', 'Use styles in views', [
        Paragraph(
          h,
          'Pipe a builder through `css(...)`. It merges every style you pass into the element’s class and every variable binding into its inline style. Piping twice merges too, with the later style winning, so a view function can return a styled builder and its caller can restyle it.',
        ),
        CodeBlock(h, viewSource, 'save.ts'),
        Paragraph(
          h,
          '`css` caches its result per style, so a view that renders the same styles again allocates nothing for them. The first time a style is used in a browser, its rules are inserted at their sorted position in a constructed stylesheet.',
        ),
      ]),
      Section(h, 'recipes', 'Variants with recipes', [
        Paragraph(
          h,
          'A recipe is a finite family of styles. Its variant props are typed by an Effect Schema, so they read like the rest of your Model: capitalized literals, booleans named `is…`. Options named `true` and `false` make a boolean dimension.',
        ),
        CodeBlock(h, recipeSource, 'button.ts'),
        Paragraph(
          h,
          'Every option’s style exists before the recipe is first called. Calling it picks one combination and memoizes the merged style, so equal props return the same object. `Recipe.combinations` lists them all, for galleries and tests.',
        ),
      ]),
      Section(h, 'variables', 'Continuous values', [
        Paragraph(
          h,
          'Values that change continuously with the Model, like a percentage or a drag offset, are not variants. Give them a typed `Var`: rules refer to it statically, and each render binds a value in one inline custom property.',
        ),
        CodeBlock(h, varSource, 'progress.ts'),
      ]),
      Section(h, 'server', 'Server rendering and static pages', [
        Paragraph(
          h,
          'Wrap the `document` function you give Effect UI’s server in Pleat’s `withPleat`. Each page then carries a `<style data-pleat>` with the rules it uses, and the browser adds others as views use them. Class names are hashes of the declarations, so the server and the client compute the same ones and hydration matches.',
        ),
        CodeBlock(h, serverSource, 'entry.server.ts'),
        Paragraph(
          h,
          'For a static site, nothing else changes: Effect UI’s Vite plugin prerenders every path through the same server entry. This site is built that way and deployed to Cloudflare with Alchemy’s `Cloudflare.Website.StaticSite`.',
        ),
      ]),
      Section(h, 'tailwind', 'Alongside Tailwind', [
        Paragraph(
          h,
          'You can keep Tailwind while you move over. Pass its classes through Effect UI’s `.class(...)` and Pleat’s styles through `css(...)` on the same element: Pleat keeps classes it doesn’t own. Unlayered Tailwind utilities win over Pleat’s layered rules, which makes them a safe escape hatch.',
        ),
        CodeBlock(h, "h.div.class('prose lg:prose-lg').pipe(css(card)).children(...)"),
      ]),
    )
