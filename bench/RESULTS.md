# Render benchmark

`pnpm bench` runs [`render.ts`](./render.ts): the same button as a Pleat recipe and as the
common Tailwind stack (class-variance-authority for variants, tailwind-merge so overrides win),
rendered with Effect UI.

Measured Nov 29 2026 on an Apple M1, Node v26.12.0, median of 7 rounds.

| One styled element per render         | Time per operation | Relative |
| ------------------------------------- | -----------------: | -------: |
| Pleat: recipe → `css()`               |             182 ns |     1.0× |
| Pleat: recipe + override → `css()`    |             210 ns |     1.2× |
| cva                                   |             311 ns |     1.7× |
| cva + tailwind-merge with an override |             404 ns |     2.2× |

| Server render of 500 buttons with Effect UI | Time per operation | Relative |
| ------------------------------------------- | -----------------: | -------: |
| Pleat                                       |          491.15 µs |     1.0× |
| Tailwind classes via cva                    |          620.04 µs |     1.3× |

What the numbers mean:

- Every case in the first table styles the same Effect UI button builder, so each one pays for
  setting the element's class, not only for computing it. Pleat's `css()` returns a function
  that the builder's `pipe` applies; cva's string goes through `.class()`.
- A recipe call is a few map lookups after the first call for each combination, and the class
  string for a style it has seen is cached, so the styling cost is the builder's own attribute
  update.
- Merging an override into a recipe's style is memoized by identity, so it costs one extra
  lookup. tailwind-merge has to parse class strings to know which utilities conflict.
- The server render is a static `HtmlServer.renderToHtml` of one component with an empty
  Model. It is dominated by Effect UI's own rendering. The page's CSS is written once per page
  by `withPleat` from `@pleat/ui/server` and is not included in these timings.
