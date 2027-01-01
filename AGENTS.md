# fleam

An HTML and CSS renderer with a JavaScript engine, written in Blood, made to be embedded in other apps and to be useful to agents.
It was called leech until 27 December 2026. Lancet, a browser on top of it, has a repository of its own.

This file is the guide. What is known of each part stands in `docs/notes`: read the note of the part you are going to change, not all of them.

## What it has to be

- **A library first.** The core has no global state, does no I/O and has no native dependencies. The host passes HTML, sheets, fonts and images as bytes.
  A C ABI and WebAssembly on top, and a thin command line. Same input, same pixels, on every machine.
- **Never silent.** Anything a page asks for that is not supported or not valid becomes a `Problem` with its source line.
- **Answers, not only pixels.** JSON with boxes, computed styles, which rule won and where; checks for overflow, clipped text and low contrast.
- **Modern only.** Standards mode, today's CSS. No quirks, no legacy layout, but for a few attributes that pages of today still have (`is_read`) and the height of lines on pages of the type `transitional` (`is_lean`).
- **Small and fast.** Under 15 MB of binary, 50 ms cold start, 30 MB per page. Where a choice costs the same, take the one that lets the tree change and be laid out again.

## Rules

- `./check.sh` must pass before any change lands, `./check.sh wide` for changes in the cascade, the layout or `dom/`. Never two checks at a time: they use up to 9 GB.
- After a change in `dom/*.js` or in a comment `/// dom:` or `/// app:`: `sh bench/dom.sh`. After one in `/// js:`: `sh bench/tool.sh natives > js/natives.blood`.
- Mend causes, not single pages or tests. Every mend gets a test in the fitting `*_tests.blood`.
- Reports must be true: say what was measured, where, and what was not tried.
- Stay on the latest Blood (`workspace.blood` names it; `bench/tools` is a workspace of its own). Going to another is a commit of its own, with the speed before and after.
- New tools are written in Blood, in `bench/tools`. Tables or code of others get a line in `THIRD-PARTY-NOTICES.md`.
- `blood guide` gives the syntax, `blood guide list` the topics. Read [docs/notes/traps.md](docs/notes/traps.md) before the first change.

## Where to look

To find what is known of a file, function or property: `grep -rn NAME docs/notes`.

| Part | Files | Notes |
|---|---|---|
| Fonts, shaping, lines of text | `font` `woff` `vary` `shape` `place` `dye` `bidi` `lines` `hyphen` `feature` | [text](docs/notes/text.md) |
| Markup, tree, shadows, encodings | `html` `tree` `shadow` `doc` `names` `eastern` | [html-and-tree](docs/notes/html-and-tree.md) |
| Sheets, cascade, values, kept styles | `css` `style` `value` `ask` `renew` `mend` `cold` `groups` `typed` | [cascade](docs/notes/cascade.md) |
| Blocks, flex, grid, tables, columns, scrolling | `layout` `grid` `table` `float` `columns` `slots` `anchor` `reuse` `snap` `rare` | [layout](docs/notes/layout.md) |
| Painting, pictures, canvas | `paint` `clip` `layers` `depth` `picture` `pixels` `redraw` `canvas` `still` `avif/` `h264/` | [painting](docs/notes/painting.md) |
| SVG | `drawing` `label` `stencil` `effect` `arrow` `guest` `smil` `sway` | [drawings](docs/notes/drawings.md) |
| Transitions, animations | `between` `moves` `along` `motion` `swap` `dom/56-motion.js` | [motion](docs/notes/motion.md) |
| Form controls | `control` `gauge` `moment` `dial` | [controls](docs/notes/controls.md) |
| Files, order of scripts, lazy pictures | `files` `source` `dom/90-window.js` | [loading](docs/notes/loading.md) |
| What scripts see | `live*` (films that play: `live_film`) `pick` `dab` `url` `dom/*.js` | [dom](docs/notes/dom.md) |
| Frames, popups, history, workers | `live_frames` `live_workers` `within` `dom/57-*.js` | [windows](docs/notes/windows.md) |
| JavaScript and WebAssembly engines | `js/` `wasm/` | [js-engine](docs/notes/js-engine.md) |
| `Page`, command line, C | `page` `open` `web` `main` `cabi/` `tune/` | [hosts](docs/notes/hosts.md) |

A name without an ending is a `.blood` file at the top of the repository.

- [docs/agents.md](docs/agents.md): how to use Fleam as an agent (`fleam open`, `names`, `check`, `inspect`).
- [docs/notes/measuring.md](docs/notes/measuring.md): how to compare with Chromium, and the size and speed of the program.
- [docs/notes/results.md](docs/notes/results.md): what was compared and what came out, by date.
- [docs/notes/not-there.md](docs/notes/not-there.md): what is not supported.
- [docs/findings.md](docs/findings.md): what was learned before the code.

## Where to write

- This file stays a guide of under 100 lines. No results, dates or lists of what was mended go in it.
- What the next one could not guess from the code goes in the note of its part, in one or two sentences. Change what is no longer true instead of adding to it.
- Numbers of a comparison go in `results.md`, speed and size in `measuring.md`, each with its day.
- What changed is told by the commit messages.
