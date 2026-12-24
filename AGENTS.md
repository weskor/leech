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
  Inter (CFF) and DejaVu Sans Mono (glyf). **No tests of its own yet**; nested CFF subroutine calls
  are limited in depth but not in total work, so a hostile font can still be slow.
- `shape.blood`: glyph substitution from GSUB for text from left to right: `ccmp`, `locl`, `rlig`, `liga`, `clig`,
  `calt`, and `tnum` when asked. All kinds of lookup but reverse chaining. `letter-spacing` turns off `liga`, `clig` and
  `calt`, as in Chromium. Always the `latn` script and its default language. The work is counted, and past
  the limit (2048 steps a character) the rest is left as it is, without a report.
- `html.blood`: tokenizer and tree with source lines. Not the full HTML parsing algorithm (no foster
  parenting, no adoption agency); a page always gets its `<html>` and `<body>`, a table its `<tbody>` and `<tr>`. Nesting
  stops at 512, as in Chromium, with a report. `<title>`, `<script>`
  and `<style>` are left out of the tree.
- `css.blood`: rules, selectors with specificity, nesting, `@layer`, `@media`, `@supports`,
  `@property`, `@container` width ranges. Named containers and `@keyframes` are reported.
- `value.blood`: lengths, `calc()`, `min()`, `max()`, `clamp()`, every colour notation but relative
  colours, `color-mix()`. `ch`, `ex`, `lh` and container units are not supported.
- `style.blood`: matching, the cascade, inheritance, custom properties, a browser sheet, and computed
  values as a typed `Style`. Layout asks for one element at a time, parents first, and passes the
  width of the nearest container.
- `layout.blood`: blocks with meeting margins, lines of text, flex, positioned boxes, `@container`
  answered while laying out, `::before`, `::after`, `::first-letter`, ellipsis and line clamp, form
  controls. Boxes hang in one list of `Frame`s; `lay` answers with a height and remembers its last answer.
- `grid.blood`: placing, track sizes, `auto-fill`, `subgrid` for rows. `table.blood`: column widths, spans,
  shared borders, captions.
- `picture.blood`: PNG, JPEG, GIF, WebP, BMP and QOI through the `image` package, and SVG. The host calls
  `wanted_pictures`, reads the bytes and passes a `read_picture` for each; `data:` URLs need no host.
  Layout uses only the header; painting unpacks, a JPEG at a half to an eighth where that is enough. Photos
  are turned upright by their EXIF. `object-fit`, `object-position`, `background-size`, `-position` and
  `-repeat`, also for gradients. A lost picture leaves its `alt` text.
- `paint.blood`: stacking order, borders, shadows, clipping, transforms, layers, text, list markers, SVG
  through the `svg` package. `pixels.blood`: gradients in any colour space, blur, filters, blend modes.
- `check.blood`: `find_faults`, for what is wrong with a page that is drawn as it asks: `overflow`, `wide` (the
  page scrolls sideways), `clipped`, `shortened` (an ellipsis), `contrast` (WCAG 2, AA) and `hidden` (covered,
  or in the colour of its background). Contrast comes from painting the page without its text and with a block
  for every letter. It leaves alone what is placed by hand, disabled controls, and text for screen readers.
- `why.blood`: which declaration won each property, by running the cascade a second time with `Cascade.watched` on.
  Every finding has `from`: the declarations behind it, through inheritance and `var()`. `inspect` lists for each
  box the author's rules that count, with the declarations that won. Colours of pseudo-elements are followed in
  findings only. `inspect` leaves out the browser's rules and custom properties that nothing on the element takes.
- `inspect.blood`: computed styles, boxes with their rules, problems and findings as JSON.
- `page.blood`: `Page`, what a host works with: fonts, HTML, window and pictures in; `report`, `inspect`, `styles`,
  `height` and `draw` (any rows) out. It lays out when an answer needs it and forgets that on a change.
- `cabi/`: the C interface over `Page`, a package of its own with `caps: []`. `leech.h` is written by hand and `check.sh`
  holds it against the generated one. Handles are checked numbers from `std.hot`; a trap answers 0 and costs the
  handle, not the host. `host.c` is the example and the test, `host.mjs` the same for WebAssembly.
- `main.blood`: `leech check PAGE [W H FONTS]`, `leech style PAGE W H`, `leech inspect PAGE W H FONTS`,
  `leech render PAGE OUT.png W H FONTS`, `leech text FONT TEXT OUT.png`.

Not there yet, and reported as such: text that runs from right to left or joins its letters, accents
written as characters of their own (only where the font joins the two), floats beside blocks, `position: fixed` and `sticky` as such, `text-wrap: pretty`, `srcset` and
`<source>`, colour profiles (reported for JPEG and PNG only), pictures in a mask, `<video>`, dashes, text, masks and clips inside an SVG, inline boxes with a filter, wavy and
dotted underlines, sliders and date fields. A moving GIF or WebP shows its first frame, without a report.

Computed styles agree with Chromium on all ten pages: about 45,000 values, none different. Not
counted: sizes that need layout, 35 elements on `08-container` that wait on a container's width, and 31
values on native form controls (listed in `bench/styles.py`). `subgrid` works for rows, and is reported for columns.
All 439 boxes that are not inside something scaled or rotated are within half a pixel of Chromium's, and
so are the 91 on `bench/more/pictures.html`.
Fuzzed after pictures came in: 12,000 damaged pages through layout and paint, without fonts and at 120 by 90,
and 20,000 damaged PNG, JPEG and SVG files. Before that 20,000 more pages, 57,000 for the parsers, 41,000
damaged values and 20,000 pages for the cascade. No failures.

Next, in order:
1. Dashes inside an SVG.
2. Text shaping: accents (Unicode composition and GPOS marks), right to left, scripts that join their letters.

Of the shaping: with HarfBuzz given the same characters, 45,000 short Latin texts in 150 installed fonts gave the same
glyphs, and so did Greek and Cyrillic (9,000 each). Over all 666 fonts, 50 of 39,960 differed, in three fonts: Noto Sans Duployan,
which grows past the limit, and Noto Sans Math, for a letter it lacks. Only glyph choice was compared, not places. 12,000 copies of
three fonts with damaged tables, mostly GSUB, caused no crash, the slowest taking a second for some 1,400 characters.

Of the checks: they look at text, and at boxes only for sticking out. A cut-off picture, text over other text, and
the contrast of icons are not looked at. Against Chromium on the ten pages and a page of faults, the 241 texts
on plain colours gave the same verdict, and the same contrast where it was too low, apart from a disabled button, which is skipped on
purpose; what is cut off was the same too, but for text pushed out of the window, which `scrollWidth` does not tell.

Of the C interface, on this desktop: the shared library is 2.6 MB and needs only libc and libm. A page drawn from C came out
byte for byte as from the command line, and so did four bench pages from WebAssembly in Node (3.2 MB, 1.1 MB
gzipped, no imports; fonts, page and picture took 0.13 s with Node's start). Reloading, resizing and reopening hundreds of times
kept memory level. Tried on Linux x86-64 only; the WebAssembly host is not part of `check.sh`.
600 random mixes of nested elements took at most 1.8 MB of stack.

## Measuring

`bench/pages` holds ten self-contained Tailwind 4.3.5 pages and `bench/chromium` how headless Chromium
drew them with the fonts in `bench/fonts`. `bench/tailwind/gen.py` makes the pages.
`bench/more` holds pages of our own, which only `boxes.py` compares.

    python3 bench/compare.py --time -- ./leech render {html} {png} {w} {h} bench/fonts
    python3 bench/styles.py
    python3 bench/boxes.py [--page FILE.html 1200 900]

The first needs numpy and Pillow (`uv run --no-project --with numpy --with pillow python ...`). The other two
compare every computed style and every box with the Chromium on this machine. Try `boxes.py --page` on a
page of your own as well: the ten pages no longer find much.

leech on 24 December 2026, share of pixels off: 01 0.16%, 02 0.13%, 03 0.11%, 04 0.26%, 05 0.11%, 06 0.40%,
07 0.07%, 08 0.09%, 09 0.07%, 10 0.08%. On a desktop with a Ryzen 7 9800X3D: 20 to 26 ms for a whole run including the
PNG, 14 to 23 MB, 2.9 MB binary, 1 MB of which came with the picture readers. What is left on 06 is a Japanese word no bench font has, Arabic, and
an italic that the machine behind the references had and `bench/fonts` lacks.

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
- `f.look(id)` borrows all of `f`. Before a call that takes `mut f`, copy with `.to_owned()`.
- Two outlines on top of each other leave slivers with the even-odd rule: draw a ring with `ring_of`.
- Canvases in `Painter.spare` must be empty. Give one back with the area it was used in.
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
- Functions that call themselves for every level of a page keep their locals small: what needs a `Style` or a canvas
  goes in an `@inline(never)` helper that is done before going deeper. A level cost 10 KB of stack before that.
- WebAssembly needs `wasm-ld` 23 (`BLOOD_WASM_LD`) and `BLOOD_CPU=-mno-simd128`: LLVM 23.1.5 crashes on `unpremultiply` in `image`
  with SIMD, and `--dev` makes a module that does not validate.
- Don't use `ui`: on Linux it brings HarfBuzz, FreeType, Fontconfig and wgpu.
- Reports must be true: say what was measured, where, and what was not tried.
