import { Color, Recipe, Style, When } from '@pleat/core'

import { focusRing, tokens } from '../../design.ts'

const { color, font, radius, shadow, space, text } = tokens

// BUTTONS

/** A kit button. Disabled outranks hover and press, so a disabled one stays still. */
export const uiButton = Recipe.make({
  name: 'UiButton',
  base: Style.make({
    display: 'inline-flex',
    alignItems: 'center',
    gap: space[2],
    border: '1px solid transparent',
    borderRadius: radius.md,
    fontFamily: font.sans,
    fontWeight: 600,
    lineHeight: 1,
    cursor: 'pointer',
  }).pipe(
    Style.merge(focusRing),
    Style.when(When.motionSafe, {
      transition: 'background-color 140ms, border-color 140ms',
    }),
    Style.when(When.active, { translate: '0 1px' }),
    // @effect/ui-kit sets data-disabled on every part of a disabled
    // control, and the native attribute on a button.
    Style.when(When.disabled, {
      opacity: 0.5,
      cursor: 'not-allowed',
      translate: 'none',
    }),
  ),
  variants: {
    tone: {
      Primary: Style.make({
        backgroundColor: color.accent,
        color: color.onAccent,
      }).pipe(
        Style.when(When.hover, {
          backgroundColor: Color.darken(color.accent, 0.06),
        }),
      ),
      Neutral: Style.make({
        backgroundColor: color.surface,
        borderColor: color.line,
        color: color.ink,
      }).pipe(
        Style.when(When.hover, { borderColor: color.muted }),
        // A Menu trigger gets data-popup-open while its popup shows.
        Style.when(When.open, { borderColor: color.accent }),
      ),
    },
    size: {
      Small: {
        paddingBlock: space[2],
        paddingInline: space[3],
        fontSize: text.sm,
      },
      Medium: {
        paddingBlock: space[3],
        paddingInline: space[4],
        fontSize: text.md,
      },
    },
  },
  defaults: { tone: 'Neutral', size: 'Small' },
})

// TRIGGERS

/** Marks a trigger, so the parts inside it can follow its state. */
export const trigger = When.marker('ui-trigger')

/** A button that opens a popup or a panel. */
export const triggerButton = uiButton({ tone: 'Neutral' }).pipe(
  Style.merge(Style.mark(trigger)),
  Style.merge(
    Style.make({
      justifyContent: 'space-between',
      minWidth: '13rem',
      fontWeight: 500,
    }),
  ),
)

/** Points down, and up while the trigger it sits in is open. */
export const chevron = Style.make({
  width: 7,
  height: 7,
  marginTop: -3,
  borderRight: `1.5px solid ${color.muted}`,
  borderBottom: `1.5px solid ${color.muted}`,
  rotate: '45deg',
  flexShrink: 0,
}).pipe(
  Style.when(When.motionSafe, {
    transition: 'rotate 160ms, margin 160ms',
  }),
  Style.when(When.within(trigger, When.open), {
    rotate: '225deg',
    marginTop: 3,
  }),
)

// POPUPS

/** The positioner is a manual popover. The kit places it inline; this
 *  takes off the border, padding, and background the browser gives it. */
export const positioner = Style.make({
  padding: 0,
  border: 'none',
  backgroundColor: 'transparent',
  overflow: 'visible',
  outline: 'none',
})

/** The popup's open look is its base. data-starting-style holds for the
 *  first frame after it opens, and data-ending-style while it closes. */
export const popup = Style.make({
  minWidth: 'max(var(--anchor-width), 13rem)',
  padding: space[1],
  backgroundColor: color.surface,
  color: color.ink,
  border: `1px solid ${color.line}`,
  borderRadius: radius.md,
  boxShadow: shadow.raised,
  outline: 'none',
  // The kit sets this on the positioner, by the side it opened on.
  transformOrigin: 'var(--transform-origin)',
}).pipe(
  Style.when(When.motionSafe, {
    transition: 'opacity 150ms ease, scale 150ms ease',
  }),
  Style.when(When.starting, { opacity: 0, scale: '0.96' }),
  Style.when(When.ending, { opacity: 0, scale: '0.96' }),
  // Opened or closed from the keyboard: no animation. Instant outranks
  // starting and ending.
  Style.when(When.instant, { transitionDuration: '0s' }),
)

// ITEMS

/** A Menu item: highlighted under the pointer or the arrow keys. */
export const menuItem = Recipe.make({
  name: 'MenuItem',
  base: Style.make({
    display: 'flex',
    alignItems: 'center',
    gap: space[2],
    paddingBlock: space[2],
    paddingInline: space[3],
    borderRadius: 6,
    fontSize: text.sm,
    color: color.ink,
    outline: 'none',
    cursor: 'default',
    userSelect: 'none',
  }).pipe(
    Style.when(When.highlighted, { backgroundColor: color.sunken }),
    Style.when(When.disabled, { opacity: 0.45 }),
  ),
  variants: {
    tone: {
      Default: Style.empty,
      Danger: Style.make({ color: color.accent }).pipe(
        Style.when(When.highlighted, {
          backgroundColor: color.accentSoft,
        }),
      ),
    },
  },
  defaults: { tone: 'Default' },
})

/** A line between groups of items. */
export const separator = Style.make({
  height: 1,
  marginBlock: space[1],
  marginInline: space[2],
  backgroundColor: color.line,
})

// LAYOUT

/** A short line of supporting text. */
export const hint = Style.make({
  fontSize: text.xs,
  color: color.muted,
})

/** Items in a row that wraps. */
export const cluster = Style.make({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: space[3],
})

/** Items in a narrow column. */
export const column = Style.make({
  display: 'flex',
  flexDirection: 'column',
  gap: space[4],
  width: '100%',
  maxWidth: '26rem',
})

/** Content that fills a trigger, with its ends pushed apart. */
export const spread = Style.make({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[3],
  width: '100%',
})
