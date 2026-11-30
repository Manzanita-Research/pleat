import { Schema } from 'effect'

// The three axes a scope chooses. They live in the Model like any
// other choice.
export const Mode = Schema.Literals([
  'Light',
  'Dark',
  'HighContrast',
])
export type Mode = typeof Mode.Type

export const Brand = Schema.Literals(['Harbor', 'Orchard'])
export type Brand = typeof Brand.Type

export const Density = Schema.Literals(['Comfortable', 'Compact'])
export type Density = typeof Density.Type

export const Scope = Schema.Struct({
  mode: Mode,
  brand: Brand,
  density: Density,
})
export type Scope = typeof Scope.Type

// A scope sets all three on one element. Aliases resolve where they
// are declared, so a nested scope that changed only its brand would
// leave the semantic colors it inherited pointing at the old one.
// Pass the result to a builder's .attrs(...).
export const scopeAttributes = (scope: Scope) => ({
  'data-ds-mode': scope.mode,
  'data-ds-brand': scope.brand,
  'data-ds-density': scope.density,
})

// A panel that reads as the opposite of its surroundings.
export const inverted = (scope: Scope): Scope => ({
  ...scope,
  mode: scope.mode === 'Dark' ? 'Light' : 'Dark',
})
