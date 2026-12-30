# Findings before the first page is drawn

Measured on 23 and 24 December 2026 on a 2-core x86 cloud VM. Scores can be compared between machines;
times can't, so measure them again on yours.

## The yardstick: Chromium and Blitz on ten Tailwind pages

[Blitz](https://github.com/DioxusLabs/blitz) is the closest existing thing: a modular HTML and CSS
engine in Rust. Version 0.3.0-beta.8 at `5a130bc`, drawing on the CPU, with its `filters` feature on.
Medians over the ten pages in `bench/pages`:

| | Cold start | Memory | On disk |
|---|---|---|---|
| Chromium, headless | 209 ms | 196 MB | 261 MB |
| Blitz, built for speed | 32 ms | 21 MB | 13 MB |
| Blitz, built for size | 67 ms | 18 MB | 9.4 MB |

About 10 to 15 ms of Chromium's figure is its launcher. An already running Chromium took 84 ms a page.

Share of pixels where Blitz and Chromium differ by more than 25 of 255 in any channel:

| Page | Off | Main cause |
|---|---|---|
| 01-social | 17.66% | gradient angle |
| 02-invoice | 3.11% | |
| 03-landing | 1.60% | |
| 04-pricing | 0.96% | |
| 05-dashboard | 5.98% | chart bars black, icons missing |
| 06-article | 1.28% | |
| 07-grid | 4.03% | |
| 08-container | 30.90% | no container queries |
| 09-form | 0.50% | |
| 10-effects | 2.35% | blur, backdrop, grayscale, line clamp |

![Chromium and Blitz side by side](chromium-vs-blitz.png)

A low score doesn't mean a right page: 09 scores best while its select and placeholder are missing.
Look at the renders as well.

### Copy

- Separate parts for the tree, parsing, painting, networking and the window, so a host takes what it needs.
- The host supplies fonts, images and network access.
- Cold start and memory are far below a browser's. That is the reason to embed one of these at all.

### Avoid

- **Dropping things silently.** None of the gaps below produced a message.
- Container queries are not implemented (a FIXME in `blitz-dom/src/stylo/dom.rs`).
- `to top right` and other corner gradients get the wrong angle on boxes that aren't square.
- SVG ignores fills from CSS, and icons vanish when `currentColor` is an `oklch` colour.
- No text ellipsis or line clamp, no backdrop blur; grayscale failed and blur was cut off at the edge.
- `::first-letter` is ignored, select and placeholder aren't drawn, inline badges lose their radius.

## What the first two pages need

`08-container` and `01-social` are the first targets. Together they use:

- **Cascade:** `@layer` with its order declared up front, `@supports` nested in rules, `:where()`,
  `:is()`, `:not(:last-child)`, child combinators, escaped class names such as `.\@sm\:w-32`.
- **Values:** custom properties on `:root, :host`, `var()` with fallbacks including an empty one
  (`var(--tw-ring-inset, )`), nested `calc()`, `rem`, `oklch()`, `color-mix()`, `@property` initial
  values with `inherits: false`.
- **Layout:** `@container (width >= 24rem)`, `container-type: inline-size`, `margin-inline` and
  `margin-block`, flex rows and columns with gap, shrink, alignment and `space-between`, grid
  `repeat(n, minmax(0, 1fr))`, unitless line height, letter spacing, `text-wrap: balance`.
- **Paint:** `linear-gradient(to top right in oklab, ...)` with two or three stops and positions,
  several `box-shadow` layers (rings and blur), radius, inline SVG strokes in `currentColor`.

A corner gradient's angle follows the box: for `to top right` the line is perpendicular to the diagonal
between the other two corners, so its direction is `(h, -w)` normalised, not `(w, -h)`.

## What Blood gives us

- Reuse `svg` (anti-aliased path filling, linear gradients, layer compositing) and `image` (PNG).
  fleam has its own tables for bidi and joining letters, as `ui` brings too much along.
- Its packages have no font file parser and no HTML or CSS parser that we found, so this repo has its own.
- Embedding is cheap: `@export("name") pub fn f(data: [u8], mut out: [u8]) -> u64` takes plain byte
  slices, and `blood build --emit cdylib|staticlib --emit-header PATH` makes the library and its C
  header. `pkg/watch/cabi/ffi.blood` in the Blood source is a complete example with handles.
- A build of this package took 6 seconds and the binary is 0.6 MB.

`svg` calls worth knowing, as of 0.0.20:

| Need | Call |
|---|---|
| Surface | `canvas_try_new(w, h)`, `canvas_clear(mut c, bg)`, `canvas_into_surface(move c)`; pixels are premultiplied RGBA8 |
| Shapes | `path_buf_new`, `build_rect_path(mut out, x, y, w, h, rx, ry)`, `build_ellipse_path`, `expand_stroke` |
| Fill | `raster_fill_solid(mut c, path, tf, rule, premul, mut scratch)`, colours through `pack_premul` |
| Gradient | `linear_gradient_new`, `prepare_linear_gradient(grad, tf, bbox, opacity, mut shader)`, `raster_fill_gradient` |
| Opacity | draw into a second canvas, then `composite_layer(mut dst, src, opacity)` |
| Inline SVG | `render(data, w, h)`, or `render_svg_into` to draw on an existing canvas |

Rectangles take one radius pair, so corners with different radii need a path of their own.

Blood's own `SECURITY.md` says the ownership checker still accepts some unsafe programs and that its
cryptography is unaudited. Until that changes, don't point this at hostile pages without a sandbox.

## Not known yet

- Whether layout and paint in Blood are faster than Blitz. [measuring.md](notes/measuring.md) has times for fleam, but from another
  machine than Blitz's 32 ms and 21 MB, so they can't be compared.
- How the outlines of damaged fonts behave beyond a small sweep: mostly the tables for choosing and placing glyphs were tried.
- Text shaping for the scripts of India and South-East Asia, whose letters change places. Arabic and the like work;
  [results.md](notes/results.md) has how that was checked.
