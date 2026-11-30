/** Assertions on Pleat styles in Effect UI Scenes and Plays, with no browser.
 *
 *  ```ts
 *  import { HtmlLocator, HtmlScene } from '@effect/ui/html/testing'
 *  import { computedStyle, styleOf } from '@pleat/ui/testing'
 *
 *  const scene = yield* HtmlScene.make(Toolbar, {})
 *  const save = scene.get(HtmlLocator.role('button', { name: 'Save' }))
 *  expect(styleOf(save)).toBe(button({ tone: 'Primary' }))
 *  expect(computedStyle(save, When.hover).backgroundColor).toBe('rgb(29, 78, 216)')
 *  ```
 *
 *  @packageDocumentation */

import { Style, type When } from '@pleat/core'

/** A node of a rendered view: what a Scene's `get` returns, an element of
 *  `View.build`, or anything with the same fields. */
export interface StyledNode {
  /** The element's attributes. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  /** The element's properties, such as a controlled input's `checked`. */
  readonly props?: Readonly<Record<string, unknown>> | undefined
  /** The element's children. */
  readonly children?: ReadonlyArray<unknown> | undefined
}

/** The Pleat style on a node, read back from its class attribute. Styles are interned, so
 *  compare with `toBe`: `expect(styleOf(node)).toBe(Style.merge(card, selectedRing))`. */
export const styleOf = (node: StyledNode): Style.Style =>
  Style.fromClassName(node.attrs?.['class'] ?? '').style

// SELECTORS

const splitTopLevel = (text: string, separator: string): ReadonlyArray<string> => {
  const parts: Array<string> = []
  let depth = 0
  let quote: string | undefined
  let start = 0
  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index)
    if (quote !== undefined) {
      if (character === '\\') {
        index += 1
      } else if (character === quote) {
        quote = undefined
      }
    } else if (character === '"' || character === "'") {
      quote = character
    } else if (character === '(' || character === '[') {
      depth += 1
    } else if (character === ')' || character === ']') {
      depth -= 1
    } else if (character === separator && depth === 0) {
      parts.push(text.slice(start, index))
      start = index + 1
    }
  }
  parts.push(text.slice(start))
  return parts.map(part => part.trim()).filter(part => part !== '')
}

const ATTRIBUTE = /^\[([a-z][a-z0-9-]*)(?:=("(?:[^"\\]|\\.)*"))?\]/
const FUNCTIONAL = /^:(not|where|is)\(/
const PSEUDO_CLASS = /^:([a-z-]+)/

const unquote = (quoted: string): string => quoted.slice(1, -1).replace(/\\(.)/g, '$1')

const hasAttribute = (node: StyledNode, name: string): boolean =>
  node.attrs?.[name] !== undefined

// NOTE: the pseudo-classes a view decides on its own. Anything about the pointer, focus,
// or the element's siblings is not in the view, so it is false unless the test names it.
const pseudoClasses: Readonly<Record<string, (node: StyledNode) => boolean>> = {
  disabled: node => hasAttribute(node, 'disabled'),
  required: node => hasAttribute(node, 'required'),
  checked: node => node.props?.['checked'] === true || hasAttribute(node, 'checked'),
  indeterminate: node => node.props?.['indeterminate'] === true,
  empty: node => (node.children ?? []).length === 0,
}

const closingParenthesis = (text: string, open: number): number => {
  let depth = 0
  for (let index = open; index < text.length; index += 1) {
    const character = text.charAt(index)
    if (character === '(') {
      depth += 1
    } else if (character === ')') {
      depth -= 1
      if (depth === 0) {
        return index
      }
    }
  }
  return -1
}

// NOTE: a compound selector is a run of simple selectors with no combinator. Returns
// false for anything this can't decide, including a selector that looks at other elements.
const matchesCompound = (node: StyledNode, compound: string): boolean => {
  let rest = compound
  while (rest !== '') {
    const attribute = ATTRIBUTE.exec(rest)
    if (attribute !== null) {
      const [text, name = '', quoted] = attribute
      const value = node.attrs?.[name]
      if (value === undefined || (quoted !== undefined && value !== unquote(quoted))) {
        return false
      }
      rest = rest.slice(text.length)
      continue
    }
    const functional = FUNCTIONAL.exec(rest)
    if (functional !== null) {
      const open = functional[0].length - 1
      const close = closingParenthesis(rest, open)
      if (close === -1) {
        return false
      }
      const inner = rest.slice(open + 1, close)
      if (functional[1] === 'not') {
        if (!isDecidable(inner) || matchesSelector(node, inner)) {
          return false
        }
      } else if (!matchesSelector(node, inner)) {
        return false
      }
      rest = rest.slice(close + 1)
      continue
    }
    const pseudoClass = PSEUDO_CLASS.exec(rest)
    const test = pseudoClass === null ? undefined : pseudoClasses[pseudoClass[1] ?? '']
    if (pseudoClass === null || test === undefined || !test(node)) {
      return false
    }
    rest = rest.slice(pseudoClass[0].length)
  }
  return true
}

const matchesSelector = (node: StyledNode, selector: string): boolean =>
  splitTopLevel(selector, ',').some(compound => matchesCompound(node, compound))

const DECIDABLE = new RegExp(
  `^(?:\\[[^\\]]*\\]|:(?:${Object.keys(pseudoClasses).join('|')})(?![a-z-(])|:(?:not|where|is)\\(|[),\\s])*$`,
)

// NOTE: `:not()` of something the view can't decide is undecided too, and so false.
const isDecidable = (selector: string): boolean => DECIDABLE.test(selector)

// INLINE STYLE

const toCamelCase = (property: string): string =>
  property.startsWith('--')
    ? property
    : property.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())

const inlineDeclarations = (style: string): ReadonlyArray<readonly [string, string]> =>
  splitTopLevel(style, ';').flatMap(declaration => {
    const colon = declaration.indexOf(':')
    return colon === -1
      ? []
      : [
          [
            toCamelCase(declaration.slice(0, colon).trim()),
            declaration.slice(colon + 1).trim(),
          ] as const,
        ]
  })

/** The declarations in effect on a node of a rendered view, by camelCase property: its
 *  Pleat styles resolved against the node's own state, then its inline style on top, the
 *  way the cascade applies them. Variable bindings appear under their `--name`.
 *
 *  A condition holds when the node's attributes and properties satisfy it: `When.open` on
 *  an element with `data-open`, `When.disabled` on one an `@effect/ui-kit` part disabled.
 *  A view doesn't know where the pointer is, how wide the window is, or what surrounds the
 *  element, so conditions such as `When.hover`, `When.dark`, `When.minWidth(640)`,
 *  `When.within(row, When.hover)`, and `When.before` hold only when passed in `when`.
 *
 *  ```ts
 *  expect(computedStyle(scene.get(trigger)).backgroundColor).toBe('white')
 *  expect(computedStyle(scene.click(trigger).get(trigger)).backgroundColor).toBe('gray')
 *  expect(computedStyle(scene.get(trigger), When.dark, When.hover).color).toBe('white')
 *  ``` */
export const computedStyle = (
  node: StyledNode,
  ...when: ReadonlyArray<When.Condition>
): Readonly<Record<string, string>> => {
  const named = new Set(when.flatMap(condition => condition.atoms.map(atom => atom.key)))
  const resolved: Record<string, string> = {
    ...Style.resolve(
      styleOf(node),
      atom =>
        named.has(atom.key) ||
        (atom._tag === 'Selector' && matchesSelector(node, atom.selector)),
    ),
  }
  for (const [property, value] of inlineDeclarations(node.attrs?.['style'] ?? '')) {
    resolved[property] = value
  }
  return resolved
}
