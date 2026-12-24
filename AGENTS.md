# leech

An HTML and CSS renderer written in Blood, made to be embedded in other apps and to be useful to
agents: small, and it lives in a host. The question it answers is whether Blood can do this, so
build it rather than re-argue whether to. What was learned before the code is in
[docs/findings.md](docs/findings.md); read it before starting a new module.

Written against Blood 0.0.20 (`sh install.sh --version 0.0.20`); newer versions are
untried. Run `blood guide` for syntax, `blood guide list` for topics.
`./check.sh` must pass before any change lands.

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
- `css.blood`: rules, selectors with specificity, nesting, `@layer`, `@media`, `@property`,
  `@container` width ranges. `@supports` is always taken as true. Named containers are reported.
  All ten bench pages parse with no problems reported. One fuzz run of 87,577 damaged inputs ended
  without a failure; it has already found one crash, so keep fuzzing after changes.
- `main.blood`: `leech check PAGE`, `leech text FONT TEXT OUT.png`.

Next, in order:
1. `style.blood`: selector matching, the cascade (important, layers, specificity, order),
   inheritance, custom properties with `var()` fallbacks (an empty fallback is valid) and `@property`
   initial values, `calc()`, `oklch()`, `color-mix()`, a user-agent sheet.
2. `layout.blood`: block, inline text with wrapping, flex, grid (`repeat(n, minmax(0, 1fr))`),
   absolute; `@container` answered while laying out. Then tables and form controls.
3. `paint.blood` over the `svg` package's rasteriser: backgrounds, gradients in oklab, rounded
   borders, blurred shadows, inline SVG, opacity, clipping. Then `leech render HTML PNG W H`.
4. `leech inspect` (JSON), then the C ABI, then a call into it from a program that is not Blood.

Start with `08-container` and `01-social`, the pages where Blitz is furthest off.

## Measuring

`bench/pages` holds ten self-contained Tailwind 4.3.5 pages and `bench/chromium` how headless Chromium
drew them with the fonts in `bench/fonts`. `bench/tailwind/gen.py` makes the pages.

    python3 bench/compare.py --time -- ./leech render {html} {png} {w} {h}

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
- Don't use `ui`: on Linux it brings HarfBuzz, FreeType, Fontconfig and wgpu.
- Reports must be true: say what was measured, where, and what was not tried.
