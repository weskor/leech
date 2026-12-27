# fleam

An HTML and CSS renderer written in Blood, made to be embedded in other apps and to be useful to
agents: small, and it lives in a host. The question it answers is whether Blood can do this, so
build it rather than re-argue whether to. What was learned before the code is in
[docs/findings.md](docs/findings.md); read it before starting a new module.
Until 27 December 2026 it was called leech, as older commits have it. A browser on top of it, Lancet, is to have a repository of its own.

Written against Blood 0.0.23, and to stay on its latest version. `workspace.blood` names the one that is used; `blood toolchain install VERSION`, `blood toolchain use VERSION` and
`blood pkg update` go to another, in a commit of its own, with the speed before and after. Run `blood guide` for syntax, `blood guide list` for topics.
`./check.sh` must pass before any change lands.

The renderer is the first part. It is to grow into a full engine, JavaScript included: a small,
focused one for today's web, not one that carries years of compatibility. The JavaScript engine is there (`js/`), and
pages run their scripts with `App` (`live.blood`), from C and WebAssembly too. Where a choice costs the same, take the one that lets the tree change and be styled and laid out again.

## What it has to be

- **A library first.** The core has no global state, does no I/O and has no native dependencies. The
  host passes HTML, style sheets, fonts and images as bytes. C ABI (cdylib, staticlib, header) and WASM on top, and
  a thin command line. Same input, same pixels, on every machine.
- **Never silent.** Anything a page asks for that is not supported or not valid becomes a `Problem`
  with its source line. This is the main thing Blitz gets wrong.
- **Answers, not only pixels.** JSON with boxes, computed styles, which rule won and the source line
  of every element; a check for overflow, clipped text and low contrast; stable element references.
- **Modern only.** Standards mode, today's CSS as Tailwind 4 writes it. No quirks, no legacy layout, but for a few attributes that pages of today still have (`is_read`).
- First targets: under 15 MB of binary, under 50 ms cold start, under 30 MB of memory per page.

## Where it stands (26 December 2026)

Done:
- `font.blood`: cmap 4 and 12, hmtx, `glyf`, CFF and CFF2 outlines, also of fonts in parts, as the large Chinese and Japanese ones are (`cff_part`). A letter may take 200,000 steps, no more.
  Its only tests are those in `files_tests.blood`.
- `files.blood`: what a page asks for next to pictures: sheets by `<link>` and `@import`, and fonts by `@font-face` (`unicode-range`, `local()`, the
  `-override`s, `size-adjust`). The host asks `wanted` for names and answers with `add_file`, until nothing is left. Names in a sheet are as seen from the page
  (`resolved`). Lines of a sheet are counted from `FILE_LINES` times its number, so a line says which file it is in: `place_of`.
  Which fonts and instances a page needs is found out once, by styling all of it (`Faced`, `wishes_of`), and added to after a layout when that had other text (`Faced.more`); then it is laid out once more. Names on the page start from its first `<base href>` (`Dom.base`).
- `woff.blood`, `brotli.blood`, `brotli_data.blood`: WOFF and WOFF2. No collections. Checked: 66 fonts packed with `woff2_compress` came back with the same
  127,590 glyphs, and 96 texts packed with `brotli` byte for byte.
- `vary.blood`: variable fonts with `glyf` or CFF2 outlines (`gvar`, `blend`, `HVAR`, `MVAR`, `avar`, the other features of GSUB, kerning by weight); an instance is a font of its own without the bytes, at most 500 a page (rtings.com asks for more than 100).
  The bytes of every file stand once in a list of fonts: in the font of the host, or in an entry no text can get (`file_entry`), and `Font.from` says where. So all that reads letters takes a `Type`, which `type_at(fonts, k)` gives: `own` is the font, `d` the bytes. A font taken out of its list cannot draw. `opsz` follows the size of text. Bold letters for a font without them are made here too, as Skia does.
- `shape.blood`: which glyphs a text takes, from GSUB, as HarfBuzz does it: accents joined or parted, the forms of
  letters that join, ligatures, and `tnum` when asked. Every kind of lookup, in the rules of the text's own script and
  the default language. `letter-spacing` turns off `liga`, `clig` and `calt`, as in Chromium, and does not pull joined letters
  apart. The work is counted, and past the limit the rest is left as it is, with a report.
  On a live page a plan keeps what was shaped by it (`Plan.done`, at most 10,000 letters), by the characters, their groups and `split`; what the shaping newly goes by has to go in `asked_as`, and what is asked of a glyph afterwards in `Cast`.
  Most of the rules of a font are passed by: `Lookup.starts` and, per table, `RulePart.starts` have 256 bits for the glyphs they can start at, `meets` holds those against all glyphs of the text, and `next_sure` asks for the second glyph before anything is made. `Type.plan` is there only while text is shaped, and `Font.common` has the glyphs of ASCII.
  On 26 December 2026 that and `b16` in one look took the page of Wikipedia from 24.3 to 17.4 thousand million instructions, that of rustdoc from 11.3 to 9.0. 620 pages of random text, each in one of the fonts of this machine, came out the same to the pixel as before.
- `dye.blood`: letters in colour: pictures in the font (`CBDT`, `sbix`; never tried with a real font of the latter) and `COLR` 0 and 1, variable ones too. Letters only in an `SVG ` table are reported. Each is drawn once on a canvas of its own (`Stamp`, 500,000 pixels are kept, in `Page.stamps`, lent to `Flow.stamps` and `Art.stamps` while something is drawn),
  so whoever draws letters asks `is_dyed` first and goes by `stamp_for`; a `Painter` that is made anew needs the stamps handed over. A font without such letters has no `Dyes` and pays nothing. A page of 60 emoji at 12, 16, 24, 48 and 100 pixels has no pixel off by more than 25 of 255 beside Chromium, and all 304 boxes are the same (27 December 2026).
  On purpose different: with a stroke, layers in the colour of the text have that of the fill, as web-platform-tests ask and Chromium does not.
- Which font an emoji gets is settled in `pick_fonts` (`Mien`): by the sign behind it, `font-variant-emoji`, or what it is by itself. A font of the host for emoji (`is_emoji`) never stands in for plain text, wherever it is in the list. Digits stay text with `font-variant-emoji: emoji`, where Chromium takes the wide ones of the emoji font.
  `Page.needs_emoji`, `App.needs_emoji` and `fleam_needs_emoji` say that a page has emoji no font shows, so that a host can wait with those 10 MB; `fleam open` does. Scripts that measured before that saw the width of the box for a missing letter.
- `palette.blood`: `font-palette`, `palette-mix()` and `@font-palette-values`. Only painting goes by them. `palette_part` checks a descriptor for sheets and for scripts (`CSSFontPaletteValuesRule`). Without a report: a rule for a family without a name (`font-family: ""`).
- `feature.blood`: `font-feature-settings`, `font-variant-*` with the names of `@font-feature-values`, and `font-kerning`, turned into one text of wishes; every font keeps a plan per script,
  direction and wish. Raised letters come from the font or not at all, with a report.
  Small capitals that a font lacks are its capitals at 0.7 of the size, in whole pixels (`make_small` in `lines.blood`, `Cell.small`, `SMALL_CAPS`), as in Chromium, unless `font-synthesis-small-caps` says no. `unicase` makes only capitals smaller, `petite-caps` does as `small-caps`, and `titling-caps` nothing.
- `place.blood`: where glyphs go, from GPOS, the old `kern` table, or by the size of the accents where a font has neither. One
  difference from HarfBuzz on purpose: an accent on an accent that moves goes along.
- A `kern` table with more than 10,920 pairs is not read, as browsers throw it out: its length does not fit in the font.
- `unicode.blood`, `unicode_data.blood`: what a character is. `perl bench/unicode.pl > unicode_data.blood` writes the tables.
- `bidi.blood`: the order of text that runs both ways. `lines.blood`: from the text of a block to glyphs in order: fonts,
  directions, scripts, shaping across elements without edges, and the pieces of inline boxes in such a line.
  Where a line may end comes from `break_data.blood`: what Chromium does with every character but those of rare scripts, put in groups. `python3 bench/breaks.py > break_data.blood` writes it.
  Whether a word may be broken goes with each letter (`Cell.loose`), as part of a line may have `nowrap`.
- Soft hyphens: `Cell.shy` is the width of the hyphen, which is there only when the line ends at it. The widest line, the narrowest width and evened-out lines count it.
- `hyphen.blood`, `hyphen_data.blood`: `hyphens: auto` for English by TeX's American patterns (`python3 bench/hyphen.py .../hyphen.en > hyphen_data.blood`) and some 110 common words by themselves. Words with
  a capital, digit or apostrophe stay whole, and the last word of a block goes to the next line first, as in Chromium. `Cell.parted` marks such places. `boxes.py` can't check this: the Chromium of this machine has
  no dictionary in a new profile.
- `font-size-adjust`: `TextStyle.size` has it in it during layout and `grown` says by how much; `Cascade.style` takes it out again before anything is passed down. `line-break` is `splits_asked` in `layout.blood`; some
  of its rules hold for `lang` `ja` and `zh` only (`TextStyle.tongue`).
- `calc-size()`: `Style.sums` keeps the calculation as text, and `box_sum` works it out when the size it starts from is known. `spans_in` answers without it. `initial-letter`: `raise_letter` makes the letter a
  float and `trim_letter` cuts it to its ink; `Frame.push` moves the lines down, and is below 0 without such a letter.
- `direction`, `dir`, `unicode-bidi` and all names for the start and end of a line. A box from right to left is laid out as one from
  left to right with its sides swapped, and `turn_kids` turns the places around at the end.
- `html.blood`: tokenizer with source lines. Knows the names of some 440 characters and reports others; the oldest names count without a `;` too (`is_oldest`), and `&#146;` and the like go by windows-1252, as in browsers. A page without a doctype is
  drawn by today's rules, with a report, and attributes such as `bgcolor` are left alone.
- `tree.blood`: the tree by the steps of the HTML standard: marks that go on in the next block, what stands wrong in a table, templates. A page always
  gets its `<html>`, `<head>` and `<body>`. Nesting stops at 512, as in Chromium, with a report; what a table needs is opened past that (`need`).
  `<script>` and `<style>` are in the tree without their text. Of 10,000 random pages 37 trees differ from Chromium's, those looked at by HTML inside an SVG or formula.
- `shadow.blood`: shadow trees from `<template shadowrootmode>`. `Dom.nodes` is the tree as it is shown: a host has the kids of its shadow, a `<slot>` what was put in it. What
  selectors go by, the tree as it is written, is beside it in `Written`, and every rule knows the tree it stands in (`Rule.tree`). `:host`, `:host()`, `:host-context()`, `::slotted()`,
  `::part()` and `exportparts`; the page goes before the shadow, but not when it is `!important`. What is not shown stands at the end of `nodes`, so those are not all in the order of the page.
- A sheet that many shadows take over (`adoptedStyleSheets`, or a `<style>` with the same text) is read once and serves all of them: a club (`Sheet.clubs`, `CLUB + n` in `Rule.tree`, `club_of`, `fill_clubs`). What a rule is for is asked by `counts_in` and `trees_near`, never by comparing `Rule.tree` with the number of a tree. Such a sheet is lent by the `Doc` (`Doc.adopted`, `lend`, `lent_sheet`, `drop_lent`).
  The front page of IBM has 200 components with 10 to 20 sheets each; it never ended before that and takes 8 s and 430 MB now, still much (27 December 2026).
- `css.blood`: rules, selectors with specificity, nesting, `@layer`, `@media`, `@supports`,
  `@property`, `@container`, `:nth-child(.. of ..)`. What is written for other browsers (`-moz-`, `-ms-`, `-o-`) goes without a report. `:has()` is worked out for the whole page before anything is styled.
  A list of selectors may be 1 MB as it is written, as sites have them of 88 KB. `parted` puts a space between numbers that stand together, as in `.3em.4em`.
- `zone.blood`: `@scope`, with the nearer scope first. `bend.blood`: `min()`, `max()` and `clamp()` in each other, as a line with bends in it. `clamp.blood`: `-webkit-line-clamp` over the lines
  of several blocks. It works in a `-webkit-box` that goes down only, as in Chromium; `line-clamp` is reported.
- `ask.blood`: conditions of `@media`, `@container` and `sizes`, read once and answered for any size. What is not understood is neither
  true nor false. A still page is one without motion (`prefers-reduced-motion: reduce`); a live one has motion unless the host turns it off. Style queries of containers ask the nearest element, or the nearest of that name (`Scope.names`); scroll queries are reported.
  `if()` is filled in before `var()` (`filled_in` in `style.blood`), with the same conditions. In its `media()` only features count, as in Chromium.
  `welcoming` turns a condition into what the page asks: one that moves has motion, a live one has `scripting: enabled` and `update: fast`.
- `value.blood`: lengths, `calc()` and most of its functions, every colour notation, `color-mix()`, colours made from others (400 random ones as in Chromium). `min()`, `max()`
  and `clamp()` of percentages and pixels stay open as `Size.Bound` until the base is known: one limit on each side, more is refused.
- `style.blood`: matching, the cascade, inheritance, custom properties, a browser sheet, and computed
  values as a typed `Style`. Layout asks for one element at a time, parents first, and passes the
  width of the nearest container.
- `groups.blood`: what few elements have stands in parts of `Style` and `TextStyle` by themselves (`turn`, `grid`, `item`, `flex`, `ground`, `pen`, `rest`, `odds` ..), each a list of none or one. That made a `Style` 2,000 bytes in place of 6,720, its text 600 in place of 1,672 (26 December 2026). `s.pivot()` reads and
  answers with the usual value when the part is not there; to write, open it first: `s.open_turn()`, then `s.turn[0].pivot = ..`. Never write or index `s.turn[0]` without knowing that it is there. A new property that few pages use gets a field and a function in a part, not a field in `Style`; its arm in `set` and in `lies_between` opens the part, and what is
  only painted goes in `paint_as`. `Style.settle` takes out parts with only usual values, as `==` between styles, twins and `Kept` go by it: `finish` calls it, and whoever changes a style after that and has it compared or kept has to do so as well. Functions for lists and for `back` copy them: in a loop that is run often read `s.grid[0].rows`, and ask `count_filters()`
  and the like for how many. Counted field by field on 10 saved sites: none of what stands in a part had another value than the usual one in more than an eighth of the styles on average, though `alternates` has on MDN (88%). A `background` without pictures keeps no lists (`Layers.drop_usual`), so an empty list and one usual value are the same.
- `rare.blood`: what few boxes have is in `Frame.rare`, a list of none or one, in the same way: `one.legend()` reads, `one.set_legend(..)` writes and leaves the group shut for the usual value, lists are read as `one.rare[0].guests[k]` after `count_guests()`, and written after `open_rare()`. Opening it for a usual value costs all boxes the memory
  that this saves: two thirds of them had it open at first, for the gaps of grids. A new field that few boxes use goes there; `python3` scripts wrote the functions once, now they are kept by hand.
- Elements with the same kind, rules, container and surroundings share a style (`Twin` in `style.blood`), and in the layout even the same place in `Flow.styles` (`Cascade.settle_at`, `add_same`). So nothing may change a style in
  On a still page a style with an animation has no twins, but only when the animation has a name (`moves_some`): many sheets give `*` an `animation-duration` for those who want no motion, and on Wikipedia that made every style stand by itself (127 and 56 MB). `Scope.early` says that nothing among custom properties waits for the font or the colour (`settle_typed`), so that they are gone through once.
  On 26 December 2026 all of this took the front pages of 20 sites, without scripts, from 22.2 to 19.1 thousand million instructions and from 51.6 to 43.1 MB on average.
  `Flow.styles` that could be somebody else's: what does (tables with shared borders, tied boxes, controls) is kept out by `whole` in `add_one`. What a style newly comes to depend on has to go in `says_nothing`, `is_lonely` or `Twin`. Parts of drawings, pictures and other elements that say something of their looks in attributes have twins by what those say (`extra_of`); these
  serve what is kept from before the layout only, and an attribute that a style newly goes by may not be in `is_mute`. One declaration that needlessly counts as lonely on `*` makes every element keep a style of its own: that took 1.1 GB on a page of MDN, now 390 MB. On the saved front pages of Linear, NPR and MUI with their scripts the twins by attributes took the peak from 522 to 311 MB, 591 to 414 and 409 to 339 (26 December 2026).
- `cold.blood`: `Cold` is a style packed to what is not the usual value, some 150 bytes in place of 2,000, with its parts as they are. What was kept (`Kept.own`), twins and `Moving.goals`, `.was` and `.held` are packed; to look into one `open()` it, which takes some 2,000 steps of the machine and more, so look at what stands beside it first (`Twin.sized`, `.waits`, `.own_scope`).
  `Cascade.open_twin` keeps the last 64 twins open. What slid since (`Own.slid`) goes over the packed one, so no frame packs a style. A new field of `Style` or `TextStyle` goes in `cold_of` or `put_words` and in `open` or `read_word`, with a number of its own; the compiler and `cold_tests.blood` see to that.
- `Cascade.filled` is for `::before` and `::after`: rules that put nothing there (no `content`, `all`) are passed by, so that most elements get no style for them. `Ready.tells` remembers of every rule whether it has something to report (`LOUD`), as that is to be said also when nothing is there. What is wrong in a rule with `var()` or `attr()` can be another thing on every element, so those are never passed by.
- `Given.pack`: on a live page the text of a sheet over 4 KB is packed once it was read; ask `whole()` for it, and `moves` and `faults` for what was looked for in it often. On 26 December 2026 all of this took the peak of web.dev from 136 to 116 MB, of Nuxt from 122 to 105 and of NPR from 175 to 166. Of 13 saved sites nine took 0.2 to 9% fewer instructions, and GitHub, Vercel, web.dev and Lit up to 0.6% more.
- What a layout does not have to do again: sheets are read once and kept (`Reading`, `Page.read`) until the text of one, the window or the base changes; what the page asks the host for is kept as well (`Page.needs`), as pictures and fonts that come
  in do not change it; and what is styled before the layout, for counters and fonts, is kept for it (`Kept`, `Cascade.keeping`). Rules are filed by pseudo-element and by class, `id`, kind or that of the parent (`keys_of`), and a condition that
  stands in many rules, as `:where(.dark, .dark *)`, is worked out for the whole page at once (`Known`). On 25 December 2026, in processor time: a change on a page of 2,000 rows of four elements went from 110 to 34 ms, one on the saved front
  page of Tailwind (2,500 elements, 5,800 selectors) from 155 to 77, and to open that one live, with its 52 pictures, from 8.9 s to 0.23 s.
- Custom properties of an element that come to the same are kept once (`Cascade.scope_at`, and `scope_by` for the same rules at the same place). Past 40 MB of them all is styled again (`MOST_SCOPED`). A box with a `container-name` has a `Scope` of its own.
- `Ready` in `style.blood` holds what follows from the rules alone and goes from one cascade to the next. A page is styled for its counters only when a rule with one is for something on it (`Cascade.reaches`).
- `renew.blood`: on a live page styles stay from one layout to the next. The new `Dom` is held against the old one, element by element (`compare_pages`, by the numbers of the `Knot`s): what the element is itself, and what rules can see of what
  is around it (`Facts`). An element that changed is styled again by itself, and all in it and behind it only when a part of a selector before the last says something else of it. What an element hands down has a number (`Kept.look`); its kids are
  styled again when that is another one, and what is in a container when its size is (`Holder.mark`). Another window or other sheets, a change of `<html>`, or a `@scope` without a selector: all is styled again. For other `@scope`s an element is held against `Facts.zoned` as well, once as `:scope` and once as another one, and what is in it is styled again when one starts there (`starts_zone`) or says something else. `read_zone` gives those that say the same one number: Notion had some 130 and keeps 25.
  On 26 December 2026 that took Notion from 282 to 69 thousand million instructions. With shadows an element is held against itself in the tree as it is shown and as it is written, and a host from inside its shadow too. A shadow that comes or goes leaves the styles of the others alone (`same_trees`). When the page has another shape, `Lists` hands on what `:has()` and `:nth-child(.. of ..)` came to where nothing that changed can touch it (`still_listed`, `asks_itself`; never with shadows), and rules are filed again only for classes and `id`s that are new (`Ready.there`, `Ready.file_by`): that took nvidia.com from 50.5 to 44.7 thousand million instructions (27 December 2026). What a style newly comes to depend on has to go in
  `kept_for` as well. For an `<img>` in a `<picture>` and for `dir=auto` `alike_itself` compares what comes of them (`same_sources`, `reads_back`). The test in `renew_tests.blood` holds changed pages against new ones: sweep it with `--seeds` after any change in the cascade. On the front page of Tailwind a change now takes 35 ms (77 before), of which 15 styles are made again in place of some 2,600.
  What was found out about the page as a whole (`Places`: `:has()`, `:nth-child()`, `:root`, long `:where()`s) is handed on when the new page has the same shape and nothing any selector asks for changed (`same_shape`), and classes are taken apart anew only where their text is another one (`names_of_class`).
  States such as `:hover` are held against the rules only where one can have changed (`may_turn`). With this and with columns that go along, a change of one style took, in million instructions, before and after on 26 December 2026: Wikipedia 285 and 68, Tailwind 105 and 52, Stripe 76 and 60, MDN 62 and 37, GitHub 51 and 29, React 41 and 27.
- `mend.blood`: when sheets changed, only the texts that are new are read (`Reading.mends`, `mend`), put in their place among the rules, and what became of the old ones is handed on (`Turned`, `what_became`), so that styles of elements that no changed rule is for stay (`renewed`). `Reading.parts` has what every text gave (`Read`), `Page.came` the names of linked files that came. All is read again with
  `@property`, `@font-face`, `@counter-style`, `@position-try`, `@font-feature-values`, `@scope` or `if()` in what changed, another order of layers, or other `@keyframes` of the same name. What a rule newly brings with it beside its declarations has to go in `Read` or be refused in `goes_in`. When less than a quarter of more than 200 elements would stay, all is styled afresh; when 40% of a page of more
  than 400 changed, the old layout is let go before the new one is made. `Cascade.drop_twins` takes out twins nobody goes by any more. After changes sweep "styles that were kept".
- `reuse.blood`: a new layout of a live page takes over the frames of elements in which nothing changed. `Page.unlay(true)` keeps the last layout (`Spent`), `compare_old` finds what is the same by `Cascade.since` and `Cascade.last`, `take_over` and `move_over` move the
  frames, `wake` has one laid out from the inside after all, and `say_again` repeats its reports. `Frame.aged` is 4 for a frame that was taken over. The test "that takes over" holds such layouts against new ones: after changes in layout sweep
  `blood test --seeds 0:5000 --engine native --release -k "that takes over"`.
  A new field of `Frame` or `Rare` that holds the number of a frame has to go through `later` in `move_over`, one that holds the number of a style through `drop_styles`. What a frame remembers and goes by what is around it (floats, the height of the parent, `Frame.tall`) has to be refused in `stays_out`
  or `fits_here`, or forgotten in `part_from`, `told_height` or `inner_spans`. What a layout newly takes from the `Dom` beside its nodes (as `Dom.parts`) is compared in `alike_itself`.
  An inline element that is torn by blocks goes along with the box that holds its pieces, never by itself; `Flow.unjoined` has the size its first piece had before `join_torn`.
  A box with columns goes along only as a whole, cut as it is, with its `Pieces` (`columns_hold`): not with something in it that is out of the flow, a table, columns in columns, `column-span` or lines in its gaps. `Old.firsts` remembers where the first letter of a box is; when a container is filled anew that is looked for again (`look_anew`), and frames of others may stand in between.
  `Frame.shoved`: its own lines were moved by scrolling. `Frame.lent`: the first letter or the first line of a box further out is in it; `wants_first` keeps out what could come to hold one. `Page.before` holds places only while the styles stay in the layout (`save_before`).
  Three seconds of saved sites with their scripts, in thousand million instructions, on 25 December 2026 before all of this and on 26 December with it: GitHub 69 and 33, Nuxt 131 and 35, Chakra 232 and 44, Linear 111 and 50, npr 152 and 96. The rest is mostly their scripts.
  Million instructions for a change, on 25 December 2026, before `::first-line` was merged, without taking over and with it: a text on the front page of Tailwind 326 and 88, GitHub 683 and 283, Nuxt 452 and 130, 2,000 rows 1,668 and 105, a grid 470 and 54.
  Known: the last bit of a place can differ, so `shown` of a turned box may be 0.001 off from a new layout.
- `layout.blood`: blocks with meeting margins, lines of text, flex, positioned boxes, `@container`
  answered while laying out, `::before`, `::after`, `::first-letter`, ellipsis and line clamp, form
  controls, `aspect-ratio`, `align-content` on blocks. Boxes hang in one list of `Frame`s; `lay` answers with a height and
  remembers its last answer. `Room` says what a box may be high and whether percentages inside have a height to refer to.
- What a grid, flex box, table or stack of blocks works with is a record on the heap (`GridWork`, `FlexWork`, `TableWork`, `Stack`), with the steps before and after going deeper in `@inline(never)` functions.
  What a container leaves behind when it is remade is taken back by `let_go`, or emptied by `drop_old` after layout; more than 300,000 remade boxes give a report.
- `float.blood`: floats, `clear`, lines and blocks beside them, by Chromium's rules. `Flow.floats` is the list of the box that keeps them in
  and `Flow.at` the place in it of what is being laid out. A page without floats goes past all of this.
- `anchor.blood`: boxes placed by another one: `anchor()`, `anchor-size()`, `position-area`, `anchor-center`, `@position-try` and the ways to flip, `position-try-order`, `position-visibility`. Such a box waits
  in `Flow.late` until all else has its place (`tie_all`). Then `worked_out` fills in its style for the box it goes by, once for everything there is to try, and `place_out` says whether it fits. A declaration with
  `anchor()` is kept as text in `Ties.calls`. A fixed box tied to one of the page scrolls along with it. The words of `position-visibility` are `anchor-visible` and `anchor-valid`, no longer with an s after `anchor`. A name that is nowhere is reported.
  Without a name a popover goes by what opened it (`Dom.openers`), and `::before` and the like by their own element (`unnamed_for`). When the box it goes by is scrolled or sticks, a tied box follows (`Flow.roped`, `follow_all`, called at the end of `pull_all`), and is hidden while that is out of sight. A box further in has its place before one that goes by it.
  `Page.tying` (`Tying`) has what the next layout has to know: how far everything is scrolled, and which of the things to try fitted last (`fitted`), which is tried first and kept when nothing fits. After scrolling `picks_again` says whether a box has to choose anew, and then the page is laid out again (`pick_again`). `position-area` goes by all there is to scroll. The boxes that are
  hidden with `visibility` or hang on a hidden one are out of sight too. Without a report: names do not know in which shadow tree they were given.
- `wrap.blood`: `shape-outside`: shapes, boxes, pictures and gradients, `shape-margin` and `shape-image-threshold`. The outline of a float becomes straight pieces (`Outline`), and `edge_beside` says how far they reach
  along a line. A page gets 100,000 steps of a pixel for lines along shapes (`slides`), then a report. Only lines go by it: other floats and boxes that keep floats out go by the margin box, as in Chromium. Where a line does not fit it tries again one pixel down.
- `columns.blood`: `columns`, `column-fill`, `column-rule`, `break-*`, `orphans` and `widows`. All is laid out as one long column, then cut and moved: `all_of` goes over it to measure, and once more with `Cutting.real` to place. Columns that are balanced get higher by the least that was missing (`Cutting.low`) as long as a break is unwanted (`bad`)
  or there are too many (`full`). Flex, grid, tables and floats are parted too, and the head of a table with `break-inside: avoid` stands on top of every column (`Frame.again`). Borders and padding are never parted; a margin is cut off at the end of a column, but goes on in grids and flex columns. A box over two columns is painted once per piece.
- When a row of a grid or flex column starts right at the end of a column, `past_margin` moves it on, so what it lacked there has to be said to `Cutting.low` as well, or the columns come out too high.
- `slots.blood`: the columns themselves (`Pillars`: slots, rows, boxes over all columns). `column-height` and `column-wrap` let columns go on in a row below. Columns in columns are only asked for their height (`is_held`) and cut when those around them are. `mark_inside` says what is in a box, so that most are passed over whole; `foresee` may not nest (`Flow.foresees`). Every height that is tried tries others for the columns inside, so past a million pieces (`MOST_CUT`) all that is left goes by a guess, with a report; none of 2,827 pages of web-platform-tests with columns or breaks gets to a tenth of that.
  Boxes out of the flow go by the long column and are cut after it (`cut_loose`); `column-span` works at any depth.
  Reported: `text-box` on a box with columns (only the first and last are trimmed), boxes placed by one that is parted, lines in the gaps of parted flex boxes and grids, floats that go on with lines beside them, boxes that go by a torn inline element, `overflow-x: clip` by itself.
- `gap.blood`: lines in the gaps of columns, grids and flex boxes: `column-rule`, `row-rule`, `rule`, `rule-break`, `rule-overlap`. `rule-inset` and `-visibility-items` only with their first value.
- An inline element with an effect (`filter`, `mask`, `clip-path`, `opacity`, `mix-blend-mode`, `z-index` ..) is drawn as one thing over all its lines, out of the block that holds them: `paint_apart` in `clip.blood`, `drawn_by` in `paint.blood`.
- Lines under, over and through text are in `paint.blood`: every `text-decoration-style`, with the thickness and place of Chromium at 24 sizes of text (solid ones
  to the pixel). Those through the text go over the letters. `-webkit-text-stroke` is there too. `:in-range`, `:out-of-range` and `:default` are worked out from the page; a number field
  without limits is in neither range, as the standard says, where Chromium has it in range.
- `text-box` takes off what is above the first line and below the last. `text-wrap: pretty` breaks the last four lines again where one short word would
  stand alone, as Chromium does. `balance` takes the least sum of squared room left over (`even_lines`), up to the first forced break and for at most six lines;
  fewer than four words before a `<br>` stay as they are. With `pretty` the text before each `<br>` is broken by itself.
- `grid.blood`: placing, track sizes, `fit-content()`, `auto-fill`, shared baselines, `subgrid` both ways. `named.blood`: named lines and areas,
  `grid`, `grid-template` and `grid-area`. Lines before the first one make tracks there (`Columns.left` and `.up`). `table.blood`: column widths by Chromium's steps (`Wish`), `<col>`, `table-layout: fixed`, spans,
  shared borders, captions, and rows and cells for what stands loose in a table.
- `grid.blood`, more: tracks of `auto-fit` with nothing in them go, with their gaps (`folds_away`, `without`). `GridLines` keeps where the tracks lie, and `area_in` gives the part of the grid for a box out of the flow, also from deeper in it. A subgrid that runs the other way mirrors
  tracks and names, and its tracks may come below 0 with wide gaps. With `contain: layout` or `paint`, as a container or with `content-visibility` it is no subgrid (`shares_tracks`). `in_rows` is the height a row says it has, which shapes items with a ratio before layout.
  An item with a ratio and a height in percent gets its width from its row (`high_in_row`, `goes_by_row`, `waits_for_row`). `tracks_told` is what scripts hear of the tracks, so on a live page every grid keeps its `GridLines`. When a grid with a height has one row and one item, the row says its height before the item is laid out (`tell_rows`, `lies_low`).
- An item that is stretched and holds a picture or a box with a ratio whose height is a percentage gets its width by the height it will have (`leans_on` in `layout.blood`).
- Ratios: ask `has_shape` and `keeps_shape`; `shaped_width` gives the width by the height with its limits, `high_for` the height by the width. A flex column that wraps is no lower than its highest item (`tallest_kid`).
- `holds_size` says that what is in a box says nothing of its height, `alone` the same of its width; `bare_spans` and `bare_height` are what such a box has then. `is_contained` is any `contain`: on `<html>` or `<body>` the background and `overflow` of the body stay there.
- A box out of the flow without sides stands by `pin_of` and `start_beside`. One that goes by an inline element goes from where its first line starts to where its last one ends: `ends_in_lines`, `hold_torn` when there are blocks in it, and in columns by its berth (`slots.blood`).
- `position: sticky` on an inline element is reported. Sticky boxes count for scrolling where the flow put them (`pulled_by`).
- `NO_PART` in `value.blood` is a percentage that came to nothing: `calc(0% + 5px)` still has no value without a height to refer to. `0%` as a height or a track goes the same way (`still_part`).
- `ch` and `ic` go by the font that has the letter (`face_with`, `Around.ic`, `waters` in the styles that are kept).
- Not right yet, without a report: `integrity()` and the referrer options in `url()`, and a box that goes by a row of a grid that a break made taller.
- `repeat.blood`: `box-decoration-break: clone` on inline boxes, by putting the ends in as cells of their own. On purpose different: a line leaves room for both ends, as the standard
  says, where Chromium lets the last one stick out. Not beside floats, with a report, and in columns inline boxes are always sliced (blocks are not).
- `marker.blood`: markers inside and outside, numbers, letters, strings and pictures (`list-style-image`, gradients too; one outside its item makes the first line higher, `mark_height`), `start`, `reversed`, `value` and `type`. `<details>` shows its summary and, when it
  is open, a block with the rest.
  What counts in a list is what is drawn as an item, whatever element it is, as in Chromium (`count_items`), so that asks for the styles of a list before its boxes are there. Items without a list around them count by what they stand in (`list_of`), and only those with the same one. A marker stands beside the first line, so it moves with floats before the item (`pushed_by_floats`). `::before` and `::after` can be items, with the number 0.
  Without a report: `counter-increment` and the like on `list-item` do not change the numbers of markers.
- `<wbr>` is a zero-width space from the browser sheet. 
- `typed.blood`: custom properties with a type, from `@property` or `CSS.registerProperty`: every syntax (`syntax_of`), what a value comes to (`typed_text`), and between two values part by part (`custom_between`). What goes by the font or the colour of the element waits until those are known (`comes_late`, `settle_typed`). What scripts register stands as a
  rule behind the sheets the page adopted (`ownRules` in `dom/52-sheets.js`). Without a report: `composite: add` on these does as `replace`, a circle through `font-size` is not seen, and a `url()` keeps the address as it is written.
- Whole pixels as in Chromium: a baseline is rounded in two steps (`settled`, `has_box`), a solid or double line under text by itself. Transforms that only move keep the fraction (`only_moves`); other ones, `contain: paint`,
  `contain: layout style`, `content-visibility: auto` and `will-change: transform` put the box on a whole pixel first (`stands_whole`). An inline SVG starts on a whole pixel.
- What is written with `currentcolor` is passed down as written: `Style.ground_word` for a background, `Shadow.plain` for shadows. The colours of the system are those of Chromium on Linux, light and dark, the old names too (`plain_color`).
- `background-attachment: local` moves along by `Flow.moved_in`. `fixed` does as `scroll` in a box that is transformed. The background of the page waits for the layer of the root when that has an effect (`Ground`), so filters, masks and clips on `<html>` work on it. Filters on the root do not hold what is fixed (`keeps_in`). Where shared borders of a table meet, the wider one goes on (`join_corners`).
- `position: relative` takes percentages from the block around it (`shift_of`), or its part of the grid (`Frame.area`). `Frame.known` is the height percentages refer to, -1 when open.
- A blurred box that goes past the canvas is drawn on a larger one (`paint_wide`), so strips come out as the whole does. Not with a `backdrop-filter`, a spread over 2,000 pixels, or more than four deep.
- `:defined` is false for elements with a hyphen or an `is`, as there are no scripts.
- `zoom`: every length of a style has it in it (`TextStyle.zoom`, `Around.zoom`): what is passed down is made larger first (`zoomed_by`). A drawing grows as a whole: in it a pixel is a pixel again. `inspect` shows sizes with
  the `zoom` in them. Values that say what is done anyway, as `text-autospace: no-autospace`, go without a report (`is_usual`).
  Scripts hear sizes without it (`less_zoom`, the last argument of `box_measure`), but for `getBoundingClientRect`.
- The width of every piece of text (one element, one direction) is rounded up to the 64th of a pixel, as in Chromium (`snap_pieces` in `lines.blood`); its last letter gets what is missing. Of 2,500 random paragraphs with inline elements without edges all boxes are right since;
  before that some lines broke one word too late (26 December 2026). At the edge of an isolated element (`unicode-bidi`, `<bdi>`) other places split than between the same letters elsewhere: `turned_by_wall`, asked of Chromium for 36 signs in pairs.
  A piece is never less than nothing wide, as pages take a space away by `letter-spacing: -16px`. What a letter is kerned with the space after it goes to the space (`lend_spaces` in `shape.blood`), as neither is there at the end of a line. `text-rendering: geometricPrecision` lifts the baseline by a pixel
  where what is below it was rounded down (`fine_box`), as in Chromium on Linux; it does nothing else here.
- White space at the end of a line: `Cell.kept` marks spaces that stay (`pre-wrap` lets them hang, `break-spaces` does not). Tabs count from the edge of the block, and `tab-size` may be a length. `Cell.gaps` says where `text-align: justify` may put room, by `text-justify` (`TextStyle.spread`).
- `first_line.blood`: `::first-line`. The inline elements and the text of a block get twins with the look of the first line, in one frame (`Frame.first`) that stands for the pseudo-element. The text is shaped twice: the first line is broken on the cells of the twins, and what follows goes on with the plain
  ones from the same character (`Cell.at`, `joined_at`). `Frame.own` leads from a twin to the real frame, so whatever compares the `frame` of a `Cell` or `Part` with an element has to ask `own_of`. The narrowest and widest width count all text as if it stood on the first line, as in Chromium. What does nothing there is reported
  (`for_first_line`), and so is `text-wrap: balance` or `pretty` next to it. Without a report: first text in a container of queries.
- `vertical-align` on an inline element goes by everything in it (`lifts_of`, `Frame.lifts`, `raised`), `top` and `bottom` too. Not right yet: `top` and `bottom` inside a box that is itself raised.
- Lines under text that come from an element around the block go by the size of the block's own text (`underline`), as in Chromium.
- Elements with `display: contents` count nothing themselves and let counters through. `list-style-type: ""` gives no marker. A font name without quotes has to be made of identifiers: `Font Awesome 5 Free` is not valid.
- `system-ui`, `sans-serif` and the like are the host's first family that is not of one width (`host_family`), so names after them are not tried, and a `@font-face` of that name is not taken for it. An instance of a variable font knows its size and whether it was made for slanted text (`Font.size`, `Font.leans`).
- Which letter stands where (`spots_in` in `live_pick.blood`) goes word by word: glyphs are shared out over the letters that show, and cells for hyphens (`is_written`) and characters nothing is drawn for (`is_unseen`) are passed over.
- `casing.blood`: `text-transform`: a word starts after anything but letters and digits (`hello-world` becomes `Hello-World`, as in Chromium), also over the edges of inline elements, and by the capitals of all of Unicode. `lang` counts for Greek (no accents in capitals), the Dutch `IJ` and the Turkish `i` (`tongue_of`); Lithuanian and others are not there.
- `told_height` is `asked_height` with limits that ask for the height of the content (`min-height: max-content`): use it wherever there is a `Dom`. On a flex box or grid with a height of its own Chromium takes that height for the content's, and this does not. `safe` and `unsafe` stay in the style as written: ask `align_of` and `justify_of`, and `safely` for the room.
- Percentages for heights in a cell go by its height only when the cell or the table has a height of its own (`TableWork.set`), as in Chromium; `Room.base` tells the cell what they refer to. `max-width` on a cell holds back what its column asks for.
- `outline: auto` (`focus_ring`) is a ring of two pixels on the edge of the box whatever width is asked for, a pixel further in on a border, in its own colour or black and white.
- `counting.blood`: `@counter-style` with every system, and the ready-made styles of the standard but for the longhand ones of Chinese, Japanese, Korean and Ethiopic. A name that is
  nowhere is reported and counts in plain numbers. Of 25 styles on a page of lists all numbers were as wide as Chromium's, but for those in letters no font had.
- `counters.blood`: `content` with counters, quotation marks and pictures, and `attr()` in any value. Counters go by the order of the page, so
  a page that has them is styled once before layout (`count_page`). `counter(list-item)` is the number of the marker; Chromium forgets `value` there.
  `content` with one picture puts it in the place of an ordinary element (`put_by_rule`); words there do nothing, as the standard has it.
  The marks per language were asked of Chromium for every code of two or three letters, and for all regions of those of two.
- `motion.blood`, for still pages only: a page is drawn as it stands when all that ends has ended: `forwards` leaves the last keyframe. An animation without an end is left out, with a report.
- `dom/56-motion.js`: transitions, animations and the Web Animations API on live pages: times, order and events. The values are in Blood: `between.blood` (between two values), `apart.blood` (values taken apart), `ease.blood`, `moves.blood` (what moves and from where, `Moving`, `Watch`)
  and `live_moves.blood` (what scripts call). `App.motion(false)`, `fleam_live_motion` and the step `motion off` put everything at its end. Animations on `display: contents` and `::marker` are reported, and so is `transition` on `display: contents`.
- `along.blood`: animations that go by scrolling: `scroll()`, `view()`, names, ranges and steps by stretch. `Course` has where it is scrolled to and both ends of the seven stretches, in pixels; `goes_by` finds what a name leads to (a later one on the page counts, `timeline-scope`
  keeps it in). A page without scripts is laid out, measured (`stands_along`) and laid out again until that settles, at most ten times (`Page.along`). `live_along.blood` has what scripts ask. In `dom/56-motion.js` `tick` measures all timelines once per frame and `again` once more after a
  layout; `restOf` says which animations scrolling cannot change, so that they are passed over. What newly changes such an animation has to go through `put` or `aim`. Different from Chromium on purpose: names without a `timeline-scope`, ranges that end before they begin, sticky boxes with
  margins. Not right yet: axes from right to left. Animations by where a part of a drawing is are reported. After changes sweep "stands as a live one" with `--seeds --release`.
- `dom/57-units.js`: `CSSUnitValue`, sums of them and `CSS.px()`. `dom/58-typed.js`: the other values with a type, `attributeStyleMap`, `styleMap` and `computedStyleMap()`. Of `css-typed-om` in web-platform-tests 10,820 pass and 966 fail (117 and 318 before, with 246 files that broke off, 27 December 2026). Without a report: a computed `0%` reads as `0px`.
- `upright.blood`: `writing-mode`. What is in a box whose lines run another way than those around it goes in a box of its own (`raise_up`, `Rare.quarter`), laid out with lines from left to right and turned by a quarter. In there sides and sizes are those of the turned box (`lie_down`), so what
  `inspect` calls `box` is too; `shown` is right, and scripts hear sizes as they show (`measure_upright`, `Live.lying`). Names such as `padding-inline` go by the mode of the element (`Decl.flows`, `upright_decl`). Letters lie on their side: those that would stand upright are reported, as are several lines of `vertical-lr`, pictures and controls in such text, and tables. A box out of the flow in it goes by the turned box, without a report.
  Of 896 boxes on eight random pages 21 are off, those looked at by several lines of `vertical-lr`.
- Words of a value count in capitals too: what is refused is tried once more in small letters (`in_small`), but for what can hold names of the page.
- A calculation past what a property may be is brought back to the nearest value (`no_less`), and what nothing is done with is held against its words before it takes the place of a right one (`quiet_fits`).
- A page in a frame hears how large the screen is from the page around it (`Page.on_screen`, `Live.screen`): `device-width` is not the width of the frame.
- A family of the host is tried for a letter also when the page has a font of the same name (`faces_from`). Parts of a drawing that stands askew have their place for scripts by the whole way through space (`Held.askew`).
- `repaint.blood`: a frame that changes only what is painted goes without a layout (`settle_owed`, `tint_all`). Not where text next to a marker, `::first-letter` or `::first-line` changes colour. The test "frames that only paint" holds such frames against a new layout: sweep it with `--seeds --release` after
  changes in the cascade or in painting. With boxes tied to others or cut into columns it only gives up when one moves that something goes by, or that is in columns or has them in it. After a layout `Page.aged` says that something may have to set off (`set_off`, `seen_moves`): whoever lays out by another way has to see to that too. `Live.watch` and `Live.owed` belong to one window, `Live.still` to all; `Doc.left` is one list with the window of each node.
  Custom properties that move are handed down (`named`), but not when a `@container` asks for one (`Ready.by_custom`). When something moved, how far there is to scroll is worked out again (`let_scroll`), and with `animation-timeline` on the page `Page.lays` says so to the scripts.
  Such a frame brings `Flow.last` up to date (`Flow.tinted`), and `Roped.clear` too; `Page.stir` has the next layout look at an element again. `let_loose` puts sticky boxes, and what goes along with them, back where the flow has them.
  An element with a `transition` that takes over more than text by `inherit` is an heir (`Watch.heirs`, `Watch.takes`, `Ready.takes`): when what it inherits moves, its transition sets off at every frame, also when nobody draws (`Watch.woken`). `Moving.alone` is a look in which only time went on.
  Known: a transition of what goes by a custom property that moves (`opacity: calc(var(--m))`) sets off at a layout only, and seed 201 of "changes that ask for no layout are": a `fill` that goes slowly inside another one.
- `swap.blood`, `live_swap.blood`, `dom/83-swaps.js`: view transitions (`document.startViewTransition`, names, classes, types). The parts are real `Knot`s beside the page (`Doc.swaps`, `Dom.swap`, `Dom.taken`), laid out by `raise_swap` in a layer of their own (`Flow.layer`); elements that were captured are left out of the page
  (`Flow.away`). Old pictures are kept as canvases, new ones are drawn at every draw. At most 300 elements and 16 million pixels, 8,000 a side; it gives up after 4 s. After changes sweep "a page after a view transition". Not there: `view-transition-group` other than `normal` and transitions between pages (both reported), and those of one element (`Element.startViewTransition`).
- What a keyframe needs to know of its element (`sibling-index()`, lengths by the font, `zoom`) is noted by `Ready.note`, as no rule may ask for it.
- `slide.blood`: the shortest way for such a frame, when all that moves on an element is `opacity`, `transform`, `translate`, `rotate` or `scale`, between the ends it had: its style is changed where it lies, and no rule is asked. `Moving.ends` has what both ends came to (`move_pieces` puts them there). Where something moves in a box that snaps there is a layout (`snaps_around`), as boxes snap again after one only.
  `background-color`, `background-position` and `box-shadow` go this way too (`slides_all`), as they are what waiting pages shimmer with.
  In `dom/56-motion.js` `glide` is the short way per frame for an animation that is on its way, stays in the same round and has its element for itself; what newly belongs to every frame has to be in it as well as in `step`.
  One that is paused is passed by while its place and its rate are those of the last frame (`stood`, `stands`), until `put` takes that back; and an element with several is worked out once, after all have been gone over (`bundle`). The front page of web.dev has 663 paused ones, and that was 71% of all its work (26 December 2026).
- Blocks without an element around lines share a style when their text is the same (`nameless` in `layout.blood`), so nothing may change that of one of them.
- `shortcut_tests.blood` holds quick ways against the plain ones: rules found by class, `id` and kind against every rule tried, pictures poured by rows against pixel by pixel, and a canvas without a layer against one with it.
- `dab.blood`: attributes that scripts set and that no layout goes by. `Doc.note_dab` keeps those that may be: `data-*`, `aria-*` and a few more that nothing draws, and paint and `style` on parts of drawings (`DABBED`). `settle_dabs` goes over them before the page is laid out: when nothing else changed and no rule can say something else by it (`Eyes`, `may_stir`),
  the attribute is put in the `Dom` there is. `Cascade.hush` takes back what was reported of the old value (`Flow.spoken`: what was said before anything was painted). An attribute that a layout newly comes to read has to stay out of the quiet names.
  A `style` on a box goes this way too when only what is painted changes in it (`TINTS`, `may_tint`, `tint_boxes`): a property that a layout newly goes by may not be in `TINTS`. Not on `<html>` and `<body>`, on what moves or has a transition, or when something was said of the element during the layout. A selector that asks for the attribute is in the way only when its answer
  changes (`Eyes.turns`). One such change took, in million instructions, before and after on 26 December 2026: Wikipedia 68 and 4, Stripe 60 and 2, Tailwind 52 and 2, MDN 37 and 1, GitHub 29 and 3. After changes sweep "a new style that only paints".
  What hands something down to an element that has a `transition` is left to a layout (`stirs_inside`). Only what is another value than before counts there (`hands_down`): one rule such as `background: inherit` with a transition had every step of Cloudflare's animations laid out (117 and 46 thousand million instructions).
- Counters: an element with nothing that counts in it is passed by until its style changes (`Cascade.calm`, `is_calm`). The counter `list-item` is only kept when a rule may ask for it (`Ready.lists`).
- Text that names no font the host has falls back to the first one (`first_face`). When a font of the host is variable that takes weights of its own: a `Wished` without a family, which `make` uses only when none of the families is there (`is_met`). Before 26 December 2026 such text was never bold.
- An open dialog or popover, and what is in it, is laid out anew every time, and what is around its element too (`Cascade.lifted`, `lasts`, `compare_old`); all else on the page keeps its styles and frames. A frame that only paints is refused when something moves in one (`stirs_top`). Before 27 December 2026 one that was open, as every page with a question about cookies has, had the whole page laid out at every step: Swapfiets went from 25 to 3 s. `TOPPED` in `reuse_tests.blood` opens one in a fifth of the random pages.
- Counters: when none of the rules that count was for anything on the page, only elements that changed are asked again (`Cascade.uncounted`), and parts of drawings that were taken over are not styled again to see what moves (`look_in_drawings`). The front page of Mistral, with 169 drawings, took 17 s and now 7 (27 December 2026).
- A report about an element goes through `say_of` or `say_at`, never by its line through `say`, or it is gone once the element is taken over.
- In a calculation units go along through products (`Num.more`): `2px * (100vw - 20px) / 10px` is a length, and only the end has to be one. Not with percentages in it.
- `performance.now` is made in Blood (`app_now`), as some pages ask it thousands of times a frame.
- A script that holds up the page sees no more than what stands before it, as old pages take the last `<p>` or `<script>` so far for their own: `Doc.hold_back` parts what comes after it from the tree while it runs (`Doc.rests`), and `give_back` hangs it back at the end of what it stood in (`runText` in `dom/90-window.js`). Whoever moves the first or last of what is held gets it all back at once (`ends_rest`).
  Who waits for changes hears of what was read since, up to the next such script (`tellRead`), and elements of a kind that a script defined wake up once it is done. Between scripts the page is whole: what is fetched, drawn or asked by the host sees all of it, and so do scripts with `async`.
- While nothing is on its way the time of animations is that of the page (`calm` in `dom/56-motion.js`), also when some are over and hold their end. Before 27 December 2026 a transition that set off on such a page after a quiet time was at its end at once.
- `pass_time` in `live_run.blood` is patient for 500 rounds at the same moment, and after that lets 5 ms go by for every other one: a page that tries a lost file again for ever took no time doing so.
- Who asks what the rules say between layouts, as `document.fonts.check()` does, goes through `Page.keep_rules` and `Page.rules`, never through `cascade()`, which hands over what the next layout goes on from. The site of Coolblue asks for its fonts a thousand times, and every sheet was read again each time: 8.9 s, now 0.9 (27 December 2026).
- Styles stay on a page with more than 4,000 different ones too (`MOST_TWINS` only says how many are shared). Until 27 December 2026 such a page was styled afresh at every layout: the front page of Clerk never ended, now it takes 8 s and 397 MB.
- A lost picture has `overflow: clip`, as in Chromium, so a flex box makes it no smaller than its sign, or than both its attributes say. One with the shape of its attributes and one side by a rule can still get smaller here.
- Scripts read lengths with six digits, as in Chromium (`exact` and `far_told` in `inspect.blood`, `in_six` for what they read of a `style`); the layout goes by what was written. Lengths are kept in 64ths of a pixel, so `10.666px` reads as `10.6562px` here. The alpha of plain colours goes in steps of 255.
- Places that scripts ask for of a part of a text in a drawing come from laying out that whole text (`box_in_label`), and those of pieces of text and inline boxes go through the transforms around them (`as_seen`).
- A picture is an SVG only when its first element is an `<svg>` (`starts_as_svg`), as servers send pages for pictures that are not there.
- Fleam calls itself `.. Chrome/159.0.0.0 Safari/537.36 Fleam/0.1` (`AGENT` in `web.blood` and `navigator` in `dom/90-window.js`, the same in both), decided with the user on 27 December 2026: the scripts of fifa.com and uefa.com stop at a name they do not know. The number is that of the Chromium that pages are held against; `navigator.vendor` is empty.
- What transforms and round corners are made of is not cut to 64ths of a pixel (`exact_or`), as in Chromium; places and sizes are.
- `import()` in what `new Function` or `eval` made goes by the script that called those (`Source.by` in `js/code.blood`), as in browsers.
- Fleam is under the Apache License 2.0. What is in it of others stands in `THIRD-PARTY-NOTICES.md`: new tables or code of others get a line there.
- `Page.moved` lets one look at what moves; `lend_moving` and `give_moving` move the whole layout record twice, so those are for changes only.
- `Faced.names`: fonts made for one layout serve the next, so an animated `font-weight` shows every weight. Every new weight costs a second layout.
- `stretch` as a size is worked out in `fill_room` as `100%` less margins, borders and padding. `sibling-index()` and `sibling-count()` are numbers like any other (`Around.nth`), looked up only when the page uses them.
- `transform.blood`: `translate`, `rotate`, `scale`, `transform` and `transform-origin`, in three dimensions as seen from straight ahead.
- `travel.blood`: `offset` in all its parts: `path()`, `ray()`, shapes, boxes and `url()`, on boxes of the page and in drawings. The place is found once all boxes are placed (`lead_all`) and is
  one more step between `scale` and `transform`.
- `revert`, `revert-layer` and `all`: the style is worked out once more for each layer that something goes back to (`Cascade.sink`), and the declaration takes its value from there.
- `depth.blood`: `perspective` and `preserve-3d`. A box seen askew is drawn flat on a canvas of its own (at most 4 million pixels, with a `Painter` of its own) and laid
  down by a 3 by 3 matrix. Boxes in one space are `Leaf`s: cut where they go through each other, then drawn after all that lies behind them. `pose_of` says where a box stands.
- `picture.blood`: PNG, JPEG, GIF, WebP, BMP and QOI through the `image` package, AVIF through `avif/`, and SVG. The host hands them over as
  it does sheets; `data:` URLs need no host.
  Layout uses only the header; painting unpacks, a JPEG at a half to an eighth where that is enough. Photos
  are turned upright by their EXIF, unless `image-orientation: none` asks otherwise (`find_shot` keeps a second `Picture`). `object-fit`, `object-position`, `background-size`, `-position` and
  `-repeat`, also for gradients. A lost picture leaves its `alt` text.
- `::first-letter` is looked for in the boxes in it (`first_text`), with all marks beside it and accents on it. For `::first-line` see `first_line.blood`.
- `@supports` (`supports_holds`) answers by what is there; what nobody knows but is written well is false without a report. `supports_loose` is for where a declaration may stand without brackets.
- Custom properties that need each other in a circle have no value (`open` in `resolve_custom`); names are kept without their escapes.
- `Picture.told` says which sides an SVG gives itself. One without a shape is laid out as 300 by 150 but drawn as large as its place. `file.svg#name` shows that `<view>` (`show_view`).
- How wide a flex box wants to be goes by `item_spans`, `stretched` (the height an item will get, for its ratio) and `beside_spans` (columns that wrap). Items start from their size without its limits (`free_height`).
- The height asked for of a table leaves out its captions, that of its frame has them in it (`captions_high` in `told_height`). Percentages of columns don't count where a cell, grid or flex box sizes itself by the table (`passes_parts`).
- `reel.blood`: GIF and WebP that move. On a live page the frame goes by the clock (`Page.clock`, set by `App.draw`), from the moment the picture came, and `App.run` tells the host of the next frame only while the picture was in the last drawing. A still page, and one with `motion(false)`, shows the last frame, or the first one of what never ends, with a report. A canvas gets the first frame. A GIF plays once more than its loop count says, a WebP as often, a frame of 10 ms or less stays for 100 (asked of Chromium). Frames are unpacked one on top of the other, up to a thousand million pixels a picture. APNG and AVIF with frames show the first one, with a report.
- `source.blood`: which file an `<img>` shows, from `srcset`, `sizes` and `<picture>`, as Chromium chooses with nothing in its cache and one
  pixel of the screen for each of the page. `wanted_pictures` names only that one, so it depends on the window.
  On a live page a picture that a rule names is asked for once that rule was for something (`Ready.calls`, `Ready.meet`, `Page.met`, `Page.meet`). `currentSrc` is the address that was chosen (`.fileName`). A lost picture has a sign of 16 pixels (`add_sign`), before its words if it has any and with a silver border where both sides are 18 or more, and keeps the shape its attributes or style give (`asks_shape`), as in Chromium; with `alt=""` or no `src` there is nothing.
- `scroll.blood`: `position: fixed` and `sticky`. The page is laid out unscrolled; `scroll_to` moves the few boxes that follow the
  window. Boxes with `overflow: auto` always show their beginning.
- `snap.blood`: `scroll-snap`, after layout and when scripts or the wheel scroll: the nearest place, `proximity` up to a third of the box, and what is larger than the box may rest at its ends too. What scrolls by so much (`scrollBy`, the wheel, the keys) goes on in its direction and stops at a `scroll-snap-stop: always` (`SnapWay.from`).
  `Live.rests` remembers on which elements a box rests, `NO_NODE` standing for the page itself, and after a layout it goes along with those: with what has the focus first, then with what the address points at. The page itself snaps on a live page; on a still one that is reported, as the host says how far it is scrolled. Of 540 random boxes about 10 are off.
- `focus()` scrolls to its element, but not with `preventScroll`: to the middle when nothing of it can be seen, else as little as it takes (`focusSeen`, `NEEDED`).
- `text-overflow` takes a text too (`Rest.ellipsis`, `Rare.ending`), and shows no dots in a field that has the focus. `will-change` makes what the property itself would (`Style.marks`): a stacking context, and a box that holds what is fixed. `background-clip: border-area` fills where the border is, and `text-decoration-inset` makes a line shorter at both ends.
- `document.fonts.ready` waits until the page is read. Escapes count in names of properties, keywords, at-rules and keyframes (`plain_words`).
- What a container query asks of a table is never answered, as that has no size of its own (`Holder.w` below 0), and `size` without a height is 0 high. Pseudo-elements go by their own element when that is the container (`holder_from`). A `@container` that is not written well is no rule (`asks_well`), for the page and for scripts.
- `ArrayBuffer.transfer` leaves the old buffer `Gone` in `Heap.more` and all views of it without a length. A view is asked for its length again after anything that can run a script.
- On a live page (`Page.lives`) an image whose file is still to come keeps its own size and shows no words (`is_awaited`); only once the host says that there is none does its `alt` stand there. So a layout depends on `Page.gone` too.
- A file whose address starts with `blob:` never gets to the host: `ask_files` takes it from the scripts (`blobAtHand`), unless it was taken back.
- `document.write` while the page is read (`writeBehind` in `dom/85-frames.js`): what a script writes comes behind it piece by piece, what is not finished waits, and scripts with a file go before the rest of the page (`runAhead`). What is seen and written in the `<head>` goes to the start of the `<body>`. An element that it leaves open for
  what follows on the page is reported.
- A text field that is told a height has the line its font asks for, whatever `line-height` says, as in Chromium, also when that height comes to nothing. After a `<br>` at the end of a block an inline box is flat, and the last baseline is that of the line before.
- In lines made alike in width the space that an isolated inline element ends with, as an `<li>` in a line does, counts where it fits (`walled_tail`).
- A lazy picture that was never near the window (`NEAR` in `Node.bits`, `waits_far`) is empty, also when its file is there for another one or its address is a `data:` one, as in Chromium. While sheets are still to come none counts as near. But the first `<img>` for a file gets it when a plain one for the same file, or a `<link rel=preload as=image>`, stands behind it on the page as it came, as browsers fetch those ahead (`app_look_ahead`). A copy (`cloneNode`) of a lazy picture does not wait when `src` stands before `loading` in it (`hurries` in `doc.blood`); one that a script sets up in that order does here, and in Chromium only when no other picture had that file.
- `Flow.skipping` holds elements only: text has the style of the box it is in and no place while that is left out, so it always looked near. The front page of Euronews was laid out 10,000 times that way and took 46 s, now 3 (27 December 2026).
- `cap`, `rcap`, `rex`, `rch` and `ric`: `Around.cap`, and `Around.root` with those of the root element, worked out only when a page asks for them (`asks_font`).
- A `<select>` always has `overflow: clip` (browser sheet), as in Chromium, so what a page says there does not move its line. The one row of a flex box with `contain: size` is as thick as that box is high (`flex_begin`), and a lost picture whose height comes from its ratio is no lower than its `contain-intrinsic-size`.
- Fonts by `<link rel=preload as=font>` are asked for at the start (`begin` in `dom/90-window.js`), as scripts measure with them. A frame with the focus is never `:focus-visible`. What `dom/` wants to know of `src` it reads from the attribute, as pages put a getter of their own in its place.
- A lost picture without words is as large as in Chromium in all 168 forms that were tried (`hang_on`, `is_tiny`). `aspect-ratio: auto` in a rule is `ratio` 0 with `soft_ratio` on: it takes away the shape that `width` and `height` as attributes give, so ask for both before `own_ratio`.
- `Page.has` looks at the pictures of the layout too, as those are out of the page's own list while there is one.
- A picture of over a million pixels is unpacked again for every box, until the same one is asked for twice in a row: then it is kept, one at a time (`Painter.large`). The front page of Wolfram has one of 5264 by 3500 behind 672 elements, and took 23 s to draw; with that 3.4 (26 December 2026).
- An attribute that is set to what it was already asks for no layout if it is `class`, `style`, `id`, `role`, `data-*` or `aria-*` (`set_attr` in `doc.blood`).
- An animation that is over is passed by at every frame as long as its place, rate and start are those of the last time (`isOver`, `lively` in `dom/56-motion.js`). Whatever newly wakes one has to change one of those or go through `put`.
- `content-visibility: auto` leaves out what is in the box on a live page only (`"skipped"` in `Rest.reveal`, which `add_one` puts there; ask `is_skipped`), until it is within one and a half windows of what is seen (`bring_near`, once per frame and before drawing). A box that goes far away leaves its inside out again (`let_far`, once per frame), unless the focus, what is picked or something on top of the page is in it.
  With `contain-intrinsic-size: auto ..` it keeps the size it had (`recall_sizes`, `Tying.sizes`). Scripts hear of both by `contentvisibilityautostatechange`, once for every change (`Live.told_shut`). What is about to be scrolled to is shown first (`n.bringIn`).
  Who asks for the place of something in such a box, or in one with `hidden`, has it laid out all the same (`settle_box`, `ASKED`), as in browsers: a new call that tells places has to go through that. `names` and `inspect` open all of them first (`open_all`). A still page shows everything.
- A script with `async` runs once the page was read up to it (`whenRead`): the scripts that stand before it and hold up the page go first. A task is no script (`turn`), so promises get their turn while `document.currentScript` is still there.
- All scripts of a page, what `modulepreload` and `preload` name and what modules import are asked for right away, at once (`askEarly`, `askFile`, `loadModule` in `dom/90-window.js`), and run in their order; modules wait for the first scripts when the page has an import map. Scripts that are there run one after another without a timer in between. `App.asks` puts sheets first, as a script that measures would else find a page without any.
- Nothing sets off from how a page looked before its sheets were there (`Watch.seen`), as nobody has seen that. A sheet that gives everything a `transition` had Coolblue measure its page with margins that were on their way out.
- A `WebSocket` that no line was opened for hears so later every time, up to 5 s (`refused` in `dom/75-lines.js`), and `pass_time` lets time go by after 500 rounds of questions at the same moment: a page that dials anew at every `close` went round for 76 s, now 2 (26 December 2026).
- A file that is text is read by `text_from` (`files.blood`): UTF-16 when its mark says so, else UTF-8 with a replacement for every byte that is none. Before 26 December 2026 a sheet with one bad byte was left out as a whole.
- Another class for an element that is there already (`is`, `extends`): `ownKind` in `dom/30-elements.js` finds it, `Doc.named_as` has those a script made (`createElement('p', { is })`), and `BY_SCRIPT` keeps a later attribute from counting. Of `custom-elements` in web-platform-tests 3,929 pass and 842 fail (2,945 and 1,835 before, 26 December 2026); most of the rest is about registries of their own for shadows and about `adoptedCallback`.
- `naturalWidth` is the size a picture is meant for (`file_and_dense`), so by `srcset` not that of the file; a canvas gets the pixels of the file. `em` and `rem` in `sizes` are 16 pixels whatever the page says, as in conditions.
- `arguments.callee` is there outside strict code only, as older libraries need it; in strict code it is `undefined`, where the standard has it throw.
- A page says itself what it is written in: `page_text` (`files.blood`) goes by the mark at its start, what the server said and `<meta charset>` in the first 1,024 bytes, and knows UTF-8, UTF-16 and windows-1252, which `latin1` and pages that say nothing and are no UTF-8 get too. Another name is refused with a message. `document.characterSet` says UTF-8 all the same.
- A relative `font-size` of a size nobody gave in pixels is at least 6 pixels (`unsized`), as in Chromium.
- A `<link>` fetches its file again only when `href`, `rel`, `type` or `disabled` became another value (`dom/60-watch.js`): with `onload="this.rel='stylesheet'"` the front page of Intel went on for ever. An `<img>` does so also for the same `src`, as in Chromium.
- An image that a script puts in another place does not hear `load` again (`pictureCame` in `dom/90-window.js`): one that did so in its own `load` went on for ever. An SVG with a shape only says it is as large as fits in 300 by 150 (`said_size`).
- What a page may do at a time (`FUEL`) is 1.4 to 4 seconds of this desktop, and 32 steps of WebAssembly count as one (`CHEAP`): the front page of Mantine takes 120 of the 200 million, most of it for the patterns of its code. Typed arrays move their items as bytes (`move_bytes`).
- A custom property with a type loses its `cqw` when it is worked out, so `resolve_custom` says that it was there (`room`), and such a scope is never shared by rules alone. Before 26 December 2026 a page that was styled for its counters kept the size of the window in those.
- `:nth-child(.. of ..)` and `:has()` can stand in each other: `find_lists` works out those that are needed first.
- Names of attributes in selectors go by any spelling (`same_name`), as Angular has capitals in those of its styles and an SVG keeps them. Rules are filed by the plain name, so whatever looks one up has to go through `filed_name` or `lower`.
- In columns a block in an inline element, as a card in a link, counts as one line for `widows`, and Chromium takes one more along than it needs (`with_line`). The link is as wide as its column.
- An item of a flex column with a ratio and a height may shrink to its ratio, and when nothing stretches it its width goes by the height it gets. `max-width` in percent is no limit where a flex box asks how wide its items want to be. Of 894 random columns with ratios 46 have an item off (299 before, 26 December 2026), those looked at by heights in percent of nothing.
- Lines past a `line-clamp` have their places, for scripts and for `scrollHeight`, by which pages see that a text was cut (`Frame.below`, and on live pages `Rare.past`); ranges still know only those that are seen.
- `is_read` in `style.blood` has the few attributes of old that are still read, as rules any other goes over (`read_old`): `align`, `width` on tables, cells, `<col>` and `<hr>`, `cellspacing` and `cellpadding`; decided with the user on 26 December 2026, as 12 of 425 saved front pages use them. They are reported as out of date, and all others (`is_old`) do nothing. `-webkit-center`, `-left` and `-right` for `text-align` take blocks along (`taken_along`), and stop at a table. Pages for quirks mode, such as Hacker News, still come out wrong.
- A script with a file that a script puts on the page never runs right away, also when its file is there already, and those with `async = false` run in the order they were put there (`putThere` in `dom/90-window.js`), as in browsers.
- `element.style` leaves the attribute as it is written when a declaration is set to what it was (`same_decls` in `live_style.blood`), and nobody who watches hears of it.
- The files of an `@font-face` are asked for one after the other, the next one when the one before it is lost (`Faced.asks`, `.fontState`). Before 26 December 2026 only the first was.
- `width` and `height` on pictures and frames are the number they start with (`side_said`), as `50px;` is 50; on an `<svg>` they are values as in a rule.
- What stands on the classes of `dom/` can be listed, as `for .. in` over a `MutationObserver` has to give its methods: Angular wraps classes that way. `n.openly` does it for all that hang on the window; a class that is made later has to go through it too.
- A script written with `defer` or as a module goes among those that wait, by its place (`runLast`).
- A track of `auto-fit` that comes to nothing counts as a pixel when they are counted, so `repeat(auto-fit, minmax(0, 1fr))` has one for every item.
- `margin-trim` works on blocks only, for `block`, `block-start` and `block-end`, as in Chromium: `Stack.trim`.
- What can be scrolled under a transform that only moves is drawn on whole pixels (`cut_on`), as it is a layer of its own in Chromium.
- Not there, and pages show it: `EyeDropper`, `Translator`, and columns in the stack of an error, only lines.
- `work.blood`: `round()`, `mod()`, `rem()`, `abs()`, `sign()` and the like with percentages in them stay open as `Size.Worked`, a few steps and at most four numbers, until the base is known. `hypot()` with percentages is reported.
- `dial.blood`: the picture in a field for dates and times, dressed by `::-webkit-calendar-picker-indicator` (`Dial`). Its size goes into the width and height of the field, and where a press opens the calendar is where it stands (`dial_seen`). In the browser sheet a gradient of `#010203` stands for the browser's own picture: any other background is drawn as it is.
- A sheet that came and is empty is there (`Page.with_something`), so its `<link>` says `load`. A WOFF2 whose short offsets do not reach over its letters is refused, as browsers do. Where the file of the `@font-face` that fits best is not there, the text goes to the next family, not to another weight (`Faced.make`).
- `load` waits for the fonts and for the pictures of rules too (`Page.owes_looks`), and for scripts that others add, as in Chromium: scripts measure text at that moment.
- What the page needs is found out in `App.gather`, which can run scripts, so `run` goes over all again after it; a host that waits as long as `run` says would otherwise miss a timer that was set there. What that costs was not measured by itself.
- An invalid value behind `stretch` or `calc-size()` leaves those as they were (`asked_before` and `or_before` in `style.blood`): a new way of keeping a size beside its field has to go through them.
- A marker with an empty text makes a line when it stands outside, none when it stands inside, and `::marker { content: none }` takes it away.
- A lazy picture whose file is known to be lost hears `error` only once it comes near, and is laid out again then (`put_off`).
- A turn of the scripts ends after 8 ms of the page's clock when the host still owes something it was asked for (`Live.awaited`, `turn` in `dom/90-window.js`), as some pages keep busy until a file is there: Strapi took 6.7 s, now 1.1 (26 December 2026).
- Without motion an animation that sets off anew each time it ends gets its own time after eight rounds (`tireless` in `dom/56-motion.js`), or a carousel moved at every frame.
- A script that is stopped says in which functions it was, up to ten.
- A typed array has its bytes by itself until somebody asks for its `buffer` (`LONE` in `js/heap.blood`, `buffer_of`), so take the bytes of a view by `bytes_at`, never by `pool`. The front page of Databricks makes 446,000 small ones and was stopped for its memory before; now it takes 622 MB, still much (26 December 2026).
- A picture that is set to the same lost file at every `error` waits 100 ms each time (`lostAgain`), or it would never end: gymshark took 77 s, now 4 (26 December 2026).
- A block beside a marker goes down until the line of the marker fits (`make_way` in `marker.blood`). An invalid `font` leaves all as it was, and a line height in `font` goes by the size the letters have in the end (`Around.own`).
- `local()` goes by the full or the PostScript name of a font (`Font.titles`, `goes_by`); by the family only when a font has no names. The box for a letter no font has comes from the first font whose `unicode-range` has any letter of its run, the text of one element in one script (`box_fonts`), as in Chromium.
- A pattern that has to stand at the start is tried there only (`Pattern.begins`). A tick box or radio button with `appearance: none` is a plain box. A flex item with a `min-width` and no basis still starts from its content.
- What is in a closed `<details>` has a place for who asks (`add_details` with `ASKED`, `asks_inside`), as in Chromium, and is not drawn. The box that holds it goes by the `justify-items` of the `<details>`.
- A `<link>` whose file did not come has an empty `sheet` all the same, and a file that came as another kind than `text/css` has no rules, with a report; both as in Chromium.
- A layout is charged for what it lays out, not for what it takes over (`laid` in `live_page.blood`), or scripts that measure often are stopped for work nobody did.
- The numbers of a `classList` are its own properties (`WORDS` in `live_page.blood`), as sites go over `Object.values(x.classList)`. Names in a list are not told to who goes over it (`host_shows`), but for `elements` of a form. `MediaList` still has its numbers on the class.
- In a subgrid the placing never makes a column that is not there: what has no room in its row lies over what is in the last one (`place_items`).
- The tree that is styled has the elements a script puts in a `<script>` or `<style>` too, as a `<style>` in one counts.
- A lazy picture that a script gave its file before `loading` has that file at once when it is there already, as Vue and React make them (`TOLD_EARLY`, `put_off`); a copy does not wait at all.
- A marker with larger or other letters than its item makes the first line higher above the baseline, never below it (`mark_reach`). White space behind a marker that stands inside is none.
- Half of the room that a line height leaves goes above, in whole 64ths of a pixel, the odd one below (`spaced_reach`).
- An inline element with blocks in it reaches from the top of the first to the end of the last (`join_torn`). `getClientRects` gives that one box, where Chromium gives several.
- An empty block that is cleared keeps the margins above and below it apart only when the float reaches past the margin above it (`lay_near` in `float.blood`).
- What a field shows stands in the middle of the height that `min-height` and `max-height` leave (`Inner.lo` and `.hi`).
- `zoom` takes calculations with lengths, `cqw` too (`read_zoom`), as pages scale things by `tan(atan2(100cqw, 200px))`.
- In the `style` of an element of SVG a bare number is as good as pixels (`add_units`), as icons of React have `width:16` there.
- What a page looks like while its files come in is another thing than in a browser, as here they come at once: scripts that measure right then, or load what is near the window, may go another way (rottentomatoes.com, the footer of ibm.com). Laying the page out once for its fonts before the first script would mend the first, and took 17% more on GitHub.
- What is open at the end of a value, a bracket or a quote, is closed there (`brackets_shut`), also in what scripts set. `revert-layer` works on custom properties (`sunk_custom`). `overlay` is known and does nothing in a sheet, as only the browser sets it.
- What is out of the flow straight in a table, a group or a row begins behind the row or cell before it (`table_loose`). In Chromium it takes room between borders too, and such a cell a column; here not, without a report.
- A grid item as wide as its part (`width: 100%`) that cuts off what sticks out holds no track open.
- An item with a ratio over several tracks, one of them `fr`, holds none of them open by itself (`some_bend`), nor does one that scrolls. A box out of the flow with `top` and `bottom` and a ratio, but not both other sides, gets its width by that height (`place_out`).
- `vertical-align` of a block says nothing of the text in it, so it parts no shaping (`raised_as` in `lines.blood`). Emoji go to the fonts by themselves when the box for a letter no font has is looked for (`emoji_in`), as in Chromium.
- `z-index` and other plain numbers go up to 2,147,483,647 (`MAX_NUMBER`), as pages write that. An SVG that the server calls another kind of picture is lost (`is_mislabelled`), and a `<link>` is a sheet only when `stylesheet` is a word of its `rel`.
- `sheet` looks at the text of a `<style>` again only when something changed on the page (`checkedAt` in `dom/52-sheets.js`), and the element that carries a rule moves no list (`Doc.is_rule`). Before 26 December 2026 a script that read 3,000 rules by `document.styleSheets[0].cssRules[i].cssText` took 8.5 thousand million instructions, now 1.0: recorders of sessions do that.
- The scripts of `dom/` may not go by methods a page can replace: `bench/dom.pl` turns `x.getAttribute(..)` and the others in its list `@own` into names nobody else has (`OWN_KEYS`, `OWN_NAMES`). A method that pages wrap and `dom/` calls too goes in that list.
- A promise that nobody hears is told in the window it was made in (`app_lonely`). `standing` in `dom/90-window.js` is `null` until the page begins. Scripts in shadows that are written in the page run in their turn, by where the shadow stands (`writtenScripts`), with `document.currentScript` at `null`; those of `setHTMLUnsafe` never do.
- A picture with `loading="lazy"` is asked for once it is within 1,250 pixels above or below the window and 600 beside it (`put_off`, `is_nearing`), as in Chromium, so a host asks again after scrolling. The same goes for every box around it that scrolls or cuts off; what an `overflow: clip` leaves out never comes near.
- What a script may take: what Blood does for it costs steps as well (`Heap.moved`, `Doc.work`, `Slate.work`, `spend`), and what it holds on to has a weight (`Doc.grown`, `bulk_of`, `Engine.most`). Past that it is stopped and `App.stopped` says why. A new call that goes over something long has to be charged.
- A page with over 3,000 rules may hold 30 million selectors against its elements (`MOST_TRIED`), then a report. One just under that can still take ten seconds.
- `Page.apart` and `Cascade.apart` work every style out by itself, for tests only. `sturdy_tests.blood` holds shared styles against single ones, and pages changed by scripts against their own markup loaded afresh: sweep them with `--seeds --release` after changes in the cascade or in `dom/`.
- `clip.blood`: the order of drawing and what cuts what off. What sticks out is cut off per phase and per positioned box, so
  A clip keeps only the pixels it leaves out, by rows (`Fringe`, `Painter.fringes`), not the whole canvas; outside the shape (`reach_of`) it does not even look. What is cut off at round corners is usually a few dozen of them. Work over canvases goes by rows and passes over what is empty or covered 32 bytes at a time (`fringe_of`, `pour_over`): a third of all work on the front page of GitHub was in those, pixel by pixel. A drawing is made on a piece of the size of its box, turned or not.
  A group without filters, masks and shapes (`Way.Inside`) is drawn where it will be: `lift` takes away what is there, rows of one colour as only that, and `slip_under` puts it under again. Of canvases that hardly anything is drawn on Linux counts little, WebAssembly all: the front page of Linear asks for 35 MB in place of 68.
  Wide blurs of layers go right from the canvas to the smaller copy and back, all colours in one go (`blur_wide`), and colours that are the same everywhere are blurred once: `blur` is the plain way, with the same result.
  The direction of a gradient at 45 degrees and the like is exact (`heading`), as the edge of an arrow made of one runs through the middle of pixels: another compiler gave another arrow. Chromium goes either way there.
  a box out of the flow goes free of what it does not go by. Dashes and dots go around round corners as in Chromium, by the middle of the border (`bent_dashes`). `paint.blood`: borders, shadows, transforms, layers, text, list markers, SVG
  cut off at its box.
- The sides of a border (`border_side`) meet along the line from the outer corner to the inner one. Sides of one colour are drawn as one, and where two colours share a pixel their shares add up to one, so nothing shines through. Of 480 random boxes with four different sides 82
  are off, those looked at by a few pixels or by where dashes start.
- Percentages in padding and margins go by the block around it, also when painting: `Frame.refer` keeps that width, and `pads(f, id)`, `refer_of` and `settled_style` answer with it. Use those, never `edges(s, 0.0)`.
- Text is painted line by line, in each line first the boxes of its inline elements (`parts_shown`, `paint_piece`), so a line lies over the one before it. A line with a box that can reach back over the text before it (`leans_back`) is painted box by box (`paint_leaning`).
- `z-index` counts for boxes with a `position` and for items of flex boxes and grids only. `contain: paint` cuts off as `overflow: clip` does. `contain: style` keeps counters, quotation marks and the numbers of lists to itself (`Made.from`, also for containers and `content-visibility`).
- A box that begins at its right or bottom (`goes_back` in `snap.blood`: `dir=rtl`, `row-reverse`, `column-reverse`, `wrap-reverse`) is scrolled by numbers below 0. Ask `scroll_span` for from where to where, and never hold against 0. 160 random ones gave the numbers of Chromium.
- `layers.blood`: the pictures of `background` and `mask`, layer by layer: `origin`, `clip`, `space`, `round`, `fixed`, and for masks `mode` and `composite`.
  `image-set()` is settled by `from_set` in `style.blood`, for one pixel of the screen per pixel of the page.
  `edge.blood`: `border-image`. Of 480 random ones about 110 have more than 40 pixels off by a quarter of the scale; those looked at were cuts between
  two pixels, where Chromium lets the next piece shine through.
  `shapes.blood`: `corner-shape` (`bent_corner`: the inside of a border runs at an even distance), `clip-path` with every shape, and `clip`, which makes a stacking context here and does not in a browser.
- An inline element with a block in it is taken apart by `take_out` in `layout.blood`: pieces before and after, the block between them. `Frame.via` leads
  from such a block to the inline element, and `above` is the way up through it. `join_torn` gives the element the box around all of them.
- `drawing.blood`: draws an SVG shape by shape: colours, opacity, `<use>`, `<symbol>` and inner `<svg>` with their boxes and what they
  cut off, `preserveAspectRatio`, linear and radial gradients from anywhere on the page. The `svg` package only reads paths and
  fills outlines. `stroke.blood` widens lines (`widen`), with true directions at the ends of a curve, and whole inside bends tighter than the line is wide. `dashes.blood`: strokes with `stroke-dasharray`, as a path of their own. `label.blood`: `<text>`, `<tspan>` and `<a>`, shaped like the text of a page with frames made for the moment, then
  put in place by Chromium's rules: lists in `x`, `y`, `dx`, `dy` and `rotate`, `text-anchor`, `dominant-baseline`, `baseline-shift`,
  `textLength`, `paint-order`, gradients, both directions, and `<textPath>` with `path`, `side`, `startOffset` and `pathLength`: letters are placed as on one line and then brought to
  the path by their middle (`set_on_roads`). What follows starts at the end of the path, as in Chromium. `pixels.blood`: gradients in any colour space (`pour_straight` is the short way for those that are straight, on a box that is not turned: 341 to 209 million instructions for `01-social`, the same to the pixel), blur, filters, blend modes.
- `media.blood`: `<video>`, `<audio>`, `<iframe>`, `<object>`, `<embed>` and `<canvas>` as boxes of their own (`medium_of`), with posters, pictures in an `<object>` or `<embed>`, fallback, and controls as
  Chromium draws them: dim without a source. Films are reported, a frame for which no page came, and a `<canvas>` when the page is drawn without its scripts.
- `smil.blood`: animations in drawings on pages that stand still (without scripts, or with `App.motion(false)`), put in the tree at the end of `read_markup`, before styling: `fill="freeze"` leaves the value at the end, the rest goes back, what never ends is left out with a report. Times that
  hang on another animation are settled in rounds; those that wait for each other in a circle never end. At most 10,000 a page. On purpose different: `rotate` also works with `values` and as a number, and `none` is a
  value of `fill` and `stroke`. Of 1,500 random drawings, some of which were used to fix things, 6 have more than 8 pixels off by over 60 of 255.
- `dom/56-smil.js`, `live_smil.blood`, `sway.blood`: the same on live pages, by the clock of the page. When what begins, ends and repeats is in JavaScript, what the values come to in Blood (`Matter` says what an attribute is made of). It is made when a page first has such an element (`meetActs`), so others pay nothing. The outermost `<svg>` has the clock (Chromium gives every inner one its own), and it starts once the page has loaded.
  What moves lies over the attributes in `Doc.over`, and those stay as they are written: `Doc.attr` is what scripts and selectors read, `Doc.shown_attr` what is drawn and laid out. Whatever newly reads an attribute of a drawing for its looks has to take `shown_attr`, and an `animVal` goes by `n.swungAttr`. What stands for a property goes in the `style` that is laid over.
  A frame goes by `dab.blood`, so most need no layout; what nobody sees (`meets_eye`) is passed by until the page changes or is scrolled (`Swinging.naps`), and worked out when a script asks. A clock that is held up may stand behind a start that no frame came by, so `step` looks at `l.at`, not `l.t`. After changes sweep "a drawing that ran up to a moment".
  A frame of one spinner takes some 340,000 to 370,000 instructions before it is drawn, on a page of 1,000 rows, and none in `display: none` or off the screen (27 December 2026). Of `/svg/animations` in web-platform-tests 95.2% (27.5% before). Files as pictures (`<img src=x.svg>`) still stand at their end, with a report.
- `x`, `y`, `cx`, `cy`, `r`, `rx`, `ry` and `d` go from one value to another each by itself (`spot_met` in `between.blood`).
- A press on a part of a drawing is told to the `<svg>` around it only (`pick.blood` paints no shapes), so `begin="click"` on a shape hears events of scripts, not the pointer.
- `tint.blood`: colours of pictures turned into sRGB while unpacking: ICC profiles with curves and a matrix, and `cICP`, `gAMA` and `cHRM` of a PNG, in that order. `Picture.odd` holds what `find_picture` reports about a
  file, such as a second frame. 48 colours in eight RGB profiles are within 1 of 255 of Chromium's. Profiles with tables only and those for ink are reported.
- `filter`, `clip-path` and `mask` with something from another file or a `data:` URL work on boxes of the page (`open_file`, `close_file` in `drawing.blood`), filters in drawings too; clips and masks there are reported. A `backdrop-filter` goes over what is there, so `opacity()` in it does next to nothing.
- `stencil.blood`: `<clipPath>`, `<mask>` and `<pattern>`, on parts of a drawing and (the first two) on boxes of the page, and what CSS does to a part of a drawing as a whole:
  `clip-path` with shapes, filter functions, `mix-blend-mode`. `draw_apart` draws an element on a canvas of its own, `Drawing.flat` only its outlines, and with `Drawing.dry` nothing is
  drawn, to see how large a group is. `Drawing.sizes` are the boxes being measured, one per turned group, as in Chromium. `arrow.blood`: markers. All of a page goes over
  at most a billion pixels, then a report. CSS transforms work inside drawings; the attribute is made into a declaration first.
  A `<use>` from another file (`draw_from_file`) is drawn by the rules of that file, with what it inherits from the page; the file comes in as a picture, and its rules are kept in `Flow.sprites`. Pictures in it are asked for like those of the page (`pictures_in_used`), by their address as seen from the file.
  What is mixed (`mix-blend-mode`) in a drawing is mixed with the page behind it, up to the nearest stacking context (`holds_blend`), as in Chromium; not inside an inner `<svg>` that cuts off, without a report. A `url(#..)` it inherits is looked for in that file, not on the page. The scopes of custom properties are lent to the cascade of the file, as styles name them by their places there.
  `x`, `y`, `cx`, `cy`, `r`, `rx`, `ry`, `d`, `width` and `height` from a rule go over the attributes (`placed`, from `Style.spots`), but as in Chromium not on an inner `<svg>` (reported), and on a `<use>`
  only `x` and `y`. What only points at a shape, as `<textPath>` and `offset-path` do, still sees its attributes.
- `crisp.blood`: `shape-rendering` without soft edges: the outline becomes rectangles of whole pixels, which any paint can fill. A line thinner than a pixel is one pixel wide and fainter; Chromium makes it soft again
  as soon as it has a `stroke-linecap` or `-linejoin`, and this does not. `vector-effect: non-scaling-stroke` widens the path in the measures of the outer SVG (`Drawing.base`).
- `effect.blood`: `<filter>`, on parts of a drawing and on boxes of the page: blur, offset, flood, blend, composite, merge, colours, morphology, shadow, tile, noise,
  displacement and `feImage` with a file. What works along the screen in a turned drawing is reported. Light and `feConvolveMatrix` are in `light.blood`. `Pane` is a picture on the way,
  with its colours as light or as written. Blurs are true Gaussians, where Chromium takes three boxes and leaves blurs under 0.8 pixels out.
- `inlay.blood`: `<image>` in a drawing. `picture_pixels` unpacks a picture for all; an SVG as a picture shows the `data:` pictures in it, up to 4 deep.
- `guest.blood`: `<foreignObject>`. What is in it is laid out as a box of the page after everything else (`lay_guests`), with the way through the drawing as its transform, so `inspect` and the checks know it.
  It hangs in `Frame.guests` of the SVG, not in `kids`, and `draw_guest` paints it with a `Painter` of its own when the drawing comes by. Not through a `<use>`, in patterns or masks, or in SVG files, with a
  report. Of a `<switch>` the first kid is drawn that asks for nothing missing; its language is English.
- `check.blood`: `find_faults`, for what is wrong with a page that is drawn as it asks: `overflow`, `wide` (the
  page scrolls sideways), `clipped`, `shortened` (an ellipsis), `contrast` (WCAG 2, AA) and `hidden` (covered,
  or in the colour of its background). Contrast comes from painting the page without its text and with a block
  for every letter. It leaves alone what is placed by hand, disabled controls, and text for screen readers.
  After the first strip `Flow.reach` says how far each frame reaches, and what cannot be on a strip is passed over. What must be reported wherever it stands has no end to its reach (`own_reach`, `draws_apart`).
- `why.blood`: which declaration won each property, by running the cascade a second time with `Cascade.watched` on.
  Every finding has `from`: the declarations behind it, through inheritance and `var()`. `inspect` lists for each
  box the author's rules that count, with the declarations that won. Colours of pseudo-elements are followed in
  findings only. `inspect` leaves out the browser's rules and custom properties that nothing on the element takes.
- `field-sizing: content` makes a text field a control as wide as its text and a `<textarea>` a box with text in it. A `<select>` keeps the height it has otherwise, a few pixels more than Chromium's.
- `control.blood`: what form controls show, how wide they are and their native look as Chromium's on Linux: text fields, buttons, lists, sliders, progress
  bars, meters, file and colour fields. Fields for dates are in `moment.blood`. A `<legend>` is placed by `place_legend` in `layout.blood`.
  A border or background from the page takes the look of its own from a control (`Style.dressed`), but not with `revert`. `accent-color` goes to what draws ticks, bars and knobs.
- `gauge.blood`: the pieces of sliders, progress bars and meters that the page dresses itself (`::-webkit-slider-thumb`, `::-webkit-slider-runnable-track`, `::-webkit-progress-bar` ..). Their styles are worked out when they are needed (`piece_style`) and are not kept in frames. The track says how high the slider is (`slider_height`), and the knob starts at the top of
  the track. A knob is dressed only when both it and the slider have `appearance: none`. Transforms, opacity, filters, clips and masks on pieces are reported. Without a report: a disabled slider still shows its track, and pulling at one reckons with a knob of 16 pixels.
- What a layout reports about an element goes through `say_of`, so that it is said again when the element is taken over; a report may not depend on a value that moves. `Room.probe` (`Probe`) says whether a cell is only measured first, and is in `key_of`. `::details-content` has a frame without a node (`add_rest`): what it would pass down is reported and not done, and it does not move.
  In a table with shared borders `hidden` wins, then the widest, then the style (`SHARED_LOOKS`), then the first; at a corner the wider one goes on (`join_corners`).
- `names.blood`: the page by role and name, for agents and screen readers: `fleam names PAGE W H FONTS`, `Page.names`, `App.names`, `FLEAM_NAMES`, the step `names`. Roles by HTML and ARIA, names by the steps of the standard, a line for each: `- link "Home" @12 url=/`. On a live page the number stays with the element: `click @12`,
  `App.find_point`. Only what shows is told, and with a modal dialog open only that. Of the front pages of 20 sites and the ten bench pages 92% of the lines were those of Chromium's own tree, in the same order (26 December 2026). On purpose different: SVGs without a name are left out, nothing in a tab or button is told by itself, a `<figure>` is called by its caption.
  Without a report: text of `::before` and `::after`, pages in frames, `aria-owns` and `aria-describedby`. The text of `<title>` is in the tree for this.
- `open.blood`, `web.blood`: `fleam open ADDRESS|PAGE.html [STEP]..`, for agents: the steps of `fleam live` as arguments or from the input, the web by `curl`, and pages that lead to pages. Only the command line does this. What a page may reach and read is decided in `web.blood`, by `Errand.from`, the origin of the window that asks: CORS with its questions beforehand, looked at anew for every step of a redirect (`sent_on`; `curl` never follows by itself), cookies only for the site itself (`takes_cookies`),
  nothing from this machine or its network for a page from elsewhere (by name, and by the address that answered), no files for a page from the web, and none to read for a page that is a file. Text in what goes to `curl` is quoted (`settings_for`). Fonts are those of the machine (`usual_fonts`), so its pictures differ between machines; `--fonts` or `FLEAM_FONTS` says otherwise.
  Tried by hand against two servers and on 10 sites (26 December 2026). Not there: tainted canvases and sheets of other sites, cookies that `document.cookie` sets, `credentials: "include"`, `SameSite=Strict`, `no-cors`, a sandbox. A page is ready when nothing but what it only sends was fetched for a second of its time (`Shelf.calm`): one that moves by a script does so for ever. The guide is [docs/agents.md](docs/agents.md), the skill `skills/fleam/SKILL.md`.
- `inspect.blood`: computed styles, boxes with their rules, problems and findings as JSON. `box` is where layout puts a box; `shown` is there too when a
  transform moves it.
- `page.blood`: `Page`, what a host works with: fonts, HTML, window and the files it asks for in; `report`, `inspect`, `styles`,
  `height` and `draw` (any rows) out, `scroll` for fixed and sticky boxes. It lays out when an answer needs it and forgets that on a change.
- `cabi/`: the C interface over `Page` (`abi.blood`) and `App` (`live.blood`, `fleam_live_*`), a package of its own with `caps: []`. `fleam.h` is written by hand and `check.sh`
  holds it against the generated one. `try.html` is a host in a browser, over the WebAssembly build, to try pages by hand (see README.md). Handles are checked numbers from `std.hot`; a trap answers 0 and costs the
  handle, not the host (in WebAssembly it throws). `host.c` is the example and the test, `host.mjs` the same for WebAssembly.
- `doc.blood`: the page as scripts will change it: `Doc`, a tree of linked `Knot`s with what `Dom` leaves out (comments, the text of scripts, templates, shadows as they are written, what is typed in a field). `doc_of` reads a
  page, `read_piece` a part of one for `innerHTML`, `markup` writes one out, and `dom_of` makes the `Dom` that is laid out and drawn. All 37 bench pages and 20 saved sites gave the same `inspect` through it as straight.
- `Knot.traits` holds what a shadow root allows (delegates focus, clonable, serializable, declared), whether a tick gave way to another (`GAVE_WAY`) and whether a `<link>` lost its `disabled` (`SWITCHED_ON`). `Knot.owner` is the form the parser gave a field, until it moves.
  `settle_ticks` in `live_match.blood` keeps one radio button per group and one option per list, off the page too: call it after anything that moves or renames them. What a live list answered last is kept beside it (`list_has`), never in its items, as the engine reads
  those without asking. `Painter.passed` in `pick.blood` collects all boxes at a point. `checkpoint` in `dom/*.js` runs before the jobs of the engine and `afterJobs` puts something behind them; that is how unheard rejections are said.
- `live_match.blood`: selectors on a `Doc`, for `querySelector` and the like. `live_tree.blood`: what `Node` and `Element` do with the tree; the comments `/// dom:` say under which name.
- `live.blood`: `App`, a page with its scripts, for a host that has a clock, a pointer and keys: `load`, `run` (does what is due and says when there is something again), `asks` and `answer` for files, `fetch` and going
  elsewhere, `pointer`, `key`, `text`, `wheel`, `resize`, `said` (the console, and what a script asked for that is missing here), `draw`, `inspect`, `script`. Nothing happens by itself: same input, same page, so random numbers
  come from a fixed seed (`Live.turns`), `crypto.getRandomValues` too, unless the host gives another (`seed`). A script gets `FUEL` steps per action. The page is laid out again when an answer needs it and `Doc.seen` has moved; what did not change is taken over (`reuse.blood`).
- `dom/*.js` is what is easier in JavaScript: classes, events, forms, timers, `fetch`, watchers. All files are one scope and go in the order of their names. What needs the tree or the layout is in Blood: a comment `/// dom: Class.name`
  or `/// dom: .name` (then it is `n.name` in the scripts) above a function that takes the `Doc` first, `/// app:` above one that takes the engine. After a change in either:
  `sh bench/dom.sh`, which writes `dom_natives.blood` and `dom_code.blood`: the scripts as steps, read when fleam is built (`js/pack.blood`), so that a page does not have to. What is missing calls `n.missing`, so that it is said.
- `live_page.blood`: places and sizes, scrolled boxes (`Live.inner`, `slide`). Scrolled sideways, all boxes of the page are moved (`shift_page`), so `x` is that in the window everywhere; down, only what the window holds is. `live_style.blood`: `style`, `getComputedStyle`, sheets. `pick.blood`: what stands at a point, by painting one pixel with every box in its own number.
- `strike.blood`: which part of a drawing stands at a point, for `elementFromPoint`, the pointer and `:hover`: the drawing is gone through with `Drawing.aim` on a canvas of one pixel, and `Art.hit` is the last part that holds the point, by `pointer-events`. What a `<use>` shows counts as the `<use>`.
  `clip-path` counts there and on boxes of the page (`is_clipped_here`). The same parts as in Chromium at 3,503 of 3,570 points of a page with shapes, text, clips and turned drawings; the others lie in letters of another font and at the last half pixel of a box (27 December 2026).
- What `getComputedStyle` says of properties that are not in a `Style` as written comes from `UNHELD` in `live_style.blood` and a second look at the cascade (`quiet_word`); shorthands and other names from `joined_word`. What a shorthand says of a part that stands in `UNHELD` comes from `part_said`.
  Of 209 shorthands set over longer ones 11 leave another computed style than in Chromium (26 December 2026), addresses of files not counted: 4 by `text-emphasis`, 2 by `caret-shape`, 2 by the spelling of `offset-path`, and `font: caption`, `text-wrap: stable` and a `background-size` of one value. Of 360 names on a plain `<div>` only `text-emphasis` is empty here and not in Chromium.
- What scripts read back of a style: `words.blood` (properties a `Style` holds in another form, and the names for the start and end of a line), `tone.blood` (colours as they are written: `Tone` is one in its own space, with what is missing, and `tone_mix` mixes any number of them), `ramp.blood` (gradients and
  sets of pictures). `getComputedStyle` gives colours in their own notation (`in_own_words`) and whole addresses in `url()`. `element.style` puts gradients and colours in the browser's words, but most other values stay as they were written: `flex: 1` reads as `1`, `aspect-ratio: 2` as `2`, `translate: 10px 0px` as that.
  `words_tests.blood` has what Chromium says of some 50 values.
- `new_name` in `live_style.blood` gives the names of WebKit their newer one in `element.style`; the prototype has only those in `STYLE_PROPS`. `flow-start` and `flow-end` are kept as `flex-start` and `flex-end`, and scripts read the newer names from `getComputedStyle`.
- An inline element that shows nothing itself and has inline ones of the same letters in it is as large for scripts as what is in it (`is_shell` in `live_page.blood`), as in Chromium, however high its line is. A flat one with a block in it is nothing wide (`app_rect`), as its last piece is. `inspect` says where layout put it.
- `live_run.blood`: `fleam live PAGE W H FONTS [STEPS]`, steps such as `click SELECTOR`, `type TEXT`, `wait MS`, `run SCRIPT`, `draw FILE.png`, `move|down|up X Y [MODS] [BUTTON]`, `touch down|move|up|leave X Y [ID]`, `hints`, `paste TEXT`, `hand KIND[@NAME] DATA`, `drag over|drop|leave X Y`, `feed open|text|bytes|close DATA`, `motion off`; the clock is that of the page, so waiting takes no time.
- `canvas.blood`: what a `<canvas>` can do, without anything of scripts: `Slate` is one with its pixels, pen, path and clips. A plain colour goes straight onto it, all else by way of a layer (`Slate.ink`). Text is shaped by a frame made for the moment
  (`shape_words`). A page gets 100 million pixels of layers (`MOST_INKED`), then a report. `live_canvas.blood` has what scripts call, and `dom/74-canvas.js` the classes: `2d` and `bitmaprenderer`, `Path2D`, `ImageData`, `ImageBitmap`, `OffscreenCanvas`. While a page is
  drawn its canvases hang in `Flow.pictures` with their pixels (`hang_slates`). `Doc.inked` counts drawings, so that the host knows there is something new without a new layout. No WebGL, no colours beyond sRGB, no `url()` in a `filter`.
- `secret.blood`, `live_crypto.blood`, `dom/78-crypto.js`: `crypto.subtle` with digests, HMAC, AES-GCM, HKDF and PBKDF2, by published cases and web-platform-tests; keys with two halves (RSA, ECDSA, Ed25519 ..) and other kinds of AES are reported. Not `std.crypto`: it was not tried whether that needs native code.
- `dom/54-fonts.js`: `document.fonts` and `FontFace`. Fonts only a canvas or a script asks for go by `Page.also` and `signs`. What a script adds stands as a rule behind the sheets the page adopted.
- `dom/26-ranges.js`: `Range`, `Selection`, `TreeWalker` and `NodeIterator`, which go along with every change of the tree. `dom/28-xml.js`: XML read and written. A form is asked for its fields by name in Blood
  (`field_called` in `live_page.blood`), and a field may be called `reset` or `elements`: nothing in `dom/*.js` may ask a form for something by a name.
- Modal dialogs and popovers stand on top of the page: `Doc.tops` and `Dom.tops` have them in the order of opening. Layout passes them by (`Flow.raised`) and puts each, with its `::backdrop`, in a layer of its own under the root once the rest is done (`raise_tops`). `dom/82-tops.js` has the steps of the standard for opening, closing, focus, Escape and a press outside.
- What is wrong with a field is known in `dom/40-forms.js` only. `judge` puts it in `Node.bits` before a layout when a sheet has `valid` in it, and before a selector with `valid` is held against the tree (`judged`; `bench/dom.pl` adds the call for every argument named `sel`).
- `fleam live` also opens a folder with a saved site: `saved.txt` in it has a line `ADDRESS<tab>STATUS<tab>FILE<tab>TYPE` for every file, the page first. Steps for those: `lost` lists what was asked for and is not there, `date MS` sets the clock (`App.starts`), as many
  sites show the year or how long ago something was, and take what the server wrote for a mistake when that differs.
- Scripts of the parser wait for the sheets by `<link>` before them, and `defer` and modules for all. `rooted` in `live_page.blood` brings the page up to the tree without a layout, `laid` with one. There are no `ontouch…` handlers on purpose, as sites take those for a telephone.
- Import maps (`Mapped`, `host_file` in `live.blood`): by whole addresses and by `scopes`, and what an earlier map said stays. `standing` in `dom/90-window.js` has the scripts of the page as it came: any other one that is put there runs at once, also while the page is read.
- `dom/81-editing.js`, `live_edit.blood`: `contenteditable`, undo (fields too), paste, `Selection.modify` and the few `execCommand`s that are there; no `<span>`s with styles. Steps over letters, words and lines are in Blood (`.walk`, `.around`, `.placeIn`, `.markRect`). The host hands over the clipboard with `App.hand`, then `App.paste`; control and V by
  themselves answer false.
- `dom/83-drag.js`, `live_drag.blood`: dragging. `Live.drag` is one for all windows. While something of the page is dragged, `App.pointer` moves it and Escape puts it back. From outside: `App.hand`, then `App.drag("over" | "drop" | "leave", ..)`, in C `fleam_live_drag`.
- `moment.blood` (what a field for dates shows, and its width), `live_card.blood` (what opens: a page of its own drawn over the window, one for all windows, `Card.pane`), `dom/84-dates.js` (typing in the parts, calendar, clock, colours). What is half typed is in `Doc.parts`. Scripts may open one only after someone did something (`spendAct`, `isActing`,
  `navigator.userActivation`). Suggestions from a `<datalist>` are reported.
- `dom/87-hands.js`, `live_hands.blood`: `App.touch` (a tap is told as a mouse too, `tap`), pointers that are held (`holders`, `settleHold`), the menu (`askMenu`), scrolling with the keys (`scrollKey`), and `App.hints` with `cursor`, `menu`, `keyboard` and `enter` (`FLEAM_HINTS`, `fleam_live_touch`). What a pointer leaves and enters goes through `crossing` and
  `boundary` in `dom/80-input.js`; `unpress()` drops a press so that no click comes of it. No pens, no zoom with two fingers, no fling.
- `live_pick.blood`: which letter stands where (`spots`), for what someone picks with the pointer, the place where they type, the arrow keys in a field and `Range.getClientRects`. Before a page is drawn `pickedNow` in `dom/80-input.js` says what is
  picked, `lit_now` makes `Lit`s of it, and `paint_lines` paints them behind and in the letters. Of 96 random presses, drags and double presses on a page the places were those of Chromium but for three double presses beside a line. The mark does not blink. Copying goes to
  the host as an errand `go` with the method `copy`; what is pasted comes in by `text`.
- `live_menu.blood`: the open list of a `<select>`, a small page of its own drawn over the window, so that nothing on the page can see it or change its look. While it is open the pointer and the keys go to it (`pointer` and `key` in `dom/80-input.js`).
- `:hover`, `:active`, `:focus`, `:focus-visible`, `:focus-within`, `:target`, `:modal` and `:popover-open` go by `Node.bits`, which only a `Doc` sets.
- `url.blood`: addresses by the steps of the URL standard, and what one part of them becomes when it is set (`Url.with`). Names of hosts in other letters become `xn--`; which characters a name may have goes by the tables of `js/letters_data.blood`, not by a table for names.
- `dom/52-sheets.js`: the rules of sheets as scripts see and change them. Taking a sheet apart for scripts is dear: `waitsIn` asks its text for `@import` first, and stops at the first other rule (Slack: 62 and 29 thousand million instructions). A sheet brought in by `@import` has `[HEARS]`: its rule and its name. Once changed, it is written into the page itself, and so are those after it. A rule keeps its text until somebody asks what is in it. The declarations of one hang on an element that is nowhere (`cssrule`, or `cssface` where any name goes). What was changed is written to the tree before the next layout (`writeSheets`).
- `dom/56-highlights.js`, `live_glow.blood`: `CSS.highlights`. `glowNow` says right before a page is drawn what glows (`Live.glowing`, one per window), painted as what is picked is.
- What a page may never use is made at the first look: `lazily(load, 'Names')` hangs the names on the window (`n.pair` with a fifth argument: a name of the real window, not listed), and `// later: NAMES` puts the body in `dom_late.blood`, packed by `fleam-js late`, which `app_latent` unpacks at its first call (`n.latent`).
  `sh bench/dom.sh` writes that file too, and needs a `dom_code.blood` that can be read: after a conflict take one side whole, then run it.
  `bench/dom.pl` stops when such a part uses a name of the shared scope that is not in its list.
- What the scripts of `dom/` need not do when nobody would notice, asked of the `Doc` for all windows at once: `n.heard(type)`, whether anyone ever listened to such an event or wrote it as an attribute (`isHeard`; what adds a listener has to call `toHear`), `n.based()`, whether there ever was a `<base>`, `n.shades()`. An `IntersectionObserver`
  asks `n.sights` once per frame which of its elements stand otherwise, and works only those out. A scan over all elements in `dom/*.js` for every event, frame or address is dear: of the front pages of Chakra and shadcn that was some 30% of all work (26 December 2026).
- What stands on the classes of a page is read there, as libraries take it from the prototype and put their own in its place. What an object knows is a record in `x[OF]`, and `n.slots(C.prototype, 'a b c')` makes getters in Blood that read `x[OF].a` and throw on anything else (`app_slots` in `live.blood`; they are made when somebody asks for them, so hundreds cost next to
  nothing). `row(C, record)` makes one, `steady` numbers with a name, `handlers(proto, 'load error')` the `on…` pairs, `HEARING` has those all elements share. Lists keep a quick `length` of their own, and the one on the class (`long`, `n.lengthOf`) is for who takes it from there: put in its place, it is not asked by `list.length`. An own `isTrusted` on every event is not there. `document` is a getter on the window, as `location` is.
  Of the interfaces that Chromium has as well 534 names are missing (1,070 before, 26 December 2026), those looked at by what is obsolete, Chromium's alone or not there at all: what is not supported stays absent, as scripts ask `'x' in navigator`.
- `dom/72-fetch.js` (`Headers`, `Request`, `Response`, `fetch`) and `dom/73-xhr.js`: made at the first look. A body is `{ bytes, stream, spent }` in `x[IN]`. A stream that is sent is read to its end first, as the host takes a body in one piece. A `Blob` has its bytes in `[IN]`, never changed, so a `slice` shares them. An `XMLHttpRequest` that is waited for: see `live_again.blood`. Without a report: `no-cors` answers can be
  read, `integrity`, `cache` and `credentials` do nothing.
- `dom/65-times.js`, `live_times.blood`: `performance`. Every errand and its answer is noted (`note_asked`, `note_came`), at most 250 until a script asks; which element a file is for is looked up then. `PerformanceObserver` knows `mark`, `measure`, `navigation`, `paint` and `resource`; other kinds are not in `supportedEntryTypes` and are reported when asked for. First paint is when the host first draws, so without that there is none.
  Not right yet: frames and workers have the clock of the page (`timeOrigin`), files that never came have no entry, and what was in a cache of the host looks fetched.
- `dom/75-lines.js`: `FileReader`, `WebSocket` and `EventSource`. Lines go by the host: errands `socket` and `stream` ask for one, `send` and `shut` go out under the same number, and `App.feed(id, "open" | "text" | "bytes" | "close", data)` brings what comes in (`fleam_live_feed`). A host without lines answers with 0, as `fleam open` does; that is reported. In `fleam live` a step `feed open|text|bytes|close DATA` plays the other end
  of the line that was asked for last (`\n` is a new line), and without any such step there are none.
- `dom/57-navigation.js`: `navigation`, over the history of `history`. `dom/58-patterns.js`: `URLPattern`. `dom/71-streams.js`: Streams. `live_pack.blood`: `CompressionStream`; no brotli.
- `dom/66-cookies.js`: `document.cookie` and `cookieStore` over one jar for all windows (`S.jar`), by host, path, `domain`, `secure`, prefixes and expiry, and by the address the page came from, whatever `history` says later. The jar of `fleam open` is that of `curl` and another one: what a server sets is not seen here, and what a script sets is not sent.
  Of `cookiestore` in web-platform-tests 178 pass and 27 fail without a server (26 December 2026): service workers, cookies of a server, and the address of a file.
- A function of another window works on the window it is called on (`frame.contentWindow.setInterval.bind(window)`), as sites take fresh ones out of a frame and let the frame go: `callsOf(this)` in `dom/90-window.js`, for timers, frames, `fetch` and `matchMedia` only. Another one that this is wanted for goes in `S.calls`.
- A class that extends `Event` puts what it knows in the record that is there, `this[OF].x = ..`: `this[OF] = {..}` takes the type and all else with it.
- `dom/59-databases.js`: `indexedDB`, in memory, per origin in `n.shared()`. `dom/61-keep.js` writes it and `localStorage` as one text: `App.keep()`, `App.kept(s)` before `load`, in C `FLEAM_KEPT` and `fleam_live_keep`. `sessionStorage` and cookies are not in it.
- `dom/62-tasks.js`: `scheduler`. `dom/63-keepers.js`: locks, caches, clipboard, permissions, `userActivation`; nobody is ever asked anything. `dom/64-trust.js`: trusted types, not enforced, with a report. Databases, streams, patterns, caches and locks work in workers, so they may not touch `document` or `window`.
- One clipboard, that of the host: out by the errand `copy` (text in `url`, HTML in `body`), in by `App.hand`, followed by `App.paste` when someone pastes or by `App.answer(id, 200)` when a script asked with the errand `paste` (403 when it may not).
- `dom/31-drawings.js`: the interfaces of SVG. Which attribute is what stands in `DRAWN_PARTS` in `live_page.blood`, hung on by `n.drawnParts`.
- `dom/76-intl.js`: `Intl` and the `toLocale…` functions: English in full; of Dutch, German, French, Spanish, Italian and Portuguese numbers, money, dates, lists and plurals; every time zone. What else is asked for is
  said. `dom/77-names.js` has the English names for `Intl.DisplayNames`, those of regions and languages of two letters in the six others, and how `Intl.RelativeTimeFormat` says things in those, 67 KB in all, read when a page first asks (5,760 answers as in Node 26): `node bench/names.mjs > dom/77-names.js` writes it. `CALLED` in `dom/76-intl.js` has what 77 languages call themselves, as menus to choose one ask that. A comment `// later: NAMES` above a function in `dom/*.js` has `bench/dom.pl` pack its body as a text that is read at the first call; NAMES are what it takes from the shared scope.
- `js/zone.blood`, `js/zone_data.blood`: time zones from 1970 on, with the rules that go on for ever; before 1970 a zone has the time it had at the start of 1970. `node bench/zones.mjs > js/zone_data.blood` writes the tables (33 KB) from the tzdata of the machine and the English names of the ICU in Node. The zone the clocks are in
  belongs to the engine (`Engine.zone`), so pages, frames and workers share it: Greenwich unless the host calls `App.zone("Europe/Amsterdam")` before `load`, `fleam_live_zone` in C, the step `zone NAME` of `fleam live`, `fleam-js run --zone NAME FILE`. A zone goes by the name browsers give it (`Asia/Calcutta`).
  `live_zone.blood` is what `dom/76-intl.js` asks. Names of zones are those of ICU, by its rules for `shortGeneric` and the like (`Engine.zone_words`). In other languages than English only those of Europe, the four large ones of North America and Greenwich are there; for all else the English name stands there, with a report.
  Without a report: `Etc/GMT0`, `Greenwich` and the like are named as UTC. Different from Node on purpose: a range of times keeps an offset that was asked for.
- `js/`: a JavaScript engine by itself, a package that knows nothing of pages. `lex` and `parse` give leaves, `code` finds what belongs to which scope, `emit` writes steps for a machine with a stack, `run` runs them, `quick` runs the steps plain code takes nearly always, with all it needs in local variables, and gives back to `run` whatever is not easy (it cannot throw, clean up or call the host), `flow` has what
  stops half way (generators, `await`, promises), `module` scripts and modules, `heap` all values with their hidden shapes and the cleaning up. Values are numbers of places in the heap (`Val`), so whatever is in the hands of
  Blood code while a script can run has to be on the stack or `held`. The library is in `lib_*`, `regex`, `letters`, `big`, `view` and `proxy`: a comment `/// js: PATH LENGTH` right above a function declares it, and
  `perl bench/natives.pl > js/natives.blood` has to be run after that. The host is a trait (`Host`); work is counted in `Engine.fuel`. `js/run`: `fleam-js run FILE`, `fleam-js module FILE`.
  Where a step has its values and puts its answer is told at `Ins` in `code.blood`. What a spot remembers (`Found`) has to be given up when `Heap.turns` moves, and `plain_above` says whether a property may be added without asking. The stack is `Pile`,
  and arguments stay on it. A loop in Blood over a length that a script says goes through `key_at` or `count_step`, and a list made in memory through `not_too_long`. A module has code of its own that makes its functions (`Links.first`), run for all
  modules before the first one starts.
  Buffers that change size are `Elastic` in `heap.blood`, with the views that follow them; ask `is_open` before using a view after anything that can run a script. `Iterator.zip` and the like are JavaScript in `ZIPPERS` in `lib_list.blood`, read at the first call.
  `RegExp.$1` and what goes with it is there (`Engine.lately`), as libraries go by it; one for all realms.
  An object that gets many properties by names that are worked out has a layout of its own (`named_by_script`), or every word in a list would leave a shape behind. The site of Svelte took 980 MB before that, and 140 after.
  `quick` goes by `Ins.fast`, which `quicken` settles when a function is opened; what it cannot do goes to `run`. `Engine.slowly` turns it off, for tests: `printed` runs every script as it is, cleaned up all the time, and slowly. New quick ways get a line in `js/ways_tests.blood`. Marks in `Found`: `NOTHING` never tried, `OF_TEXT` a text, `LOOSE` not to be remembered, `turn | ASKS` a getter or setter
  that has to be called, holder `ITSELF` for one of its own. `length`, `name` and `prototype` of functions are never remembered, as they do not show in the shape.
  The parser names words by number (`Words`, the `W_…`); a `Leaf` is 28 bytes, as they are the most a page with long scripts ever holds. Its kids and units are in lists of the `Parser`, each list behind its length, and `from` is 0 for an empty one (`first_kid`, `past_kids`, `units_at`). `.Num` and `.Big` keep their bits in `from` and `b`, and an operator has its sign in `c`, so whoever goes over leaves must not take those for places. `WRAPPED` shares a bit with `STARTER`, which only members have. A function stays packed in `Source.shut` until its first call: `shut` writes it, `open` makes its `Ins`, its `Found`s (`SPOT`) and its lines. Ask `Code.open` before
  reading `Program.all`. A new `Do` goes in `STEPS` and `step_number` in `pack.blood`, in the same order there: the ones scripts use most stand first, as the first 28 (`IN_ONE`) take one byte with their mask. One with a `SPOT` in `b` goes in `has_spot`, as that is not written. Numbers take seven bits a byte; only the scripts of `dom/` are written in letters (`Program.spells`, `Source.spelled`). A text with units over 255 is in `Heap.wides`, at `Text.wide`. In patterns a run of single characters is one `Try` with a `kind` from `RUN` on; `find_starts` has to know every new `Re`, or give up on it.
  Search in a text as it is kept (`place_in`), not in a copy: `lastIndexOf` in a file of 7 MB copied it every time. An arrow function has the method that its `super` goes by in a cell, and the step says in which (`Maker.above`).
  `eval` called by its name sees the variables around it, as players of Lottie files need that: a function with such a call keeps all its variables in cells (`sees_all`), the step `Eval` hands those over by a function that nobody calls (`eval_step`), and the text is read with the scopes around it laid out again (`settle_eval`). What it declares by `var` in a loose
  function goes in an object that is asked like that of a `with` (`Scope.holds`). A page that puts a function of its own in the place of `eval` says so with `n.standsForEval`. Of the 815 tests of test262 on `eval` 648 pass (529 before); most of the rest are about `arguments` in parameters.
  Left out on purpose: octal numbers of old. Not there: `Intl` (pages have a small one, `fleam-js` none), `Temporal`, `SharedArrayBuffer` and `Atomics`, decorators, `\q{}` in patterns.
- `avif/`: AVIF and AV1 pictures by itself, a package that knows nothing of pages: 8, 10 and 12 bits, grids, alpha, film grain, turned and mirrored. 439 files from sites gave exactly the planes of dav1d (26 December 2026), 3,000,000 damaged cases no failure. It makes the program 283 KB larger; a picture of 1200 by 800 takes
  14 to 17 ms, 3 to 4 times what dav1d takes on one thread. Refused with a report: frames that build on others (films, progressive ones), ICtCp, more than 4,000 items. PQ, HLG and linear light are drawn as they are, with a report. Without a report: gain maps and `pasp`. On purpose different: what `clap` cuts off is cut off, Chromium shows it.
  Sites send AVIF to anyone, whatever `Accept` says, so doing without left holes in pages. `avif/run` writes a picture out, and `avif/bench` has what it was held against.
- `wasm/`: a WebAssembly machine by itself, a package that knows nothing of scripts. `read` takes a module apart, `write` checks its functions and rewrites them in one go: every value has a place of its own behind the variables, a step says where it reads and where it writes, and variables
  and constants are only moved when they have to be (`Ent`, `settle`). `step` is the loop, `run` all it leaves to others: calls out of the module, growing, whole pieces of memory. When a function of the host is asked for `Store.call` gives `Host`, and `answer` goes on. A step is about 1 ns, so 32 of them count as one of a script.
  There: all of version 3 and the relaxed steps of SIMD. Reported: shared memory. NaNs are always the canonical one. `side.blood` has the steps for 16 bytes, which take two places each. A step goes by the first memory of its module; around one for another memory stands `UseMemory`. `pool.blood` has exceptions, structs and arrays: one row of
  cells, moved together when it is full. What is on the stack is looked at as if it could be a reference, all else is marked exactly. Types are numbers of the `Store`, the same for all modules when they were written the same (`group_key`). `steps` gets slower with every parameter, so what it needs goes in `Pool`. `Pool.often` cleans up at every
  object, for tests. Tables, memories and globals are not given back before the page goes, and all of it together may be 1 GB (`Store.most`).
- `live_frames.blood`: pages in `<iframe>`s on a live page. Every window is a `WinPane` with a realm of the engine (`js/realm.blood`); its number is that of the realm, and 0 is the page. What belongs to one window of `Live` is in `Side`, and `trade` puts it in place when `turn_to` goes to another window: a new field of
  `Live` that is of one window has to go in both. Public calls of `App` begin and end with window 0. `Knot.home` is the window of a node. Say that something changed with `Doc.saw(k)` or `saw_all()` and ask with `seen_here()`, never by `seen` itself. Never take knot 0 for the root: ask `Live.root()`. The scripts of `dom/` are unpacked once
  (`Live.dom_code`) and run for every window; `n.pair`, `n.listed`, `n.lend`, `n.hang` and `n.tag` define many properties at once, for whatever runs at the start. A frame with scripts takes 5.4 to 5.9 ms and 5 MB. At most 50 frames, 6 deep and 40 million pixels, then a report.
- `within.blood`: pages in frames of a page without scripts (`Page.seats`). The fonts of the host are lent to the page at work (`lend_fonts`), so ask what such a page wants through `seat_wants`. `Live.menu` is one for all windows, `out_of` turns a place in a frame into one of the page, and `lit_all` asks every window what is picked.
- `live_workers.blood`, `dom/86-workers.js`: `Worker` and `SharedWorker`, classic and modules. One is a window without a page (`WinPane.works`): it runs all of `dom/`, on the thread and the clock of the page, and what only a window has is taken away again (`workerMaker`: a new name on the window that workers
  don't have goes in its list). `importScripts` and an `XMLHttpRequest` that is waited for need their file at once. Files a script names are fetched before it runs; for any other it is let go and starts anew once the file is there, and what it sent before its end was held back, so nobody notices. After its first end that is reported. At most 16. A script that is at it for
  long sees the clock move by its steps (`time_now`), as some wait by asking the time.
- `live_again.blood`: an `XMLHttpRequest` that is waited for on the page itself. The host cannot answer in the middle of a script, so the page stands still, asks for the file, and is loaded anew with the answer at hand; nobody notices but by the time it takes, twice that of loading. At most four times (`MOST_STARTS`), only while it is young (20 s, and up to 1 s after `load`), and never once someone clicked or typed: after that, and in frames,
  the request answers nothing, with a report. Requests are told apart by address with long numbers left out (`named_request`), as those are often the time.
- `live_wasm.blood`, `dom/79-wasm.js`: `WebAssembly` for scripts. The bytes of a memory a script has in hand are swapped (`swap_bytes`): the machine works on its own, scripts on those in the `ArrayBuffer`, which is empty once the memory has grown (`take_back`) and cannot be handed on (`Heap.tied`).
  A struct or array is an empty frozen object for scripts (`object_of`; `faces` and `backs`). Marks go to and fro between the heap of scripts and that of modules (`mark_more_wasm`, `Thing.far`, `Pool.seen`), so circles through both go. What Blood code has in hand while a script can run goes in `Wasm.hands`. Every window has its own hook (`hook_of`), and the tag of
  what scripts throw is one for all. `wasm:js-string` runs in Blood (`text_step`), its constants are globals. Not there: JSPI, `type()`, buffers of memories that change size, the prototype of another window for `new.target`.
- Selectors are kept small, as sites have tens of thousands: a kind of `Simple` that needs more than a name has it in a list of one (`AttrTest`, `Counted`), and `snug` makes lists without spare room. That took 16 MB off the front page of GitHub.
- `shut_again` in `js/pack.blood` packs all functions again while none runs, once 60,000 steps are open, so whoever keeps a place in the steps beyond a call has to count it from the start of the function, as `put_away` does. `js/squeeze.blood` packs the texts of scripts, which only `toString` of a function asks for.
- A script of 4 KB or more that another window has read already, by the same name and with the same text, is not read again (`read_before` in `js/module.blood`); modules are. A page with two frames that all load one long script took half the work and 24 MB less (26 December 2026); of the saved sites it does next to nothing. What is kept per script has to be plain numbers: small pieces that stay behind after each script kept
  freed pages from going back, 6 MB on two sites, though the heap held no more.
- `Cascade.picked` remembers which fonts a look takes for `ch`, `ex`, `ic` and `lh`. What `font_gap` newly goes by has to go in `Picked`, and what belongs to the fonts of a cascade goes along in `renew.blood`: a mark that stayed behind there gave wrong sizes on changed pages with a font that has `opsz`.
- For texts of some ten letters a plain loop beats `contains` and `find` of the library, which are quick on long ones only (`has_word` has both).
- `tune/`: C for the command line only: `curl.c` starts `curl` for `fleam open` (with `std.sys.Process` the program was 260 KB larger, as that brings its threads along), and one setting of glibc, as Blood's runtime has glibc keep all pieces of up to 32 MB in its heap (`std.rt.tune_glibc_mmap`, once, at the first piece of 128 KB; the shared library does that in the process of its host too). With pages of their own for large pieces the peak of seven saved sites
  is 3 to 23% lower, for 0 to 3% more time. A host in C can do the same after its first page: see `fleam.h`.
- The text of a script is handed on, never copied: from the bytes that came, which are taken out of their buffer (`take_bytes`, `script_text`), to `run_given` or `add_module`, and `compile` packs it and lets it go before it makes the code. The peak of a page with one large script is right there: shadcn went from 213 to 175 MB.
- `Doc.called` has every `id` and `name` there ever was: scripts ask for many globals that are nowhere, and each took a walk over the whole page.
- Sets of letters in both cases are made from the tables in two passes (`with_cases` in `js/letters.blood`), not by asking of every letter.
- `js/order.blood`: `arrange(mut list) { (a, b) => .. }` sorts a list in place, and leaves alike things as they stood. Use it in place of `sort_by`, which takes some 15 KB of program for every call.
- `Heap.lately` remembers the last 1,024 properties that were looked for in a shape. `words_asked` in `style.blood` says in one go which functions and words such as `inherit` a value holds (`HAS_URL` and on): a new one that `made_ready` or `is_lonely` looks for gets a bit there.
- In `quick` a step ending in `Top` has its first value on the stack and its second in a place or a constant. `255 & x` is written as `x & 255` (`Maker.binary`), for `&`, `|`, `^` and `*`. A function of Blood has its number in `Thing.len`, by which `quick` knows `charCodeAt`. The hash of the class names of MUI, 45% of all steps on its front page, took 28% fewer instructions that way.
- A `switch` with six or more numbers in a row is searched by halves (`Maker.sift`), behind `IfOther`, which leads what is no number past them. What `quick` can do by itself of the library stands in `easy_native` and `text_native`; `f.call(..)` and getters get a frame of their own there (`enter_called`, `enter_getter`), and
  new properties go through `put_easy`, which asks what is above the object first. Keep the long ones out of the loop with `@inline(never)`: the same code within it made every step dearer. Iterators of the library give their value to `for` without an object around it (`walk_on`), as long as nobody replaced `next`, and `usual_flags` says the flags of a pattern without asking its eight getters.
- What counts in `quick` is how many values its loop has to keep at hand: one more pointer or length there costs every step about an instruction, 1% of Lit. So `s` is the stack as a view of its own (`let s: [Val] = stack`), `b` and `c` of a step are read where they are used (`all[step].b`), an arm that puts something on the stack asks for the room itself
  (`top >= whole`, or `room` for two), and calls out of the loop hand over as little as they can. Tried and dropped, as every site got slower: `apart` around each value that is read from the stack, and one question for all that `Return` looks at.
- A `Frame` is 56 bytes, as one is made for every call: `this` and the arguments stand on the stack before its places (`this_at`, `given`, `many`). `Frame.gives` says what becomes of the answer: that of a setter is for nobody, so both `quick` and `run` leave it out.
- Conditions become jumps right away (`Maker.jumps`, `decides`), and what is done only for its effect leaves no value behind (`effect`). The first constants of every program are `undefined`, `null`, `true` and `false`. `Plainly` is `LoadOut` with `undefined` after it, `LoadCall` is `Load` with a call: `quicken` joins those, `run` still sees two steps.
- `Heap.weaks` lists the things that hold others weakly, as marking came by them, so that the sweep need not look for those. `Engine.regex_lately` has 64 places for patterns that were read, by the number of their text; it is emptied in `clean`. A setter that a spot remembers is entered without leaving `quick` (`enter_setter`), as are `f.call`, `f.apply` and the iterators of maps and sets (`call_other`, `next_kept`).
  All of this took seven saved sites with much script (NPR, Lit, Monaco, MUI, The Verge, web.dev, Obsidian) from 277.7 to 237.4 thousand million instructions on 26 December 2026, Lit from 50.5 to 38.9, for 12 KB more program.
- `Heap.number_word` keeps the texts of the last whole numbers that were asked for (`Heap.counted`, 4,096 places, emptied by `clean`), and a spot remembers methods of numbers as it does those of texts (`OF_NUMBER`): `n.toString()` takes 1,000 instructions in place of 2,500 (27 December 2026). Keys that are numbers get their text there too, as `for .. in` asks for them.
- A constant of 2,147,483,648 or more is never a `Num` step: `pack` takes one of its numbers for a spot. Before 27 December 2026 `4294967294` in a script came out as another number.
- `js/coded.blood`: base64 and hex, `Math.sumPrecise`, and what `using` ends. A list of statements with a `using` in it stands in a `try` of its own (`using_open`); `DisposableStack` and the methods of iterators are JavaScript, in `ITERATORS` in `lib_list.blood`, read at every start (some 0.1 ms).
- `main.blood`: `fleam open`, `fleam live`, `fleam names PAGE W H FONTS`, `fleam check PAGE [W H FONTS]`, `fleam style PAGE W H`, `fleam inspect PAGE W H FONTS`,
  `fleam render PAGE OUT.png W H FONTS`, where `900+300` for H is a window of 900 scrolled 300 down, `fleam text FONT TEXT OUT.png`.

Not there yet, and reported as such: the scripts of India, Khmer, Myanmar and Tibetan (drawn letter by letter), Thai and Lao
lines that break between words, `hyphens: auto` in other languages than English,
vertical text inside an SVG, `intersection` for lines in the gaps of a flex box. `sizes: auto` on a lazy picture (the size is right, the file is chosen by
what follows `auto`). `window.open` that opens a window, history inside frames. Without a report: in the attributes of gradients, patterns and clips `vw` and `vh` count as 0 and `em` as 16 pixels, a rule that shows a `<style>` or `<script>` shows no text, and `lang` does not choose other letterforms.

Computed styles agree with Chromium on all ten pages: about 45,000 values, none different. Not
counted: sizes that need layout, 35 elements on `08-container` that wait on a container's width, and 31
values on native form controls (listed in `bench/styles.py`).
All 462 boxes on them are within half a pixel of Chromium's, those that are scaled or rotated too, and
so are the 62 on `bench/more/areas.html`, the 57 on `bench/more/lists.html`, the 95 on `bench/more/transforms.html`, the 35 on `bench/more/floats.html`, the 42 on `bench/more/window.html`, the 27 on `bench/more/sources.html`, the 92 on `bench/more/pictures.html`, the 48 on `bench/more/directions.html`, the 69 on `bench/more/columns.html`, the 66 on `bench/more/trims.html`, the 209 on `bench/more/sizes.html`, the 181 on `bench/more/pieces.html`, the 122 on `bench/more/tables.html`, the 99 on `bench/more/counters.html`, the 21 on `bench/more/fonts.html`, the 18 on `bench/more/icons.html` the 22 on `bench/more/drawn-in.html` the 60 on `bench/more/odds.html`, the 411 on `bench/more/anchors.html`, the 934 on `bench/more/shapes.html`, the 123 on `bench/more/media.html`, the 41 on `bench/more/zoom.html`, the 71 on `bench/more/queries.html`, the 51 on `bench/more/small.html`, the 43 on `bench/more/calc-size.html`, the 39 on `bench/more/letters.html`, the 152 on `bench/more/held.html` and the 7 on `bench/more/chart.html`.
Fuzzed after pictures came in: 12,000 damaged pages through layout and paint, without fonts and at 120 by 90,
and 20,000 damaged PNG, JPEG and SVG files. Before that 20,000 more pages, 57,000 for the parsers, 41,000
damaged values and 20,000 pages for the cascade. No failures.

Next: parts of pages of real sites that still differ, then what else the list above names.

Of the shaping: 19 sets of random short texts, 313,500 in all, in up to 96 installed fonts a set, gave the same glyphs in the
same places as HarfBuzz 15: Latin, Greek, Cyrillic, Armenian, Georgian, Hebrew, Arabic, Syriac, N'Ko, Thai and Lao, accents, brackets, and
Latin and Hebrew letters and numbers forced the other way. Only the heights of 625 Arabic texts differ, for the reason above. Bidi agrees with all of
Unicode's own cases (BidiTest.txt and BidiCharacterTest.txt, 862,000); those files are not kept here.

Of lines: 1,440 random paragraphs with Latin, Hebrew, Arabic, numbers, brackets, controls and inline boxes, 20 not within half a
pixel of Chromium. Those are odd: `unicode-bidi: plaintext` with isolates, edges around a `<br>` in an isolate, `<bdo>` over Arabic.

Of 1,800 more with nested inline boxes, many of them empty and with edges: 86 have a box off. Most of those looked at are inline boxes without edges around one with them, which
Chromium reports as high as what is inside. An empty box after a space stays with the word before it, and the line may end after the box.

Of `text-wrap: balance`: 28,000 words in inline boxes in some 1,900 paragraphs, with `<br>`s, floats and up to 50 lines: 3 words, in one paragraph, are off. Of `word-break`: all pairs of 49
characters as in Chromium, but for 7 of the 2,401 with `break-all`. Of 1,200 random paragraphs with
`overflow-wrap`, `word-break` and `nowrap` on parts of them, many of them 30 pixels wide or less, 220 have a box off (470 before this was done per letter). Of the short ones most
have a `<br>` or an empty inline box, or are a quarter of a pixel apart where a word is broken.

Of soft hyphens: of 1,200 random paragraphs with them in plain words 22 have a box off, of 1,200 with elements and spaces right around them 95. With `text-wrap: balance` on all of them 30 of 500 are off
(9 without the hyphens), with `pretty` 36 (1 without): Chromium also redoes the lines when the last but one ends in a hyphen, and what it then chooses was not found out. 8,000 damaged layouts: no failures.

Of `hyphens: auto`: of 14,344 English words 233 were parted elsewhere than in Chromium, before the common words were added; of 1,200 random paragraphs, with elements, `balance` and `pretty` too, 32 have a box off.

Of `revert`, `revert-layer`, `all` and the like: 160 random cascades with layers, 636,000 computed values against Chromium's. All agree but for the padding of table cells, which Chromium takes from
`cellpadding`, as the standard does not.

Of `offset`: 2,600 random boxes: 37 are off, most of them by a pixel on curves, which Chromium measures more coarsely, and by corners larger than an `inset()` leaves room for.

Of shadow trees: 3,000 random ones of 200 by 200, up to three deep, with slots, parts and up to five rules each, against Chromium's pixels: 52 have more than 60 pixels off by over
100 of 255, 6 more than 300. Half of the largest show the text of a `<style>`, the others looked at are a third of a pixel after a slanted word, and `:host::part()::after`,
which Chromium leaves out. 4,500 damaged pages with shadows: no failures.

Of layout: random pages of nested flex, grid, tables and positioned boxes, counted as wrong when any box is more than half a
pixel from Chromium's. Of 560 pages 1 is, and 2 when they run from right to left (147 and 150 before the gaps were closed). Of 560
harsher ones, with heights, percentages, limits, ratios and overflow everywhere, 20 and 32 (337 and 339 before). The scripts
that make these pages are not kept here. Of single declarations, on 25 December 2026: some 445 values of 150 properties, each on a box and on the box around it, in 19 small scenes (33,820 pages): 368 have a box more than 0.6 pixels off. Most of those are what is not there, with a report (`full-width` forms, `each-line`,
`ruby`, `math`), or `content-visibility`. Of 192 kinds of paint 22 have more than 8 pixels off by over 45 of 255, those looked at by what is reported or by less than a pixel.
Known differences, left as they are:
- floats that fill a column, a limit by content on a flex box or grid with a height of its own, `aspect-ratio` on the cells of a table;
- the narrowest width of `fit-content(80px) auto` under an item that spans both, and of inline grids with items that have a ratio;
- the width of a flex column whose items get theirs from a ratio, and of one that wraps with percentages for heights;
- `fit-content` with `max-height` and a ratio;
- on purpose: collapsed borders of rows without borders, and an inline box's edge counted with the widest word.

Of grids with names: 360 random ones with areas, named lines, the shorthands and subgrids in subgrids: 32 are off, nearly all by items of a subgrid that
ask for lines it does not have. Of transforms: 1,804 random boxes in boxes, in three dimensions too: none is off.

Of tables: 540 random ones with `<col>`, spans, percentages and fixed columns, a third from right to left: 20 are off, and 16 of 180 wilder ones. Before the
steps were redone 111 of 360 were. What is left is mostly shared borders in rows that have fewer cells than others. Attributes such as `bgcolor` and
`valign` are reported and not read.

Of boxes in space: 500 random scenes of 200 by 200, up to 7 boxes with `perspective`, `preserve-3d`, hidden backs and three functions each. 56 have more than 40 pixels off by over a quarter of the
scale; the boxes themselves are where Chromium says but for four. Those looked at were a hidden back of which Chromium still shows the children, and boxes it draws shorter than its own
`getBoundingClientRect`. A sweep in the test build goes a hundred times slower than the program: use `blood test --release` for those.

Of floats: 700 random boxes of floats, cleared blocks, text and boxes that keep floats out, counted the same way: 34 are off, and 52 of 700 from right to
left, most of them by the place of a box with nothing in it. Known differences: an empty box after a `<br>` or after floats, `clear` on a block that
is empty itself beside a float without a height, and a `<br clear>` at the end of an inline box (it clears here, not in Chromium).

Of columns: 160 random ones of nested blocks, lists and inline boxes: 3 are off. Of 480 more with `break-*`, limits and right to left too, 30. Of
1,600 paragraphs with `text-wrap: pretty`, 5 break elsewhere. After that, 21,000 damaged layouts with columns: no failures. With masks, shapes
and inline elements in pieces, 24,000 more damaged pages: none either; with shadows of text, counters, `contain` and animations 14,000, after one that hung
on a blur of a billion pixels.

Of flex boxes, grids and tables in columns, on 25 December 2026: of 1,080 random pages of columns 152 have a box off by more than half a pixel. Those looked at first have items with margins at the end of a column, which Chromium counts in
the height of the columns. Of 432 random paragraphs with effects on inline elements one has more than 60 of its 20,000 pixels off by a third of the scale, allowing a shift of one pixel; of 432 boxes with lines in their gaps none, and of 420
drawings with lines under, over and through text 4.

Of columns in web-platform-tests, on 25 December 2026, reference tests passed and failed, whether the Chromium of this machine passes them or not: `css-multicol` 378 and 82 (293 and 167 before), `css-break` 747 and 299 (413 and 633), `css-gaps` 127 and 417 (most of those reported). Of 540 random pages of columns 243 have a box off (332 before): text 10 of 60, cards 12, tables 16, floats 27,
boxes out of the flow 31, over all columns 31, flex 34, mixed 35, grids 47. Many of these were looked at while fixing. Known differences: items that stick out of grid rows, balancing steps a pixel apart, tables with captions or a height of their own.

Of grids, sizes and positions, on 25 December 2026, reference tests passed and failed: `css-grid` 767 and 718 (672 of those with a report), `css-sizing` 451 and 85, `css-align` 58 and 17, `css-contain` 398 and 19, `css-position` 198 and 18, `css-values` 146 and 31. Of 2,000 random scenes of nested grids, flex
boxes and blocks with ratios, `contain`, `calc-size()` and subgrids 339 have a box off by more than half a pixel (485 before).

Of lines along shapes: 1,200 random boxes with a float of 21 shapes, half with a margin, borders and round corners too: 69 are off, most of them by a pixel or less, as Chromium takes `path()` and `shape()` by
whole pixels and this does not. Of `corner-shape`: 80 random boxes looked at beside Chromium's; the dashes on bent borders start somewhere else.

Of boxes tied to another: 1,200 random ones with areas, sides, sizes, alignment and up to three things to try, a quarter from right to left: 6 are off, most of them with
`anchor-center` next to a side of its own. 4,000 damaged layouts and 500 pages: no failures.

Of real sites: the front pages of 20, saved with their CSS written out, without scripts and with our fonts in place of theirs, all draw. The pages and the scripts
that save and compare them are not kept here. Of 18 of them at 1200 and 600 wide: 99% or more of the boxes are within a pixel on 15, at least 96.9% on
the others but Wikipedia (90%), and in the top 6,000 pixels at most 0.09% are off by more than 60 of 255, but for GitHub (0.29% and 0.50%), which centres its README by the obsolete `align`. What was left then: Hacker News, which is written for quirks
mode and cannot come out right, letters of other scripts on Wikipedia, the BBC and Tailwind, for which Chromium takes fonts of the machine, animations without an end, media queries such as `hover` that a headless Chromium answers otherwise, and what
those sites ask by obsolete attributes or hide without scripts. In the saved copies `content-visibility: auto`
was set to `visible`: fleam lays out and draws everything, where Chromium leaves out what is not on the screen;
and `scrollbar-gutter: stable` to `auto`, as scroll bars take no room here. Boxes in shadow trees are not among those counted.

Of more sites, on 25 December 2026: these 20 and 120 others, over their full height at 390, 820 and 1200 wide. Share of boxes within a pixel, and of pixels off by more than 60 of 255: the 20 at 390 went from 81.2% and 1.93% to 87.8% and 0.94%,
at 1200 from 92.8% and 0.35% to 94.3% and 0.23% (below the top 6,000 pixels 98.3% and 0.13%). The 120 were looked at while fixing, so they say little about pages not seen: the last 23 of them had 95.4%, 94.6% and 93.7% of their boxes
right when first tried, and 96.7%, 99.2% and 99.2% after. Besides what is named above, what was left then: letters of icon fonts and emoji (which are there since), `width`, `align` and `cellspacing` as attributes (nginx, curl, numpy), animations by
scrolling (CSS-Tricks, LibreOffice; not tried again since these are there), films and their posters (Ruby on Rails, Deno). Subgrids in subgrids: of 400 wild random ones 114 are off. A `<select>` stands half a pixel lower than in Chromium at some sizes of text.

Of pictures in more than one size: 3,000 random `srcset`s with `sizes`, media conditions and `<source>`s, valid and not, gave the same file at the same
size as in Chromium, but for one that has no file at all and `sizes: auto`. Files it has in its cache already are chosen there sooner; the test keeps that out.

Of what lies over what: 1,200 random stacks of coloured boxes of 120 by 120 with every `position`, `z-index`, `overflow`, floats, opacity and some
transforms, scrolled 0 to 90, against Chromium's pixels: 5 have more than 30 pixels off by over 40 of 255. Boxes in the flow inside a sticky box
that is moved count for the height of the page as if it were not, as in Chromium. `contain` is done.

Of text in web-platform-tests, on 25 December 2026, reference tests passed and failed, of those the Chromium of this machine passes or not: `css-text` 1,097 and 427, `css-pseudo` 151 and 109, `css-inline` 99 and 60, `css-fonts` 243 and 125, `css-text-decor` 128 and 120, `css-content` 60 and 8, `css-lists` 90 and 112, `css-counter-styles` 48 and 371, and of `CSS2` `text` 339 and 70, `selectors` 465 and 14,
`fonts` 140 and 20, `linebox` 109 and 2, `lists` 145 and 11, `generated-content` 207 and 19. Of `::first-line`: 13 of 400 random paragraphs have a box off, of `vertical-align` on nested inline boxes 36 of 400.

After that, 7,500 damaged layouts with a wider list of properties, and 24,000 more with floats, fixed and sticky boxes, scrolled: no failures.

Of drawings: 1,200 random ones of 100 by 100, with `<use>`, `<symbol>`, inner `<svg>`, linear gradients and inheritance, against Chromium's
pixels: 19 have more than 20 pixels off by over a quarter of the scale. Of 1,200 more with radial gradients, boxes that cut off, `fill-rule` and
`stroke-miterlimit` too, 28 have, and one of those more than 100, by its dashes. One difference on purpose: a gradient kept in a `display: none` SVG works here.
20,000 damaged drawings: no failures. A page gets at most 100,000 elements in its SVGs, with those a `<use>` repeats, and then a report.

Of shapes placed by rules: 900 random drawings of 100 by 100, counted with a shift of one pixel allowed: none has more than 20 pixels off by over a third of the scale. On purpose different and kept out:
`transform-box: fill-box` on a `<use>` with an `x` or `y`, which Chromium forgets there and its own `getBBox` does not. 12,000 damaged ones: no failures.

Of text in drawings: 1,248 random ones of 200 by 120 in Latin and Arabic, with nested `<tspan>`s and nearly every attribute above, against Chromium's
pixels without hinting. Allowing a shift of one pixel, 14 have more than 150 pixels off by over a third of the scale and 71 more than 60. Those
looked at were a pixel up or down, or `textLength` with lists. Of 16,000 damaged pages with six
of these each and real fonts, 4 stopped the program, over two older mistakes with wide characters; a third was found by reading. After the
fixes 10,000 other pages had no failures.

Of text on a path: 800 random ones of 100 by 100 with lines, curves, nested `<tspan>`s, anchors and lists, counted with a shift of one pixel allowed: 82 have more than 20 pixels off by over a
third of the scale, 19 more than 60. Those looked at were letters with their middle right at the end of a path, and `textLength` on more than one element. On purpose different: a
`<rect>`, `<circle>` and the like can be the path too, as the standard says and Chromium does not.

Of clips, masks, patterns, markers, CSS transforms, blend modes and filter functions in drawings: 1,920 random ones of 100 by 100 with two of these at a time, against
Chromium's pixels: 39 have more than 20 pixels off by over a quarter of the scale, 2 of them more than 100; half of the 39 are markers, a few pixels each. On purpose different: several
shapes in one `<clipPath>` are all of them together, where Chromium sometimes leaves holes, and `refX="center"` is understood.

Of HTML in drawings: 600 random ones of 100 by 100 with up to three `<foreignObject>`s, turned, see-through, blurred and cut off, between shapes: one has more than 20 pixels off by over a third of the
scale, allowing a shift of one pixel, and 2 of the 3,444 boxes in them are off. 12,000 damaged ones: no failures.

Of filters: 480 random drawings of 100 by 100 with one to four steps each, half with clips too, counted the same way: 27 have more than 20 pixels off, 7 of them more than 100. Of 240
with CSS transforms 62 and 19, as Chromium filters a turned drawing before it turns it. On purpose different: `feTile` stays inside the region of the filter. Of 240 with
`<image>` 63 have, 2 more than 100; those looked at were edges that Chromium puts on whole pixels. 9,000 damaged drawings with both: no failures.
Of light, `feConvolveMatrix` and stitched noise: 600 random ones of the first two, one is off, and of 100 with noise none, even when a twelfth of the scale counts. On purpose different: a shape with hard edges gets
its bevel, where Chromium looks no further than the shape itself. 12,000 damaged ones: no failures.

Of dashes: 1,200 random drawings of 100 by 100 against Chromium's pixels. 135 have more than 20 pixels off by over a quarter of the scale,
nearly all by small amounts: dense dashes on curves, which Chromium measures more coarsely (measuring finer here changes nothing), and strokes that
run over themselves. 20,000 damaged paths and dash lists: no failures. With strokes that keep their width, 1,200 others: 40, 2 of them more than 100. A page gets at most 300,000 dashes, then a report.

Fuzzed with text in both directions: 15,400 damaged pages, 60,000 damaged GSUB and as many GPOS tables, and 2,000 pages in five
scripts with a damaged font. No failures. A paragraph of 30,000 Arabic words takes 0.46 s, and 20,000 accents on one letter end with a report.

Of the checks: they look at text, and at boxes only for sticking out. Text inside an SVG is not looked at, but for that in a `<foreignObject>`. A cut-off picture, text over other text, and
the contrast of icons are not looked at. Against Chromium on the ten pages and a page of faults, the 241 texts
on plain colours gave the same verdict, and the same contrast where it was too low, apart from a disabled button, which is skipped on
purpose; what is cut off was the same too, but for text pushed out of the window, which `scrollWidth` does not tell.

Of fonts: 17 variable ones from Google (Inter, Roboto Flex, Fraunces, Source Code Pro, Playfair Display, Noto Sans Arabic) as WOFF2 on one page: every box within half a pixel
of Chromium's. 60,000 damaged fonts and as many damaged Brotli streams: no failures. The fonts for the tests are made by `bench/testfont.py`.
Of CFF and CFF2: 9,000 letters of Source Serif 4, Source Sans 3 and Source Han Sans (plain and variable) at seven places on their axes against the outlines fontTools gives, both drawn here: 2 differ, by a tenth of the
scale. Chromium levels the strokes of two of these fonts to whole pixels even with hinting off, and this does not. After that 60,000 more damaged fonts: no failures.

Of JavaScript: of every twelfth test of test262 (`tc39/test262`, not kept here), 3,346 pass, 140 fail and 602 are left out: `Intl`, what is still being drafted and what is named above. That was before `with` and `eval` were there; the rest is corners such as the order in which mistakes are noticed. The parser gave the same verdict as Node 26 on 4,648 of 4,651 files. 40,000 damaged scripts: no failures. Against Node without its compiler, calls take about as long, loops 1.2 to 1.7 times, objects and literals 1.7 to 1.8 times, callbacks of the library 2.5 times.

Of pages with scripts, on 25 December 2026: 15 small ones with React 18, Preact, Vue 3, Alpine, htmx, jQuery, Stimulus, Mithril, Knockout, Backbone, petite-vue, D3, Lodash with Marked, DOMPurify and highlight.js, and Chart.js,
driven by the same clicks and keys as Chromium: the console and the markup are the same on all but D3, where an attribute stands in another place, and a line of React's about its tools.
Of editors, random keys, 8 a run, with the same markup and selection as in Chromium: of 20 runs each ProseMirror, Tiptap and Lexical 20, Quill 18, a plain editable element 17; of 40 with CodeMirror 39. SortableJS: 12 of 12 random drags.
Of whole sites with their own scripts, on 25 December 2026: 43 saved ones at 1200 by 900 beside Chromium, 33 of them looked at while fixing: the number of elements was the same on 33, and on 41 less than 1% of the first window is off by more than 60 of 255 (Gatsby 1.64%, mdBook 1.33%).
Of 10 not seen before 9 came up at the first try. Later sets of sites not seen before, counted at the first run and by the same rule (elements within 1%, 98% of the boxes within a pixel, at most 1% of the first window off by more than 60 of 255), on 26 and 27 December 2026: 31 of 37, 35 of 47, 21 of 30, 26 of 30, 12 of 24, 7 of 11, 18 of 23, 18 of 22, 12 of 19, 3 of 8 (large companies) and 16 of 24, 11 of 19, 6 of 13 (these two 14 and 12 after what they showed was mended) and 17 of 21, 16 of 24 and 15 of 22 (the last 17 after what they showed was mended, the one before 19 after what they showed was mended; of the first of these vanmoof.com, uefa.com, which wants to know the name of the browser, anthropic.com and babylonjs.com were not). What was left then: `Worker`, and `Intl.DisplayNames`, which are there now, and WebGL, which is reported. The sites are not kept here.
Of these and two more, later that day, with frames, workers and WebAssembly there: the elements are the same on 37 of 45, and on 43 less than 1% is off, as before but for Gatsby and mdBook. Reported as missing: WebGL. Boxes that are off were
looked at on 11 of them: pictures that did not come, and arrows and code in fonts that are not here.

The main score since 27 December 2026: 31,579 tests of web-platform-tests, those that Chrome 159, Firefox 162 and Safari 27.3 all pass, without the parts that are left out on purpose, 906 on vertical text and 649 that need a server; every test counts by the share of what is in it that passes. The tests and the scripts that run them are not kept here. Of these 88.8% pass, and 86.0% of the files as a whole (27 December 2026; 87.1% and 84.2% that morning). The largest gaps: `html/semantics` (442 tests), `html/browsers` (199), `navigation-api` (146), `html/webappapis` (131), `css-text` (123, half of them line breaks of rarer scripts), `trusted-types` (113), `html/dom` (110).

Of web-platform-tests, passed and failed on 25 December 2026: `dom/nodes` 10,983 and 2,325, `dom/ranges` 40,772 and 46, `dom/traversal` 1,598 and 12,
`selection` 33,663 and 75, `dom/events` 719 and 55, `input-events` 2,228 and 1,037, `editing/other` 6,207 and 9,526 (some 7,400 of those about `<span>`s with styles, left out on purpose), `html/editing/dnd` 600 and 35, `pointerevents` 987 and 318, `uievents` 115 and 6, `html/dom` 56,256 and 6,484 (most of what fails is about properties that stand for an attribute, most of those looked at obsolete ones, left out on purpose), `html/semantics/forms` 4,354 and 513, `custom-elements` 3,929 and 842 (26 December 2026; 418 of what fails is one file about which names are allowed),
`shadow-dom` 8,731 and 70, `domparsing` 288 and 2,348 (nearly all new ways to stream and to clean markup), `url` 8,921 and 301, `css/cssom` 3,510 and 387, `css/cssom-view` 1,069 and 752, `html/semantics/popovers` 146 and 28, `html/semantics/interactive-elements` 175 and 65, `the-iframe-element` 122 and 51, `intersection-observer` 299 and 83 (most of those about `trackVisibility`, which is reported), `browsers/windows` 20 and 44, `the-window-object` 96 and 91, `webmessaging` 87 and 45, `workers` 960 and 277 with 46 files that do not end (many need a server; its `.any.js` files run both in a page and in a worker),
`WebCryptoAPI` 5,797 and 28,988 (keys with two halves). Of `html/canvas/element` 1,076 passed and 33 failed on 25 December 2026 (colour objects, half floats, letterforms by `lang`, made-up small capitals); not run: `color-type`, `layers`, `wide-gamut` and the like. The tests are not kept here. 1,000 damaged pages with clicks, keys and scripts: no failures.

Of what stands beside the tree, on 25 December 2026, web-platform-tests passed and failed: `css-highlight-api` 141 and 3, `navigation-api` 354 and 258 (66 files do not end), `html/browsers/history` 196 and 206, `urlpattern` 752 and 0, `compression` 233 and 85, `streams` 2,362 and 143, `css-properties-values-api` 778 and 240,
`IndexedDB` 1,379 and 19, `webstorage` 1,204 and 85, `css/geometry` 829 and 3, `svg/types` 1,204 and 48, `web-locks` 87 and 10, `cache-storage` 129 and 19, `clipboard-apis` 47 and 1, `trusted-types` 1,162 and 1,362 (not enforced), `fetch/api` 814 and 1,065.

Of what comes from outside, on 26 December 2026, web-platform-tests passed and failed, without a server, before and after values stood on their prototypes: `fetch/api` 836 and 950, then 1,399 and 387; `xhr` 307 and 1,365, then 488 and 1,184; `FileAPI` 722 and 497, then 981 and 248; `user-timing` 444 and 147, then 591 and 2. Those of `resource-timing`, `websockets` and `eventsource` were not
run, and no line was tried with a real server.

Of what scripts read back and what lies between two values, on 26 December 2026, web-platform-tests passed and failed: `css-color` 12,197 and 605 (5,506 passed the day before), `css-anchor-position` 8,766 and 4,806 (7,883), `css-grid` 7,646 and 7,814 (7,052), `css-shapes` 6,502 and 1,029 (3,585), `css-values` 6,198 and 3,492 (6,118), `selectors` 5,039 and 774,
`css-fonts` 4,812 and 3,758 (4,562), `css-transforms` 4,758 and 663 (4,453), `motion` 4,136 and 838 (2,196), `css-masking` 3,945 and 2,488 (3,666), `css-borders` 3,670 and 864 (2,143), `css-align` 3,469 and 2,010, `css-images` 3,376 and 136 (1,007), `css-backgrounds` 2,903 and 403, `filter-effects` 2,680 and 168, `css-conditional` 2,403 and 386, `css-text` 2,288 and 2,417 (2,072),
`css-ui` 1,837 and 521, `css-text-decor` 1,088 and 288, `css-cascade` 990 and 258. A property that scripts could not read passed some of these for nothing, as both sides said nothing. `hyphenate-limit-chars` is mixed number by number, as the standard has it, and not by Chromium.

Of motion, on 25 December 2026, web-platform-tests passed and failed: `css-transitions` 2,703 (278 before), `css-animations` 917 (484), `web-animations` 2,901 (295), `css-easing` 151 and 16; `scroll-animations` 1,122 and 116. Of animations by scrolling on 360 random pages 662 of 24,865 values were off. Of 600 random animations stopped half way 8 were off beside Chromium. A frame that changes only `opacity` or `transform` takes 0.03 to 0.2 ms
before it is drawn. Tailwind's front page has an animation without an end, so 5 s of its time are some 313 frames.

Of WebAssembly, on 25 December 2026: of web-platform-tests `wasm/core` 188,718 passed and 4 failed (tests with two right answers, which its harness compares as one), `wasm/jsapi` 923 and 163 (120 of those about `new.target` of another window), `wasm/webapi` 247 and 23 (those need a server). 8,000 random modules with all of it gave the same as in Node 26.
 fleam built as WebAssembly and run on a page in fleam drew three of the bench pages byte for byte as in Node, each in some 2 s, reading its 9.3 MB included. Six small programs by clang take 3 to 15 times as long as in Node, which makes code of them. 120,000 damaged modules: no failures.

Of `Intl`: of `intl402` in test262 1,006 pass, 266 fail and 2,164 are left out, nearly all of those for `Temporal`. Of 16,000 random cases beside Node 26 880 differ, most of them with a report. Of 13,000 others, of names, lengths of time and rounding, 284 do: Node leaves the
standard in those looked at.

Of time zones, on 25 December 2026, beside Node 26 with `TZ` set: in each of 418 zones 1,000 random moments from 1970 to 2040, 300 random local times, and the 21 quarters of an hour around every change of the clocks, 1,001,418 answers in all: 51 differ, all of `America/Havana`, for which the tzdata here is newer than that in Node.
 Of 18,000 names of zones in English one differs, for the same reason, and of 12,000 dates in 22 zones and eight languages (ranges in English only) none. Of 12,000 names in the other six languages of zones in Europe and America 3,391 do, all but 3 of them English here. Chromium 159 has other names than Node here and there: 476 of those 18,000 differ from its.
 Of test262 `Date` gives what it gave before there were zones. All of it makes the program 80 KB larger.

Of canvases: 5,200 random scripts of 3 to 9 steps on 100 by 100, with every mode, clips, shadows, filters, gradients, patterns and text, against Chromium's pixels without hinting: 49 have more than 20 pixels off by over a quarter of the
scale, allowing a shift of one pixel, 12 more than 100. Those looked at were Chromium leaving the standard: it draws nothing for an empty shape where `copy` and the like have to clear, goes on elsewhere after `closePath` on a single point, and puts a dot at a line that goes
nowhere. Kept out: `roundRect` with a size below 0, after which it goes on from another corner. By default it does not kern across a space there, and this does. Six charts of Chart.js, with a stand-in for `Intl`: no pixel off. 300 pages with 3,600 damaged scripts and 1,600 damaged drawings in the tests: no failures.

Of wide lines: 4,000 random strokes in SVGs, up to 50 wide and a third with dashes: 44 have more than 20 pixels off by over a quarter of the scale, 7 more than 100 (201 and 87 with the strokes of the `svg` package). Those looked at were dashes.

Of the C interface, on this desktop: the shared library is 11.2 MB (26 December 2026), the scripts of a live page included, and needs only libc and libm. A page drawn from C came out
byte for byte as from the command line, and so did the ten bench pages from WebAssembly in Node (13.3 MB, 5.0 MB
gzipped on 26 December 2026, no imports; fonts, page and picture took 0.13 s with Node's start). Reloading, resizing and reopening hundreds of times
kept memory level. Tried on Linux x86-64 only; the WebAssembly host is not part of `check.sh`.
A live page with a click, a `fetch` and its answer ran in WebAssembly too, tried by hand on 25 December 2026. To start one takes 10 ms and 24 MB natively, reading the fonts included. In Node loading a page takes some 60 ms, as V8 makes its code meanwhile.
Every kind of box tried reaches the 512 levels of a page in WebAssembly, with its 1 MB of stack. V8 also counts calls: nested tables need about 800 KB of its stack.
Large pages take some 7 KB per element: one of 20,000, half of its rows with a style of their own, takes 148 MB (260 before `Style` had parts, 26 December 2026).

## Measuring

`sh bench/release.sh [OUT]` builds the program by what it does most: a build that counts goes over the pages here first, and over `bench/train.html`, which does with scripts what sites do. On four saved sites with their
scripts it took 5 to 7% fewer instructions than the plain build and was 1.4% smaller (26 December 2026). `check.sh` does not build it, and the tests were not run with it.

The plain program is 13.0 MB on 27 December 2026. On 26 December it was 11.3 MB: 8.6 MB of steps, 2.0 MB of tables and scripts, and 0.6 MB of places for traps, which no option leaves out. With `blood build --opt s` it is 10.0 MB and takes 3 to 5% more instructions on four saved sites
with their scripts, 3 to 35% more on three still pages; with `--opt 2` 10.9 MB and about 1% more on the sites.
`sh bench/still.sh OUT` builds the C library without scripts, from `cabi/abi.blood` only: 6.5 MB, 5.7 MB with `--opt s`, and as WebAssembly 7.4 MB (2.7 MB gzipped). Three bench pages came out of it with the same pixels.

`bench/pages` holds ten self-contained Tailwind 4.3.5 pages and `bench/chromium` how headless Chromium
drew them with the fonts in `bench/fonts`. `bench/tailwind/gen.py` makes the pages.
`bench/more` holds pages of our own, which only `boxes.py` compares.

    python3 bench/compare.py --time -- ./fleam render {html} {png} {w} {h} bench/fonts
    python3 bench/styles.py
    python3 bench/boxes.py [--page FILE.html 1200 900]

The first needs numpy and Pillow (`uv run --no-project --with numpy --with pillow python ...`). The other two
compare every computed style and every box with the Chromium on this machine. Try `boxes.py --page` on a
page of your own as well: the ten pages no longer find much.

fleam on 24 December 2026, share of pixels off: 01 0.16%, 02 0.13%, 03 0.11%, 04 0.12%, 05 0.08%, 06 0.39%,
07 0.07%, 08 0.09%, 09 0.07%, 10 0.06%. On a desktop with a Ryzen 7 9800X3D: 19 to 33 ms for a whole run including the
PNG, 15 to 25 MB. The binary was 5.2 MB then. What is left on 06 is a Japanese word no bench font has, and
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

- `/// app:` and `/// dom:` comments are read in `live*.blood` only. In another file the function is silently missing, and `n.name` says that it is not supported.
- Names at the top of `dom/*.js` are one scope with everything inside too, so take long ones. `blood test` does not run `bench/dom.sh`: without it the tests see the old scripts.
- The clock of a page moves with `fuel`, so an engine that takes fewer steps can shift a frame and change a few pixels. To compare two builds, take that line out of `time_now` in `live.blood` in both.
- A `Vec` grows to powers of two, and its spare room is not resident: what counts for memory is how many records there are and how large, and real copies.
- In tests without fonts letters stand lower than their box, so what is at a point can be the text of the line above.
- When something is due and whether its time has come have to be the same sum: `t >= last + 16`, never `t - last >= 16`. By rounding a page once stood still for ever.
- Another compiler gets an empty `BLOOD_DB` for every try: with a used one it said "ok: built" and had built older code (26 December 2026).
- A gain of half the work is more likely a script that stopped: compare the console and the pictures of a site before believing it (26 December 2026: Nuxt took 13 in place of 30 thousand million instructions, by a name that was missing).
- A profile of the heap blames whoever first asked for one of the 64 KB slabs of the runtime for all in it: set `BLOOD_RT_NOCACHE=1` first.
- To look into a `const` list of texts by its number copies the whole list: 40 of them for every word took 700 million instructions on the front page of GitHub. Use a `match`.
- `fleam live` lets 40 ms go by after every step, so a step is several frames. Don't time one frame with it.
- A view of a local inside a loop often fails with `view_escapes`. Take an owned copy first:
  `let part: str = s[a..b].clone()`, then pass `part`.
- What a pattern binds is a copy: `if me.x is .Some(v) { v.change() }` changes nothing, which the compiler refuses since 0.0.23. Take it out with `std.mem.replace` and put it back.
- Closures only work as direct call arguments. `priv fn Type.method` is private to its file.
- `f.look(id)` borrows all of `f`. Before a call that takes `mut f`, copy with `.to_owned()`.
- Two outlines on top of each other leave slivers with the even-odd rule: draw a ring with `ring_of`.
- Canvases in `Painter.spare` must be empty. Give one back with the area it was used in.
- Slicing a `str` off a character boundary traps. An unclosed bracket can end the text on one: use
  `inner_end`, never `past_close(..) - 1`.
- `svg` draws the edges too heavy where a stroke lies over itself.
- `svg` gradients are linear, mix in sRGB and have 256 colours, so give oklab ones many stops worked out beforehand. Chromium mixes in Oklab as
  soon as one stop has a newer notation (`is_vivid`), in an SVG as well. `path_bbox` goes around the points that steer a curve: `box_over` does not.
- Don't hand whole SVGs to `svg`: it knows no CSS, clips, masks, radial gradients or dashes, and says nothing about that.
- `blood test` can end with `unreadable ELF input` and `refused=1` when two builds write the same object at once. That was seen when they shared a store, before 26 December 2026.
- Fuzzing runs in a VM with a memory limit, so a fuzz test that builds a whole `Cascade` stops after some
  30 cases. Take a plain `seed` for those and sweep them natively, as `style_tests.blood` does.
- `flex: 1` has a basis of `0%`, which counts as `content` where the height is open. `Style.basis` holds
  it as zero pixels, so the difference still has to be made in layout.
- `lay` remembers by width, height and `Room`. What else an answer comes to depend on has to go in `key_of`, or a box is taken
  for one that was laid out before. For a height that is only needed to go on with, call `measure`: laying out twice per level
  doubles the work at every level.
- Chromium keeps places and sizes in 64ths of a pixel and drops the rest. `px_of` does the same through `cut64`; use `exact_px` where nothing is laid out.
- `currentcolor` is passed down as a word, not as a colour: it is `Ink.Auto` until painting.
- Functions that call themselves for every level of a page keep their locals small: what needs a `Style` or a canvas
  goes in an `@inline(never)` helper that is done before going deeper. A level cost 10 KB of stack before that.
- WebAssembly needs `wasm-ld` 23 (`BLOOD_WASM_LD`) and `BLOOD_CPU=-mno-simd128`: LLVM 23.1.5 crashes on `unpremultiply` in `image`
  with SIMD, and `--dev` makes a module that does not validate.
- Don't use `ui`: on Linux it brings HarfBuzz, FreeType, Fontconfig and wgpu.
- The checks paint a page in strips of 512, twice each. What is drawn per line or per inline box has to pass over what is off the canvas (`near_canvas`)
  before it copies a `Style` or unpacks a glyph: 75,000 underlined words took over a minute before that, and 8 seconds after.
- A loop with a recursive call in it goes in a function of its own: the compiler copies loop bodies, and the stack per level doubles.
- A cell of kind `.Wall` can be the box itself: ask `marks_float`, not `floats`.
- `Box` has no fields to reach: use a `Vec` of one.
- In WebAssembly some 100 callbacks of the library in each other (`map` in `map`) run out of stack, so `Engine.deepest` is 60 there and 300 elsewhere (`deepest_here`). Whether a page 512 deep that is laid out by the innermost of 60 fits was not tried.
- What is in a frame comes a moment after `load`: call `run` before looking at it.
- New lists that point at frames must be named in `let_go`, or their frames can be taken back too early.
- Chromium hints text on this machine whatever `--font-render-hinting` says; turn it off with a fontconfig file. Take `loading="lazy"` and `decoding="async"` out before a screenshot.
- Blood holds one lock per store for as long as a test runs, so tests started side by side wait for each other. `./check.sh` builds in one store, gives each of four lanes (`LANES`) a copy of it, and lets them take jobs from one list; `./check.sh wide` adds the longer sweeps for changes in the cascade, the layout or `dom/`. All 52 jobs of that take six minutes and 9 GB at the peak (26 December 2026; one after another it was 24 minutes). Never run two checks at a time: on 25 December 2026 several of them together with other work took all 31 GB of memory and the 22 GB of swap, and the system stopped everything.
- A new sweep gets a line in `check.sh`: `seeds NAME FROM COUNT PIECES`. Pieces try the same seeds as one run would; the long ones stand first. Try it with `LANES=1` when memory is short.
- A job of `check.sh` can fail on a busy machine by a timeout of 30 s: run the command it names by itself. After the first failure the lanes take up nothing new, and what was said stands in `bench/out/jobs`.
- What `slots.blood` knows of frames (`Flow.broad`, `spots`, `across`, `loose`, `inside`) is let go in `forget_columns`: a new map that points at frames has to go in there.
- The last line of a block can hold nothing but what is out of the flow (`hollow_rest`): it has no height and doesn't count for `widows`.
- Reports must be true: say what was measured, where, and what was not tried.
