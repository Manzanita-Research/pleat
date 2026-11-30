import type { Html } from '@effect/ui/html'
import { Style, Var } from '@pleat/core'
import { css } from '@pleat/ui'

// Continuous values go through a typed custom property. The rule is
// static; each render binds one inline --progress declaration.
const progress = Var.number('progress')

const fill = Style.make({
  width: `calc(${progress} * 1%)`,
  height: 6,
  backgroundColor: 'currentColor',
})

export const Progress = <M>(h: Html.H<M>, percent: number) =>
  h.div
    .attr('role', 'progressbar')
    .pipe(css(fill, Var.bind(progress, percent)))
