/** Pleat styles in Effect UI views.
 *
 *  ```ts
 *  import { css } from '@pleat/ui'
 *
 *  h.button.pipe(css(button({ tone: 'Primary' }))).on('click', () => Save()).children('Save')
 *  ```
 *
 *  {@link css} is a function from a builder to a builder, so it goes wherever Effect UI's
 *  `.pipe` goes: on an element, on the element handed to an `@effect/ui-kit` part, or on
 *  what a component returns.
 *
 *  @packageDocumentation */

import { Effect, Layer } from 'effect'

import { Sheet, Style, Var } from '@pleat/core'

// PARTS

/** Anything {@link css} accepts: a style, a variable binding, or a falsy value, which is
 *  skipped the way Effect UI's `class` skips one. */
export type Part = Style.Style | Var.Binding | false | null | undefined

/** An element builder {@link css} can style: Effect UI's `h.div`, a builder further down
 *  its chain, or any builder with the same two members. */
export interface Styleable {
  /** The attributes set on the builder so far. */
  readonly elementAttrs: Readonly<Record<string, string>>
  /** Sets an attribute, or removes it with `undefined`. */
  attr(name: string, value: string | undefined): unknown
}

// INLINE STYLE

// NOTE: the top-level declarations of an inline style. A `;` inside a string or
// parentheses, as in `url(data:font/woff2;base64,...)`, does not end one.
const declarationsOf = (style: string): ReadonlyArray<string> => {
  const declarations: Array<string> = []
  let depth = 0
  let quote: string | undefined
  let start = 0
  for (let index = 0; index < style.length; index += 1) {
    const character = style.charAt(index)
    if (quote !== undefined) {
      if (character === '\\') {
        index += 1
      } else if (character === quote) {
        quote = undefined
      }
    } else if (character === '"' || character === "'") {
      quote = character
    } else if (character === '(') {
      depth += 1
    } else if (character === ')') {
      depth = Math.max(0, depth - 1)
    } else if (character === ';' && depth === 0) {
      declarations.push(style.slice(start, index))
      start = index + 1
    }
  }
  declarations.push(style.slice(start))
  return declarations.map(declaration => declaration.trim()).filter(Boolean)
}

const propertyOf = (declaration: string): string => {
  const colon = declaration.indexOf(':')
  return colon === -1 ? declaration : declaration.slice(0, colon).trim()
}

const withBindings = (
  current: string | undefined,
  bindings: ReadonlyMap<string, string>,
): string => {
  const kept =
    current === undefined
      ? []
      : declarationsOf(current).filter(
          declaration => !bindings.has(propertyOf(declaration)),
        )
  for (const [name, value] of bindings) {
    kept.push(`${name}:${value}`)
  }
  return kept.join(';')
}

// CLASS

const withStyle = (current: string | undefined, style: Style.Style): string => {
  if (current === undefined || current === '') {
    return Style.use(style)
  }
  const existing = Style.fromClassName(current)
  const merged = Style.use(Style.merge(existing.style, style))
  if (existing.rest.length === 0) {
    return merged
  }
  const rest = existing.rest.join(' ')
  return merged === '' ? rest : `${merged} ${rest}`
}

/** Applies Pleat styles to an Effect UI element. Pass the result to the builder's `pipe`.
 *
 *  Styles merge left to right, and into any Pleat styles the element already has, so
 *  `.pipe(css(a)).pipe(css(b))` is `.pipe(css(Style.merge(a, b)))`: the later style wins
 *  where they overlap, and the element carries one class per declaration either way. That
 *  makes a styled element safe to restyle from outside, which is how a component lets its
 *  caller adjust it. Classes Pleat does not own, set with `.class('prose')`, are kept.
 *
 *  A variable binding goes in the element's inline style, next to whatever is there.
 *  Effect UI's `.style({...})` replaces the inline style, so call it before `css`.
 *
 *  The first use of a style in a browser inserts its rules.
 *
 *  ```ts
 *  h.div.pipe(css(card, model.isSelected && selectedRing)).children(...)
 *  h.div.pipe(css(bar, Var.bind(progress, model.percent)))
 *  Switch(h, {
 *    props: { checked: model.isOn },
 *    onToggle: ({ checked }) => Toggled({ checked }),
 *    view: parts => parts.root(h.button.pipe(css(track))).children(
 *      parts.thumb(h.span.pipe(css(thumb))),
 *    ),
 *  })
 *  ``` */
export const css = (
  ...parts: ReadonlyArray<Part>
): (<B extends Styleable>(builder: B) => B) => {
  let style = Style.empty
  let bindings: Map<string, string> | undefined
  for (const part of parts) {
    if (part === false || part === null || part === undefined) {
      continue
    }
    if (Style.isStyle(part)) {
      style = Style.merge(style, part)
    } else if (Var.isBinding(part)) {
      bindings ??= new Map()
      // NOTE: deleting first moves a rebound variable to the end, where it is written.
      bindings.delete(part.name)
      bindings.set(part.name, part.value)
    }
  }
  return <B extends Styleable>(builder: B): B => {
    let out: Styleable = builder
    if (!Style.isEmpty(style)) {
      const current = out.elementAttrs['class']
      const next = withStyle(current, style)
      if (next !== current) {
        out = out.attr('class', next) as Styleable
      }
    }
    if (bindings !== undefined) {
      out = out.attr(
        'style',
        withBindings(out.elementAttrs['style'], bindings),
      ) as Styleable
    }
    return out as B
  }
}

// CLASS NAMES

/** The class names that apply Pleat styles, as one string, for places that take a class
 *  rather than a builder: `HtmlHead.bodyClass`, a Markdown renderer's class map, a
 *  third-party widget.
 *
 *  Styles merge left to right, the same as in {@link css}. A variable binding needs an
 *  inline style, which a class name can't carry, so pass bindings to {@link css}.
 *
 *  ```ts
 *  head: () => [HtmlHead.bodyClass(cssClass(page))]
 *  ``` */
export const cssClass = (
  ...parts: ReadonlyArray<Style.Style | false | null | undefined>
): string => {
  let style = Style.empty
  for (const part of parts) {
    if (part !== false && part !== null && part !== undefined) {
      style = Style.merge(style, part)
    }
  }
  return Style.use(style)
}

// LAYER

/** Connects Pleat to the page's stylesheet when the layer is built, and inserts every
 *  theme and global rule. Provide it next to `BrowserHost.mount` or `HtmlHydrate.hydrate`
 *  so themes and resets apply before the first view renders.
 *
 *  Optional: without it, Pleat connects the first time a view uses a style. On a server,
 *  where there is no page, it does nothing.
 *
 *  ```ts
 *  HtmlHydrate.hydrate(App, {}, root, state).pipe(Layer.provide(layer), Layer.launch)
 *  ``` */
export const layer: Layer.Layer<never> = Layer.effectDiscard(
  // NOTE: inserting nothing mounts the sheet when there is a document, and only then.
  Effect.sync(() => Sheet.insert([])),
)
