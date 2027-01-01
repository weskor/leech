# Results against Chromium and the test suites

What was compared, when, and what was off. Numbers are of the day they name, and later work can have changed them.

Computed styles agree with Chromium on all ten pages: about 45,000 values, none different. Not
counted: sizes that need layout, 35 elements on `08-container` that wait on a container's width, and 31
values on native form controls (listed in `bench/tools/styles.blood`).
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
Nine more sets on the evening of 27 December 2026, at the first try: 7 of 11, 13 of 15, 7 of 13, 20 of 21, 16 of 22, 12 of 16, 9 of 13, 15 of 18 and 8 of 15; pages that turned out to be a question about cookies, a check for robots, an empty file or something for WebGL only are not counted. The one miss of the fourth stopped the program, by `transition-property: opacity,,bottom`; 90 odd values for every property, at-rule and attribute were tried after that, and brought one more (`aspect-ratio: auto auto auto`); so did calling every method of 114 objects with odd arguments (`has_unit`). Of the fifth two are films at the top of a page, one a question about cookies that Chromium is not asked, as the site takes it for a robot, and one `<font size>`; the other two were mended. Of the sixth one is a film, one a picture chosen by chance, and the other two were mended. Of the seventh three were mended, and one is a row of pictures that moves by the clock. Of the ten in the last two sets three were mended; three are films, three were caught at another moment and one has no doctype.
Three more later that evening: 18 of 26, 22 of 26 and 15 of 21, without two walls for cookies in each of the first and the last. Since the second of these the comparison leaves out where a film stands, as those are not played, and looks at a page at more than one moment: 11 a second apart without motion, then 25 a quarter of a second apart with it, and all rules have to hold at one of them. Two of the sites that were looked at again became right by that, and one by the films; most of what had been put down to the moment was wrong all the same. Two sets after that: 26 of 33 at the first try, without a wall for cookies, one for robots and a page without a doctype. Three of the seven were mended after it; one of those stopped the program, as every module that calls `eval` did. The one after it 15 of 22; three more were mended after it. Of these last 58 sites Blood Browser, another engine in Blood (0.1.1 at `5be02c6`), has 34 right by the same rules and with the same letters, and Fleam 49 after that. It opens most pages in a third to a half of the processor time: gradle 0.12 and 0.37 s, cdc.gov 0.18 and 0.58 s, steinberg.net 1.49 and 0.82 s; its peak of memory is higher, 99 and 71 MB on gradle (28 December 2026). Of 36 pages that Blood Browser keeps for practice, many of them plain ones, 27 were right at the first try and 30 after what they showed was mended; four of the rest are written for quirks mode or with `valign`, and tc39.es has 200,000 elements, where a script is stopped that asks for a computed style eleven times while it adds some: each time all is laid out. One more on 28 December 2026: 23 of 28 at the first try, 24 after the limit on memory was raised. Of the other four one shows a question about cookies that Chromium is not asked, one slides by the clock, one asks for its events after `load` as its files are there at once, and svd.se writes times in Swedish (which `Intl` knows since; two of its frames are measured there before their fonts have come). One more that day: 22 of 29 at the first try, 26 after what they showed was mended. Of the other three one is a film, one has dots by chance, and of akzonobel.com it is not known why Chromium still hides a text there. Two more: 23 of 27 at the first try, 26 after (the last one has a frame for logging in that answers here and not in Chromium), and 23 of 27, 26 after. On the one that is left Chromium itself loads two lazy pictures in some runs and not in others. And one of 12 pages: 11 at the first try, 12 after.
On 30 December 2026 museums, universities, cities and programs less known, not seen before: 22 of 28 at the first try. One of the misses came from Chromium telling sites that a program drives it, which the comparison no longer has it do; four were mended, and Reykjavik's page asks for `SpeechRecognition`, which is not there.
Two more rounds that day, 58 such sites (museums, aquariums, universities, cities and programs): 51 at the first try, 88%. Of the seven misses four were mended. Three are left alone: Galway's page measures a picture at a moment that hangs on which file comes first, and Monterey Bay has a `subgrid` in what is no grid, for which Chromium has other tracks than for `none`, though the specification calls them the same. A slide show (RetroArch) stood a slide further.
A third that day, 30 sites of cities, universities, museums and programs: 24 of the 29 that could be compared at the first try. Valencia's stopped the program, by a function behind a label; that and two others are mended. Durham's shows a film that plays, and Ventoy's has no doctype.
A fourth that day, 47 such sites: 39 at the first try (83%), and four of the other eight since. What is left goes by things that are no layout: Macba's page shows a film that plays, Carleton's takes an item by chance, Torino's picks a picture by what Chromium has loaded already (`1x` and `2x` with the same address), and Limerick's seems to go by when a lazy picture comes.
A fifth that day, 45 such sites: 41 at the first try (91%), and three of the other four since. Katowice's is left: with its doctype of XHTML Transitional Chromium lays lines out in a mode of the past, which is left out here on purpose.
A sixth that day, 28 such sites: 20 at the first try (71%), and five of the other eight since. What is left: Hull's shows the time and a film that plays, Erfurt's has a button more in a browser that says it plays mp3, and Bochum's has balanced columns that come out 4 pixels too high. Over all new sites of that day 197 of 235 were right at the first try, 84%.
- A seventh that day, 40 such sites (six more refused): 31 at the first try (78%), and two of the other nine since (Salford, Caen). What is left: Slackware stayed empty in Chromium, Metz was caught in a fade, Loughborough evens out the heights of its cards again once its fonts are there, Houston Zoo has a form in a frame that did not come in Chromium, Fredrikstad asks for an address with the time in it, Plzeň has a `<select>` two pixels lower in Chromium, which keeps the line of the font from before its own came, and Aberystwyth loads lazy pictures here that were near only before its scripts ran. With all rounds of that day: 228 of 275 (83%).
- An eighth, 25 sites (Oviedo refused): 21 at the first try (84%), and two of the other four since (Tierpark Berlin, Huddersfield). What is left: Kumu, whose lazy pictures in a carousel Chromium had loaded, and the University of Aveiro: its bar on top is there now, but its own service refused both browsers, and which of its scripts had run by then was a matter of time.
- A ninth and a tenth on 30 December 2026, 14 and 30 sites (five more refused): 39 of 44 at the first try (89%), and four of the other five since (Opéra de Lyon, Norrköping, Acadia, Besançon). What is left: Varna, which gave both browsers a check for robots in place of its page.
- An eleventh and a twelfth on 30 December 2026, 31 and 30 sites (fourteen more refused): 25 and 26 at the first try (84%), and eight of the other ten since (Koblenz, Chester, Angers Nantes Opéra, Nitra, Timișoara, Goslar, Kortrijk, Villach). What is left: Carleton, whose box is as large as a film that is not decoded, and Blekinge (BTH), whose player has a button for picture-in-picture, which Fleam does not have.
- A thirteenth on 30 December 2026, 29 sites (five more refused): 25 at the first try (86%), and Kalisz since. What is left: Jihlava, whose doctype of old gives Chromium lines without the height of the text around them (limited quirks); Karlstad, where a lazy picture is or is not near enough at the moment it is looked at; and Eger, which goes on to another address while Chromium was measured on the empty page before it.
- A fourteenth on 30 December 2026, 34 sites (five more refused): 30 at the first try (88%), and three of the other four since (Wetzlar, Östersund, Southern Queensland with its film left out). What is left: Landshut, which shows its reader for sound only where `mp3` can be played.
- A fifteenth to nineteenth on the same day, 41, 10, 21, 41 and 46 sites (cities, then museums, theatres, institutes and transport companies): 37, 9, 16, 34 and 38 at the first try, 134 of 159 (84%). What is left of them goes by time or chance (a film, a picture that comes later, a banner, a slider that measures itself early), or by an answer the store does not have (sl.se).
- A twentieth to twenty-third on the same day, 32, 28, 32 and 27 sites (shops and banks, makers of things, clubs and hotels, newspapers): 26, 22, 26 and 20 at the first try, 94 of 119 (79%). Shops and newspapers are heavier than what came before; what is left of them goes by films, advertisements and dialogs that come at a time of their own.
- A twenty-fourth on the same day, 4 sites that were left of 67: 1 at the first try. A twenty-fifth, 4 left of 71: 3 at the first try. A twenty-sixth, 28 of small countries, Canada and Australia: 24; of the others one is a wall with a captcha, one a page of an error, one goes by when lazy pictures come, and at `delfi.lt` three links to comments are missing, not explained.
- A thirtieth on 31 December 2026, 22 sites of games, sport and films: 18. Of the others `mojang` (lazy films, copies of lazy pictures, `min-width: fit-content`) and `realmadrid` (a slider without its look) were mended; an advertisement at `mlb` and an animation that starts late at `inter` go by time. A thirty-first, 11 museums, airports and institutes: 10. A thirty-second, 23 universities, makers of things and hotels: 18. A thirty-third, 27 newspapers, charities, hospitals and states: 21; of the misses of the last two rounds seven were faults and are mended (duke, deloitte, caterpillar, alz, sfchronicle, miamiherald, and dallasnews, which went round for ever); what is left at inquirer is its film, and at the others chance. A thirty-fourth, 11 shops and sports: 11. A thirty-fifth, 5 universities and services: 2 (the others show a film). A thirty-sixth, 29 makers of tools, furniture, vehicles and watches: 23; bombardier was a fault and is mended, montblanc is in quirks mode, triumph wants its film, whirlpool an answer that cannot be kept, ducati and vespa go by time. A thirty-seventh, 6 institutions and magazines: 3, and a thirty-eighth, 17 of music, gardens and travel: 14. bundestag and lithub, europarl and japantravel were faults and are mended; kexp wants a film, and nts is open. A thirty-ninth, 11 cities: 10; bern was a fault (`arguments.callee` in strict code) and is mended. A fortieth, 21 shops and brands: 18; heinz (a script that ran too long and a canvas), gillette (which lazy pictures are near while the page fills) and dove (an `alt` of only a space, mended, and a slide show at another slide) were wrong.
- A thirty-first on the same day, 23 sites (three more refused) of towns and of makers of things: 18 (78%), two of those with their film left out. `rittal` was mended (pictures of Vue that never said `load`). `koga` has a doctype of old, as 13 of the 2,737 saved sites do, and gets no height of text beside pictures in Chromium; `sartorius` has a player for films; `iittala` measures a hidden tip in the middle of an animation; `bodum` differs by three empty elements of a widget.
- On 31 December 2026: 24 of 30 of Scandinavia, middle and southern Europe and Latin America, 15 of 17 of Belgium and the Netherlands, 14 of 17 of makers, publishers and food. Of these 15 misses 6 had a fault, all mended (`clarin.com` still lacks its advertisements); 9 go by time or by chance: advertisements, tests with two versions, dialogs, and what one script does before another is there. Of the 29 misses since the twentieth, 12 were faults, all mended; the others go by time.
- 30 December 2026: the checks core-js does on a browser (`tests/compat/tests.js` of its repository), in both. Of those named `es.` and `web.`, 28 went another way here than in Chromium; now 5 do: three only word the lack of `setImmediate` differently and one that of `AsyncIterator`, which Chromium lacks as well, and one is about `Symbol.iterator` of some lists in the DOM.
Of these and two more, later that day, with frames, workers and WebAssembly there: the elements are the same on 37 of 45, and on 43 less than 1% is off, as before but for Gatsby and mdBook. Reported as missing: WebGL. Boxes that are off were
looked at on 11 of them: pictures that did not come, and arrows and code in fonts that are not here.

The main score since 27 December 2026: 31,535 tests of web-platform-tests, those that Chrome 159, Firefox 162 and Safari 27.3 all pass, without the parts that are left out on purpose, 906 on vertical text and 693 that need a server; every test counts by the share of what is in it that passes. The tests and the scripts that run them are not kept here. Of these 95.1% pass (30 December 2026; 94.8% on the 28th, when 93.2% of the files passed as a whole, and 87.1% and 84.2% on the morning of the 27th). Part of that comes from how they are run, and how large that part is was not measured: tests of windows and history stand at addresses of their own, scripts in SVG files are named by `href`, 27 files about interfaces have the parser they need, tests of pictures hear what `.headers` files say of a sheet, and 44 tests that ask a server were moved out.
 Of 1,466 tests run against a server on this machine, 1,149 of which are not in the main score, 69.3% pass (64.5% before referrers, `no-cors` and redirects were there): `/fetch` 68.6%, `/xhr` 87.0%, speculative parsing 86.5%, render-blocking 27.3%. The largest gaps of the main score, in whole tests: `html/semantics` 142 (some 66 of those need films and sound), `html/rendering` 53, `svg` 52, `trusted-types` 48, `CSS2` 46, `fetch` 46, `css-text` 43, `css-view-transitions` 40, `html/browsers` 36, `css-anchor-position` 32, `css-fonts` 31.

Of web-platform-tests, passed and failed on 25 December 2026: `dom/nodes` 10,983 and 2,325, `dom/ranges` 40,772 and 46, `dom/traversal` 1,598 and 12,
`selection` 33,663 and 75, `dom/events` 719 and 55, `input-events` 2,228 and 1,037, `editing/other` 6,207 and 9,526 (some 7,400 of those about `<span>`s with styles, left out on purpose), `html/editing/dnd` 600 and 35, `pointerevents` 987 and 318, `uievents` 115 and 6, `html/dom` 56,256 and 6,484 (most of what fails is about properties that stand for an attribute, most of those looked at obsolete ones, left out on purpose), `html/semantics/forms` 4,354 and 513, `custom-elements` 3,929 and 842 (26 December 2026; 418 of what fails is one file about which names are allowed),
`shadow-dom` 8,731 and 70, `domparsing` 288 and 2,348 (nearly all new ways to stream and to clean markup), `url` 8,921 and 301, `css/cssom` 3,510 and 387, `css/cssom-view` 1,069 and 752, `html/semantics/popovers` 146 and 28, `html/semantics/interactive-elements` 175 and 65, `the-iframe-element` 122 and 51, `intersection-observer` 299 and 83 (most of those about `trackVisibility`, which is reported), `browsers/windows` 20 and 44, `the-window-object` 96 and 91, `webmessaging` 87 and 45, `workers` 960 and 277 with 46 files that do not end (many need a server; its `.any.js` files run both in a page and in a worker),
`WebCryptoAPI` 5,797 and 28,988 (keys with two halves, which are there since). Of `html/canvas/element` 1,076 passed and 33 failed on 25 December 2026 (colour objects, half floats, letterforms by `lang`, made-up small capitals); not run: `color-type`, `layers`, `wide-gamut` and the like. The tests are not kept here. 1,000 damaged pages with clicks, keys and scripts: no failures.

Of what stands beside the tree, on 25 December 2026, web-platform-tests passed and failed: `css-highlight-api` 141 and 3, `navigation-api` 354 and 258 (66 files do not end), `html/browsers/history` 196 and 206, `urlpattern` 752 and 0, `compression` 233 and 85, `streams` 2,362 and 143, `css-properties-values-api` 778 and 240,
`IndexedDB` 1,379 and 19, `webstorage` 1,204 and 85, `css/geometry` 829 and 3, `svg/types` 1,204 and 48, `web-locks` 87 and 10, `cache-storage` 129 and 19, `clipboard-apis` 47 and 1, `trusted-types` 1,162 and 1,362 (not enforced then), `fetch/api` 814 and 1,065.

Of what comes from outside, on 26 December 2026, web-platform-tests passed and failed, without a server, before and after values stood on their prototypes: `fetch/api` 836 and 950, then 1,399 and 387; `xhr` 307 and 1,365, then 488 and 1,184; `FileAPI` 722 and 497, then 981 and 248; `user-timing` 444 and 147, then 591 and 2. Those of `resource-timing`, `websockets` and `eventsource` were not
run, and no line was tried with a real server.

Of what scripts read back and what lies between two values, on 26 December 2026, web-platform-tests passed and failed: `css-color` 12,197 and 605 (5,506 passed the day before), `css-anchor-position` 8,766 and 4,806 (7,883), `css-grid` 7,646 and 7,814 (7,052), `css-shapes` 6,502 and 1,029 (3,585), `css-values` 6,198 and 3,492 (6,118), `selectors` 5,039 and 774,
`css-fonts` 4,812 and 3,758 (4,562), `css-transforms` 4,758 and 663 (4,453), `motion` 4,136 and 838 (2,196), `css-masking` 3,945 and 2,488 (3,666), `css-borders` 3,670 and 864 (2,143), `css-align` 3,469 and 2,010, `css-images` 3,376 and 136 (1,007), `css-backgrounds` 2,903 and 403, `filter-effects` 2,680 and 168, `css-conditional` 2,403 and 386, `css-text` 2,288 and 2,417 (2,072),
`css-ui` 1,837 and 521, `css-text-decor` 1,088 and 288, `css-cascade` 990 and 258. A property that scripts could not read passed some of these for nothing, as both sides said nothing. `hyphenate-limit-chars` is mixed number by number, as the standard has it, and not by Chromium.

Of motion, on 25 December 2026, web-platform-tests passed and failed: `css-transitions` 2,703 (278 before), `css-animations` 917 (484), `web-animations` 2,901 (295), `css-easing` 151 and 16; `scroll-animations` 1,122 and 116. Of animations by scrolling on 360 random pages 662 of 24,865 values were off. Of 600 random animations stopped half way 8 were off beside Chromium. A frame that changes only `opacity` or `transform` takes 0.03 to 0.2 ms
before it is drawn. Tailwind's front page has an animation without an end, so 5 s of its time are some 313 frames.

Of WebAssembly, on 25 December 2026: of web-platform-tests `wasm/core` 188,718 passed and 4 failed (tests with two right answers, which its harness compares as one), `wasm/jsapi` 923 and 163 (120 of those about `new.target` of another window), `wasm/webapi` 247 and 23 (those need a server). 8,000 random modules with all of it gave the same as in Node 26.
 fleam built as WebAssembly and run on a page in fleam drew three of the bench pages byte for byte as in Node, each in some 2 s, reading its 9.3 MB included. Six small programs by clang take 3 to 15 times as long as in Node, which makes code of them. 120,000 damaged modules: no failures.

Of `Intl` in 30 regions and 8 languages, 30 texts each, on 31 December 2026 beside Chromium: all but 3 the same, the time in `es-AR`, which Chromium writes without "a. m." or "p. m.", and short days of the week with a month in `pt-PT`.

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

Of 179 saved sites that are right on the desktop, laid out again at 390×844 (31 December 2026): 158 were right at once. After the causes were mended 9 more of the 21 others are, tried by hand one group at a time; the 158 were not all run again. Left are, among others, dialogs that come at another moment, a font with a damaged kerning table, and pages of which too few boxes stood still to compare.
9,000 pages from a seed (80000 on): 143 differ (build 401).
The same 179 sites at 1920×1080 (31 December 2026, build 402): 162 right at once. What was looked at of the other 17 is mostly pictures that load late, and files that were not saved for that width.
1,500 pages each of random tables, form controls and inline text (seed 50000, 31 December 2026), pages with a box off before and after that day's work: tables 102 and 85, forms 86 and 82, inline text 115 and 112. Much of what is left is the inside of `<input type=file>` and empty `<sup>` and `<sub>`.

178 of the same saved sites with a menu opened, closed, and the page scrolled by 1200 (31 December 2026): 136 right at once. After the causes were mended 16 of the 42 others are, two of those (`halifax`, `uio`) as the comparison now scrolls without gliding on both sides, and `chapel` is left out, as its button opens another page in Chromium; the 136 were not run again. Left are mostly pictures that load late, dialogs at another moment, and `kawasaki`, where holding on to what is in view moves the page and in Chromium does not.

Small pages by seed on which scripts do one to five random things (focus, clicks, moving, showing, observers), with all events that are heard, beside Chromium in real time (31 December 2026): 27 of 360 differed, and 6 of 540 others after the causes were mended. What is left is mostly which of two comes first, a size that is told or a file that came.

The mouse and the keys on small pages by seed, sent to both as someone would (clicks, double clicks, dragging, typing, Tab, arrows, with shift; events, focus, fields and what is picked compared; 31 December 2026): 189 of 240 pages differed, and 34 of 240 others after the causes were mended. Left are mostly presses on empty places next to lists and pictures, buttons that are off, and how often a scroll that glides says `scroll`.

31 December 2026, after opening a menu and scrolling to 1,200 pixels on 180 saved sites, 1200 by 900, with Chromium's side recorded anew: 158 of 177 right (2 have films, and `tromso` does not finish in Chromium).
Of the 19 left, some go by chance or by when files come (carleton, citizenm, swatch), and katowice is a page in quirks mode. The others were not all looked into.
The two lists of known sites are as before: 61 of 69 and 66 of 68. The test bench, 31,535 files: 95.25% with a program shortly before the last mends (95.26% before the round); after them only the areas that had become worse were run again, and none is.
Of 50 small cases of scroll anchoring 47 end at the same place as in Chromium.

31 December 2026, every element with every property (`elx.py`, see measuring.md): 790 of 14,652 cells differ (5.4%), where it was 810 of 12,876 (6.3%) before. The number of cells grew as those of an element that is wrong without any property are left out: from ten kinds of elements to two, dates and ruby. Largest causes left: `text-emphasis`, vertical text, masks and outlines on parts of drawings, and `contain: size` on controls. `html/rendering` of the test suite went from 86.17 to 86.74%.

Later that day, with `text-emphasis` in: 688 of 14,652 (4.7%). After dates, ticks, the room of search fields, outlines and gradient masks in drawings, the wave, and pictures that end at whole pixels: 519 of 14,874 (3.5%); of the elements without any property only `ruby` still differs. Vertical text (91 cells) is the largest cause left. Areas against the version of that morning: css-fonts 93.05 to 93.30%, css-backgrounds 97.13 to 97.35%, html/rendering 86.17 to 86.74%, css-pseudo 90.81 to 90.23% (`marker-content-024`, marks above letters in columns); css-text-decor, css-masking, css-ui and svg the same.

And after `::first-letter` with the properties Chromium lets it have, the room of number fields, long words in `<textarea>`, open lists, bars with padding and columns of tables: 457 of 14,874 (3.1%).

31 December 2026, random small trees (`elr.py`, seeds 3 to 6, 2,000 each): 287 of 8,000 differ (3.6%). Seeds 4 and 5 had 86 and 79 of 2,000 before the order of outlines, the dark controls, what is disabled, and the heights of fieldsets were mended; they have 75 and 60 now. The grid of every element with every property: 440 of 14,874 (3.0%).
The areas of the test bench that this touches, against the program of a day before: `css-backgrounds` 97.13 to 97.57%, `css-flexbox` 98.44 to 98.53%, `css-ui` 98.73 to 98.84%, `css-color-adjust` 73.34 to 78.34%, `html/rendering` 86.17 to 86.74%; `css-grid`, `css-text`, `css-lists` and `css-position` the same, `css-pseudo` 90.81 to 90.23% by one test (`marker-content-024`). The known sites are as before: 61 of 69 and 66 of 68.

The same grid later that day, with `text-emphasis`, `contain: size` on controls and cells for what is taken out of a row: 4.7% differ. `css-contain` 96.81 to 97.03%, `css-fonts` 93.05 to 93.30%.

31 December 2026, random small trees of new seeds (20 to 23, 2,500 each): 399 of 10,000 differed (4.0%), 368 (3.7%) after columns with floats, markers, buttons and legends, outlines around what sticks out, and what is placed in fieldsets. The grid of every element with every property stays at 440 of 14,874 (3.0%).
The areas of the test bench against the same older program: `css-break` 92.94 to 93.50%, `css-backgrounds`, `css-flexbox` and `html/rendering` as in the round before; `css-multicol`, `css-text`, `css-text-decor`, `css-lists` and `css-position` the same; `css-ui` 98.84 back to 98.73% by one test (`outline-028`), whose reference draws the same outline in another way; in 12 small cases like it ours came nearer to Chromium. Known sites: 61 of 69 and 66 of 68, as before.

Later that day, random small trees of seeds 50 to 53, 2,500 each: 360 of 10,000 differed, 345 after the order of positioned elements in lines, clamps, ticks, lines between columns, `overflow` on tables and pictures that stretch were mended; the grid of every element with every property 437 of 14,874 (2.9%). `css-position`, `css-overflow`, `css-tables`, `css-multicol`, `css-gaps`, `css-inline`, `compositing` and `CSS2/zindex` and `/positioning` are as before, the known sites too (61 of 69, 66 of 68).
3,000 links with `position: relative` in one paragraph take 99 instead of 92 ms to draw, as each is now drawn by itself.

Random small trees whose boxes lie over each other (`elo.py`, 31 December 2026, seeds 60 to 63, 2,500 each): 384 of 10,000 differed with the program of that afternoon, 353 after positioned elements in lines were put in order, 308 after blocks in them, outlines of contexts, hidden underlines and margins below zero. The trees of `elr.py` with the same seeds: 328, 316, 311. Every element with every property: 435 of 14,874 (2.9%).
`CSS2` 99.33 to 99.45% (7 better, none worse); 11 other areas of layout and text as after the last round; known sites 61 of 69 and 66 of 68.

A day later (1 January 2027) the same seeds gave 275 of 10,000 for `elo.py` and 299 for `elr.py`; seeds 80 to 83, not looked at before the round began, went from 292 to 257 and from 289 to 284. Known sites as before.
The whole of web-platform-tests as we run it: 95.25 to 95.32% since the program of 31 December in the afternoon (29 better, 3 worse, of which one is mended since; `position-change-heuristic-display-none-to-abspos-change` and `marker-content-024` stay).

Order of painting, 1 January 2027, later: with layers of positioned inline elements, `backface-visibility`, outlines and underlines as in Chromium `elo.py` gave 245 (seeds 60 to 63), 226 (80 to 83) and 244 (100 to 103, 280 before) of 10,000 each; `elr.py` 292, 278 and 275.
With the order inside see-through elements and indents in `<details>` after that: `elo.py` 244 (seeds 60 to 63), 238 (100 to 103) and 214 (120 to 123, looked at for the first time); `elr.py` 290, 273 and 296. Every element with every property: 434 of 14,874.
2,000 positioned links with a block in them take 78 ms to draw, 73 before they were one layer.
1 January 2027, 21 new sites saved on 31 December, looked at for the first time after the rounds with generated pages: 16 of the 20 that could be graded right at the first try (80%), three of those with films left out; De Correspondent leaves its own page, so Chromium gave nothing to compare. One of the other four since (Dublin Zoo: a crash, and a rule of Gravity Forms that was dropped). What is left: Keukenhof and Glenstone wait for a film, and Omoda has no doctype.
Known sites with that: 61 of 69 and 66 of 68, as before.
1 January 2027, 30,000 random pages changed by a script, against the same page laid out from nothing: no difference (seeds 4 to 6). Of the first 20,000 of those, the program of the day before had 741 wrong and crashed on 6, nearly all by the place for boxes out of the flow in an inline element of more than one line.
4,000 random selectors a seed: 128 to 146 differ in what is valid, mostly odd things behind pseudo-elements, `:lang("en")` with quotes, which Chromium refuses, and names with a namespace that was not declared in `:is()`; one or two in what they match.
`elr.py` 295 and `elo.py` 214 of 10,000 (seeds 120 to 123).
1 January 2027, what scripts read back of 276 declarations on eight kinds of elements: 299 of 2,216 reads had a difference in one of 480 properties, 171 after that day's work. What is left: shorthands in `cssText` that take in what comes after them, `border-image`, `font-size-adjust`, `zoom` with lines around a box, and buttons in vertical text. `text-emphasis`, `text-combine-upright` and the `-webkit-` names for mask positions and ruby are left out of the count.
1 January 2027, 21 more sites nobody had looked at (23 names; one refused, one could not be saved): 20 right at the first try (95%), one of them with a film left out. The other one, Bergenfest, has a film without a poster, whose height stands in the file of the film.
The same day, 28 more (three refused): 24 right at the first try (86%), two of them with films left out; 44 of 49 (90%) with the round before. The other four: Macba has a film; Maxxi comes out the same to the pixel and the box, but moves too much in Chromium itself for the rule that compares two of its takes; for the Folio Society Chromium asks for stock in another bundle than when the site was saved and leaves a row empty; Lamborghini shows another picture of its carousel, which was not looked into further.
1 January 2027, films that load but are not played: of 263 saved sites with a film in their files 215 are right, 211 before. Arla, Danone, Keukenhof, Politiken and Typeform came right; Giro d'Italia shows a sponsor by chance, which is another one now. In 57 of them the film's own area is left out. The tests of `media-elements` went from 72.5% to 77.2%, with one that now waits for a film to play (`track-active-cues`).
1 January 2027, 26 more new sites: 25 right at the first try (96%); the other, the Design Museum of Helsinki, comes out as here once Chromium lays the same page out anew. With the two rounds before it 69 of 75 (92%).
The exam, 1 January 2027, Fleam of commit 729381a: **44 of 50 sites right (88%)**, nothing mended between the first run and the count. Three of those have a film left out (Quanta, Framer, Squarespace); without that rule it is 41 (82%). None needed the rule for another moment. Wrong: weather.gov (an XHTML 1.0 Transitional page, where Chromium gives lines with only a picture less height), Zed, Tailscale (Chromium's own two runs differ, 1,791 and 1,668 elements), BMW (the first picture of a slider), Julia (1.09% of the pixels, 1% is the limit; all boxes right) and Steam (the width of a film, and a part that stays open).
Passed over: Reuters, Lego, IMDb, The Economist and Booking refused; Khan Academy and Bandcamp gave a check for robots, which was only seen after the count, where they had passed for right: Patreon and Expo took their places. Twilio had been seen through two practice sites. Sentry, PostHog and Scala were saved again before the count, as the script that saves took their own files for trackers.
Looked at after the exam: Julia was the width of a background that went by rounded pixels (1.09% of the pixels, now 0.06%). Steam had a film with `preload=none` that a script opened and that kept 300 pixels (mended), and a part that is filled in the first frame here and only 346 ms later in Chromium, with other things above it by then. Zed shows its question about cookies here and not in Chromium, whose random address for it was not in the saved copy. Tailscale puts its pictures in another order at each visit. BMW hides a picture once its film plays. weather.gov is almost standards mode, which Fleam leaves out. By that, Steam and BMW are still to be mended, and Zed and Tailscale are chance.
The height of lines on such a page was added later that day, with the user's consent: of 8 saved sites with that type 1 was right before and all 8 after (Jihlava, Katowice, Koga, Martin Fowler, nginx, Unicode and weather.gov among them).
Steam is right as well since observers first look 16 ms after the page began and not at once: a picture that arrived at 9 ms was missing at 8 ms, and they asked for more of the page. With that 159 of 173 sites of the rounds since 30 December are right, and none of the other 14 was before.
1 January 2027, the first picture of films: of 205 saved sites with an H.264 film 178 are right (41 of those with films left out of the comparison). Of the 36 that were run whole before and after, 32 are right and 30 were; of the other 169, the 23 that are wrong were wrong before as well. Payload's pixels differ a little more (6.69%, 5.46% before), Bergenfest's far less (2.64%, 64.60%).
The same day, with films playing: of the 205 sites with an H.264 film 184 are right, 178 with the first picture only, and none got worse (Art Institute of Chicago, charity: water, Deutsches Theater, Glenstone, UC San Diego and VTT came right). Sixteen ways of starting, stopping and moving a film give Chromium's events, but that `play` comes behind `seeked` here when a script moves and starts a film at once.
The second exam, 1 January 2027, Fleam of commit bc949a6: **40 of 50 sites right (80%)**, nothing mended between the first run and the count: 11 of 17 shops, 15 of 17 newspapers and 14 of 16 others. One (Ford) by the rule for another moment, so 39 without it; none needed the one for films. The first exam had few shops, where Fleam does worst. Wrong: Flipkart, Williams-Sonoma, Digitec, Verkkokauppa, Camper, Indigo, VG, Peugeot, Renault and The Korea Herald. For Camper and Peugeot Chromium's own two runs had too little alike to compare.
Of the 95 addresses tried 25 refused and 4 took longer than 240 s to save; three copies held only a check, a privacy page or nothing in Chromium itself, and one more a check. Next ones of the same shuffled list took their places, two of them newspapers in the place of others.
Looked at after the count: Digitec (a clamp with `text-box-trim`, and the button of a file field) and Verkkokauppa (a picture in a flex item with a `max-height`) are right now, and so is Renault (the edges of a subgrid) Flipkart (a node lost in a cleanup) and Williams-Sonoma (a `/` in the name of an attribute): 45 of 50. Of 10,000 bits of random broken markup all give the same tree as in Chromium. The 342 sites graded before did not change. Indigo is no fault of the layout: its sliders ask for products under a number of the visitor, and the saved copy has the answers for the number that Fleam gives, not for that of Chromium, which hides them.
