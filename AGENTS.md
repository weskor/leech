# leech

An HTML and CSS renderer written in Blood, made to be embedded in other apps and to be useful to
agents: small, and it lives in a host. The question it answers is whether Blood can do this, so
build it rather than re-argue whether to. What was learned before the code is in
[docs/findings.md](docs/findings.md); read it before starting a new module.

Written against Blood 0.0.20 (`sh install.sh --version 0.0.20`); newer versions are
untried. Run `blood guide` for syntax, `blood guide list` for topics.
`./check.sh` must pass before any change lands.

The renderer is the first part. Later it should grow into a full engine, JavaScript included: a small,
focused one for today's web, not one that carries years of compatibility. Don't build for that yet, but
where a choice costs the same, take the one that lets the tree change and be styled and laid out again.

## What it has to be

- **A library first.** The core has no global state, does no I/O and has no native dependencies. The
  host passes HTML, fonts and images as bytes. C ABI (cdylib, staticlib, header) and WASM on top, and
  a thin command line. Same input, same pixels, on every machine.
- **Never silent.** Anything a page asks for that is not supported or not valid becomes a `Problem`
  with its source line. This is the main thing Blitz gets wrong.
- **Answers, not only pixels.** JSON with boxes, computed styles, which rule won and the source line
  of every element; a check for overflow, clipped text and low contrast; stable element references.
- **Modern only.** Standards mode, today's CSS as Tailwind 4 writes it. No quirks, no legacy layout.
- First targets: under 15 MB of binary, under 50 ms cold start, under 30 MB of memory per page.

## Where it stands (24 December 2026)

Done:
- `font.blood`: cmap 4 and 12, hmtx, `glyf`, CFF Type 2 outlines, GPOS pair kerning. Checked by eye on
  Inter (CFF) and DejaVu Sans Mono (glyf). **No tests or fuzzing yet**; nested CFF subroutine calls
  are limited in depth but not in total work, so a hostile font can still be slow.
- `html.blood`: tokenizer and tree with source lines. Not the full HTML parsing algorithm (no foster
  parenting, no adoption agency). `<title>`, `<script>` and `<style>` are left out of the tree.
- `css.blood`: rules, selectors with specificity, nesting, `@layer`, `@media`, `@supports`,
  `@property`, `@container` width ranges. Named containers and `@keyframes` are reported.
- `value.blood`: lengths, `calc()`, `min()`, `max()`, `clamp()`, every colour notation but relative
  colours, `color-mix()`. `ch`, `ex`, `lh` and container units are not supported.
- `style.blood`: matching, the cascade, inheritance, custom properties, a browser sheet, and computed
  values as a typed `Style`. Layout asks for one element at a time, parents first, and passes the
  width of the nearest container.
- `inspect.blood`: computed styles as JSON.
- `main.blood`: `leech check PAGE`, `leech style PAGE W H`, `leech text FONT TEXT OUT.png`.

Computed styles agree with Chromium on all ten pages: about 45,000 values, none different. Not
counted: sizes that need layout, 35 elements on `08-container` that wait on a container's width, and 31
values on native form controls (listed in `bench/styles.py`). `subgrid` on `07-grid` is reported as not
supported. Longest fuzz runs after the last change: 57,000 damaged pages for the parsers, 41,000 damaged values and
20,000 damaged pages for the cascade, no failures.

Next, in order:
1. `layout.blood`: block, inline text with wrapping, flex, grid (`repeat(n, minmax(0, 1fr))`),
   absolute; `@container` answered while laying out. Then tables and form controls.
2. `paint.blood` over the `svg` package's rasteriser: backgrounds, gradients in oklab, rounded
   borders, blurred shadows, inline SVG, opacity, clipping. Then `leech render HTML PNG W H`.
3. `leech inspect` (JSON: boxes, and which rule won), then the C ABI, then a call into it from a program that is not Blood.

Start with `08-container` and `01-social`, the pages where Blitz is furthest off.

## Measuring

`bench/pages` holds ten self-contained Tailwind 4.3.5 pages and `bench/chromium` how headless Chromium
drew them with the fonts in `bench/fonts`. `bench/tailwind/gen.py` makes the pages.

    python3 bench/compare.py --time -- ./leech render {html} {png} {w} {h}

    python3 bench/styles.py

The second one compares every computed style with the Chromium on this machine.

Blitz 0.3.0-beta.8 at `5a130bc`, share of pixels off: 01 17.66%, 02 3.11%, 03 1.60%, 04 0.96%,
05 5.98%, 06 1.28%, 07 4.03%, 08 30.90%, 09 0.50%, 10 2.35%. On a 2-core cloud VM: Blitz 32 ms cold,
21 MB, 13 MB binary; Chromium 209 ms, 196 MB, 261 MB on disk. **Times from that VM can't be compared
with another machine**: measure Blitz (`bench/blitzshot`) and Chromium again before claiming a speed.

What Blitz got wrong on these pages, so ours should not: container queries missing; wrong angle for
corner gradients on boxes that are not square; SVG icons vanish when `currentColor` is `oklch`; no
ellipsis or line clamp; no backdrop blur; grayscale; blur cut off; `::first-letter`; select and
placeholder not drawn; inline badge radius. What it got right: separate crates for dom, html, paint
and net, providers supplied by the host, a very fast cold start.

## Traps

- A view of a local inside a loop often fails with `view_escapes`. Take an owned copy first:
  `let part: str = s[a..b].clone()`, then pass `part`.
- Closures only work as direct call arguments. `priv fn Type.method` is private to its file.
- Slicing a `str` off a character boundary traps. An unclosed bracket can end the text on one: use
  `inner_end`, never `past_close(..) - 1`.
- `svg` gradients interpolate in sRGB, so give oklab gradients many stops worked out beforehand.
- `svg` has no CSS: turn `currentColor` and classes into hex before handing an SVG over. It has no
  path clipping, masks, filters or dashes.
- Fuzzing runs in a VM with a memory limit, so a fuzz test that builds a whole `Cascade` stops after some
  30 cases. Take a plain `seed` for those and sweep them natively, as `style_tests.blood` does.
- `flex: 1` has a basis of `0%`, which counts as `content` where the height is open. `Style.basis` holds
  it as zero pixels, so the difference still has to be made in layout.
- `currentcolor` is passed down as a word, not as a colour: it is `Ink.Auto` until painting.
- Don't use `ui`: on Linux it brings HarfBuzz, FreeType, Fontconfig and wgpu.
- Reports must be true: say what was measured, where, and what was not tried.
