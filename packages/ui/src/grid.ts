/** A Pleat `Grid` drawn over the page, and the G key that shows and hides it.
 *
 *  ```ts
 *  import { gridKey, gridOverlay } from '@pleat/ui/grid'
 *  ```
 *
 *  A separate entry from `@pleat/ui`, because {@link gridKey} is an Effect UI Subscription
 *  and needs `@effect/ui` at runtime, which the main entry never imports.
 *
 *  @packageDocumentation */

import type { Subscription } from '@effect/ui'
import { type Html, HtmlSubscription } from '@effect/ui/html'
import { Grid, Style } from '@pleat/core'

import { css } from './index.ts'

// NOTE: hairlines are backgrounds, never borders, so showing the grid moves
// nothing on the page.
const ink = (percent: number): string =>
  `color-mix(in srgb, currentColor ${percent}%, transparent)`

const lines = (unit: string): string =>
  [
    `repeating-linear-gradient(to right, ${ink(9)} 0 1px, transparent 1px ${unit})`,
    `repeating-linear-gradient(to bottom, ${ink(12)} 0 1px, transparent 1px ${unit})`,
  ].join(', ')

type Styles = Readonly<{
  overlay: Style.Style
  hidden: Style.Style
  ruler: Style.Style
  number: Style.Style
  beyondHalf: Style.Style
  tracks: Style.Style
  halfTracks: Style.Style
  track: Style.Style
}>

const stylesByGrid = new WeakMap<Grid.Grid<number, number>, Map<number, Styles>>()

const stylesFor = (grid: Grid.Grid<number, number>, of: number): Styles => {
  const byColumns = stylesByGrid.get(grid) ?? new Map<number, Styles>()
  stylesByGrid.set(grid, byColumns)
  const cached = byColumns.get(of)
  if (cached !== undefined) {
    return cached
  }
  const unit = grid.unit.reference
  const half = grid.half
  const onHalf = Grid.isHalf(grid)
  const styles: Styles = {
    overlay: Style.make({
      position: 'absolute',
      zIndex: 30,
      inset: 0,
      marginInline: 'auto',
      inlineSize: Grid.units(grid, grid.units),
      pointerEvents: 'none',
      backgroundImage: lines(unit),
    }).pipe(
      Style.when(onHalf, { inlineSize: Grid.units(grid, half?.units ?? grid.units) }),
    ),
    hidden: Style.make({ display: 'none' }),
    ruler: Style.make({
      display: 'grid',
      gridTemplateColumns: `repeat(${grid.units}, ${unit})`,
      blockSize: unit,
    }).pipe(
      Style.when(onHalf, {
        gridTemplateColumns: `repeat(${half?.units ?? grid.units}, ${unit})`,
      }),
    ),
    number: Style.make({
      display: 'grid',
      placeItems: 'center',
      fontSize: `max(8px, calc(0.375 * ${unit}))`,
      fontVariantNumeric: 'tabular-nums',
      color: ink(70),
    }),
    beyondHalf: Style.empty.pipe(Style.when(onHalf, { display: 'none' })),
    tracks: Style.merge(
      Grid.modules(grid, of),
      Style.make({ position: 'absolute', inset: 0 }),
    ).pipe(Style.when(onHalf, { display: 'none' })),
    halfTracks:
      half === undefined
        ? Style.make({ display: 'none' })
        : Style.make({
            display: 'none',
            position: 'absolute',
            inset: 0,
            gridTemplateColumns: `repeat(${half.columns.at(-1) ?? 2}, ${Grid.units(
              grid,
              (half.units - grid.gutter * ((half.columns.at(-1) ?? 2) - 1)) /
                (half.columns.at(-1) ?? 2),
            )})`,
            columnGap: Grid.units(grid, grid.gutter),
          }).pipe(Style.when(onHalf, { display: 'grid' })),
    track: Style.make({
      backgroundColor: ink(6),
      boxShadow: `inset 1px 0 ${ink(40)}, inset -1px 0 ${ink(40)}`,
    }),
  }
  byColumns.set(of, styles)
  return styles
}

/** What {@link gridOverlay} draws: whether it shows, and how many columns its tracks mark.
 *  `of` defaults to the grid's widest split. */
export type GridOverlayOptions<Columns extends number> = Readonly<{
  isShown: boolean
  of?: Columns
}>

/** The grid drawn over its field: unit lines, baselines, the numbered ruler, and the tracks
 *  of `of` columns, or of the half's widest split on a narrow screen. Put it first in the
 *  element that has the frame's `field` style. It takes no space and catches no pointer.
 *
 *  ```ts
 *  h.div
 *    .pipe(css(frame.field))
 *    .children(gridOverlay(h, Grid.gerstner, { isShown: model.isGridShown, of: 6 }), blocks)
 *  ``` */
export const gridOverlay = <M, Columns extends number>(
  h: Html.H<M>,
  grid: Grid.Grid<Columns, number>,
  options: GridOverlayOptions<Columns>,
) => {
  const of = options.of ?? grid.columns.at(-1) ?? 1
  const styles = stylesFor(grid, of)
  const halfOf = grid.half?.columns.at(-1) ?? 0
  const halfUnits = grid.half?.units ?? grid.units
  return h.div
    .attr('aria-hidden', 'true')
    .pipe(css(styles.overlay, !options.isShown && styles.hidden))
    .children(
      h.div
        .pipe(css(styles.ruler))
        .children(
          Array.from({ length: grid.units }, (_, index) =>
            h.span
              .pipe(css(styles.number, index >= halfUnits && styles.beyondHalf))
              .children(String(index + 1)),
          ),
        ),
      h.div
        .pipe(css(styles.tracks))
        .children(Array.from({ length: of }, () => h.span.pipe(css(styles.track)))),
      h.div
        .pipe(css(styles.halfTracks))
        .children(Array.from({ length: halfOf }, () => h.span.pipe(css(styles.track)))),
    )
}

/** A Subscription that sends `message` each time the G key is pressed outside a text field,
 *  for showing and hiding {@link gridOverlay}. Return it from a component's
 *  `subscriptions`. `key` picks another key.
 *
 *  It is `HtmlSubscription.shortcuts` with one row, so it takes the component's one
 *  document `keydown` listener. A component with shortcuts of its own puts the same row,
 *  `{ key: 'g', message }`, in its own table instead.
 *
 *  ```ts
 *  subscriptions: () => [gridKey(GridMessage.PressedGridKey())]
 *  ``` */
export const gridKey = <M>(
  message: M,
  options: Readonly<{ key?: string }> = {},
): Subscription.Subscription<M> =>
  HtmlSubscription.shortcuts([{ key: options.key ?? 'g', message }])
