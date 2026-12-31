# Text and fonts

Fonts, shaping, directions, lines, hyphens, and how letters get their place.

- `font.blood`: cmap 4 and 12, hmtx, `glyf`, CFF and CFF2 outlines, also of fonts in parts, as the large Chinese and Japanese ones are (`cff_part`). A letter may take 200,000 steps, no more.
  Its only tests are those in `files_tests.blood`.
  A collection (`.ttc`) has one font per number (`read_font_at`, `Page.add_font_at`, `font_names`); a second font from a file the host gave before holds no bytes and says so in `from`, so never read `Font.data` of a host font but through `type_at`.
  `Page.lacks` is what `check_text` found no font for, so a text that is all ASCII is never in it; `fleam open` then adds fonts of the machine by `fonts_for` (`fontsfor.blood`), once for a page.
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
  A GSUB that points past its own end is passed over as a whole, as by HarfBuzz (`lookups_fit`).
- `dye.blood`: letters in colour: pictures in the font (`CBDT`, `sbix`; never tried with a real font of the latter) and `COLR` 0 and 1, variable ones too. Letters only in an `SVG ` table are reported. Each is drawn once on a canvas of its own (`Stamp`, 500,000 pixels are kept, in `Page.stamps`, lent to `Flow.stamps` and `Art.stamps` while something is drawn),
  so whoever draws letters asks `is_dyed` first and goes by `stamp_for`; a `Painter` that is made anew needs the stamps handed over. A font without such letters has no `Dyes` and pays nothing. A page of 60 emoji at 12, 16, 24, 48 and 100 pixels has no pixel off by more than 25 of 255 beside Chromium, and all 304 boxes are the same (27 December 2026).
  On purpose different: with a stroke, layers in the colour of the text have that of the fill, as web-platform-tests ask and Chromium does not.
- Which font an emoji gets is settled in `pick_fonts` (`Mien`): by the sign behind it, `font-variant-emoji`, or what it is by itself. A font of the host for emoji (`is_emoji`) never stands in for plain text, wherever it is in the list. Digits stay text with `font-variant-emoji: emoji`, where Chromium takes the wide ones of the emoji font.
  `Page.needs_emoji`, `App.needs_emoji` and `fleam_needs_emoji` say that a page has emoji no font shows, so that a host can wait with those 10 MB; `fleam open` does. Scripts that measured before that saw the width of the box for a missing letter.
- `palette.blood`: `font-palette`, `palette-mix()` and `@font-palette-values`. Only painting goes by them. `palette_part` checks a descriptor for sheets and for scripts (`CSSFontPaletteValuesRule`). Without a report: a rule for a family without a name (`font-family: ""`).
- Names of fonts are said between quotes unless they are one plain word (`family_named`); a quoted `"serif"` is a font with that name and keeps its quotes in `TextStyle.family`. Foundation reads its widths out of the `font-family` of a `<meta>` and cuts off the first and last character.
- The height of a line goes by the size of the letters cut to hundredths of a pixel, their widths by that cut to 64ths too (`font_box`, `cut_size`).
- `feature.blood`: `font-feature-settings`, `font-variant-*` with the names of `@font-feature-values`, and `font-kerning`, turned into one text of wishes; every font keeps a plan per script,
  direction and wish. Raised letters come from the font or not at all, with a report.
  Small capitals that a font lacks are its capitals at 0.7 of the size, in whole pixels (`make_small` in `lines.blood`, `Cell.small`, `SMALL_CAPS`), as in Chromium, unless `font-synthesis-small-caps` says no. `unicase` makes only capitals smaller, `petite-caps` does as `small-caps`, and `titling-caps` nothing.
- `place.blood`: where glyphs go, from GPOS, the old `kern` table, or by the size of the accents where a font has neither. One
  difference from HarfBuzz on purpose: an accent on an accent that moves goes along.
- A `kern` table with more than 10,920 pairs is not read, as browsers throw it out: its length does not fit in the font.
- `unicode.blood`, `unicode_data.blood`: what a character is. `perl bench/unicode.pl > unicode_data.blood` writes the tables.
- `bidi.blood`: the order of text that runs both ways. `lines.blood`: from the text of a block to glyphs in order: fonts,
  directions, scripts, shaping across elements without edges, and the pieces of inline boxes in such a line.
  Where a line may end comes from `break_data.blood`: what Chromium does with every sign, digit and space, put in groups. `python3 bench/breaks.py > break_data.blood` writes it.
  Whether a word may be broken goes with each letter (`Cell.loose`), as part of a line may have `nowrap`.
  `pick_fonts` remembers per style of the text which font a lone plain letter got (`Tried`), and `place_both_ways` works out the boxes around a cell once per element: what newly decides the font of a letter beside its style and what stands next to it has to keep out of `Tried.known`.
- Soft hyphens: `Cell.shy` is the width of the hyphen, which is there only when the line ends at it. The widest line, the narrowest width and evened-out lines count it.
- `hyphen.blood`, `hyphen_data.blood`: `hyphens: auto` for English by TeX's American patterns (`python3 bench/hyphen.py .../hyphen.en > hyphen_data.blood`) and some 110 common words by themselves. Words with
  a capital, digit or apostrophe stay whole, and the last word of a block goes to the next line first, as in Chromium. `Cell.parted` marks such places. `tool.sh boxes` can't check this: the Chromium of this machine has
  no dictionary in a new profile.
- `ch` and `ic` go by the font that has the letter (`face_with`, `Around.ic`, `waters` in the styles that are kept).
- `repeat.blood`: `box-decoration-break: clone` on inline boxes, by putting the ends in as cells of their own. Where a line may end does not go by those that are put in at its end: they stick out, as in Chromium.
  Not beside floats, with a report, and in columns inline boxes are always sliced (blocks are not). What text wants to be wide counts those ends on every line too (`repeated_ends`).
- Only the letters cast a `text-shadow`, not their `-webkit-text-stroke` (`write_rimmed`), as in Chromium.
- `<wbr>` is a zero-width space from the browser sheet. 
- The width of every piece of text (one element, one direction) is rounded up to the 64th of a pixel, as in Chromium (`snap_pieces` in `lines.blood`); its last letter gets what is missing. Of 2,500 random paragraphs with inline elements without edges all boxes are right since;
- What stands in the middle is cut to a 64th of a pixel (`cut64`), as in Chromium. `space-around` and `space-evenly` are not, and can be off by that much.
- An inline element that is torn by blocks hangs in nobody's `kids` or `guests`: whoever moves frames by going down has to see to `torn_in` too (`slide_torn`).
  before that some lines broke one word too late (26 December 2026). At the edge of an isolated element (`unicode-bidi`, `<bdi>`) other places split than between the same letters elsewhere: `turned_by_wall`, asked of Chromium for 36 signs in pairs.
  A piece is never less than nothing wide, as pages take a space away by `letter-spacing: -16px`. What a letter is kerned with the space after it goes to the space (`lend_spaces` in `shape.blood`), as neither is there at the end of a text. The space keeps that in `dx`, as whether a word still fits goes by the kerned letter when more text comes after the space, but not in justified text (`next_line`), as in Chromium. `text-rendering: geometricPrecision` lifts the baseline by a pixel
  where what is below it was rounded down (`fine_box`), as in Chromium on Linux; it does nothing else here.
- White space at the end of a line: `Cell.kept` marks spaces that stay (`pre-wrap` lets them hang, `break-spaces` does not). Tabs count from the edge of the block, and `tab-size` may be a length. `Cell.gaps` says where `text-align: justify` may put room, by `text-justify` (`TextStyle.spread`).
- `first_line.blood`: `::first-line`. The inline elements and the text of a block get twins with the look of the first line, in one frame (`Frame.first`) that stands for the pseudo-element. The text is shaped twice: the first line is broken on the cells of the twins, and what follows goes on with the plain
  ones from the same character (`Cell.at`, `joined_at`). `Frame.own` leads from a twin to the real frame, so whatever compares the `frame` of a `Cell` or `Part` with an element has to ask `own_of`. The narrowest and widest width count all text as if it stood on the first line, as in Chromium. What does nothing there is reported
  (`for_first_line`), and so is `text-wrap: balance` or `pretty` next to it. Without a report: first text in a container of queries.
- `vertical-align` on an inline element goes by everything in it (`lifts_of`, `Frame.lifts`, `raised`), `top` and `bottom` too. Not right yet: `top` and `bottom` inside a box that is itself raised.
- Lines under text that come from an element around the block go by the size of the block's own text (`underline`), as in Chromium.
- `system-ui`, `sans-serif` and the like are the host's first family that is not of one width (`host_family`), so names after them are not tried, and a `@font-face` of that name is not taken for it. An instance of a variable font knows its size and whether it was made for slanted text (`Font.size`, `Font.leans`).
- `casing.blood`: `text-transform`: a word starts after anything but letters and digits (`hello-world` becomes `Hello-World`, as in Chromium), also over the edges of inline elements, and by the capitals of all of Unicode. `lang` counts for Greek (no accents in capitals), the Dutch `IJ` and the Turkish `i` (`tongue_of`); Lithuanian and others are not there.
- A family of the host is tried for a letter also when the page has a font of the same name (`faces_from`). Parts of a drawing that stands askew have their place for scripts by the whole way through space (`Held.askew`).
- Text that names no font the host has falls back to the first one (`first_face`). When a font of the host is variable that takes weights of its own: a `Wished` without a family, which `make` uses only when none of the families is there (`is_met`). Before 26 December 2026 such text was never bold.
- `Faced.names`: fonts made for one layout serve the next, so an animated `font-weight` shows every weight. Every new weight costs a second layout.
- `::first-letter` is looked for in the boxes in it (`first_text`), with all marks beside it and accents on it. For `::first-line` see `first_line.blood`.
- `text-overflow` takes a text too (`Rest.ellipsis`, `Rare.ending`), and shows no dots in a field that has the focus. `will-change` makes what the property itself would (`Style.marks`): a stacking context, and a box that holds what is fixed. `background-clip: border-area` fills where the border is, and `text-decoration-inset` makes a line shorter at both ends.
- In lines made alike in width the space that an isolated inline element ends with, as an `<li>` in a line does, counts where it fits (`walled_tail`).
- `cap`, `rcap`, `rex`, `rch` and `ric`: `Around.cap`, and `Around.root` with those of the root element, worked out only when a page asks for them (`asks_font`).
- A file that is text is read by `text_from` (`files.blood`): UTF-16 when its mark says so, else UTF-8 with a replacement for every byte that is none. Before 26 December 2026 a sheet with one bad byte was left out as a whole.
- A page says itself what it is written in: `page_text` (`files.blood`) goes by the mark at its start, what the server said and `<meta charset>` in the first 1,024 bytes, and knows UTF-8, UTF-16, all that take one byte a letter (`charset_data.blood`, written by `bench/charsets.py`) and those with more (`eastern.blood`). A page that says nothing and is no UTF-8 is windows-1252, or in a frame what the page around it is. A name nobody knows is passed over, with a report; the replacement encodings (`iso-2022-kr` and the like) are among those.
  The host says by `App.charset(name)` before `load` what it was; `document.characterSet`, forms and addresses go by it (`writtenIn`).
- The files of an `@font-face` are asked for one after the other, the next one when the one before it is lost (`Faced.asks`, `.fontState`). Before 26 December 2026 only the first was.
- `local()` goes by the full or the PostScript name of a font (`Font.titles`, `goes_by`); by the family only when a font has no names. The box for a letter no font has comes from the first font whose `unicode-range` has any letter of its run, the text of one element in one script (`box_fonts`), as in Chromium.
- Half of the room that a line height leaves goes above, in whole 64ths of a pixel, the odd one below (`spaced_reach`).
- `vertical-align` of a block says nothing of the text in it, so it parts no shaping (`raised_as` in `lines.blood`). Emoji go to the fonts by themselves when the box for a letter no font has is looked for (`emoji_in`), as in Chromium.
- `text-autospace`: `set_apart` in `lines.blood` puts a step between an ideograph and a letter or digit, an eighth of the ideograph wide, which becomes a space that is gone at the end of a line. `text-indent` with `hanging` and `each-line` is a `Dent`: ask `Dent.at` for the line that starts at a cell. The narrowest width counts it for every line.
- `text-underline-position: from-font` goes by the `post` table (`Font.dash`). Lines under text go by the size without `font-size-adjust` (`TextStyle.grown`).
- `next_line` ends a line at a forced break with the ends of boxes behind it, but not that of a box with a direction of its own (`Cell.tied` of a `Close`) when anything follows: Chromium puts the sign that ends the direction on the next line, and the box with it.
- Text without a letter of any script, as a date in digits, is shaped as Latin (`set_scripts`), whatever the language, as in Chromium: fonts can kern digits under `DFLT` and not under `latn`. There is no test for it, as none of the fonts for tests has such rules.
- With a negative `text-indent` words go on in the first line for as long as they end before the start of the block, also where the narrowest width is asked for (`Early` in `layout.blood`).
- Which files of a font with `unicode-range` are asked for goes by the letters of the page (`Faced.letters`). Those of `content` are taken from the styles too (`letters_shown`), as Font Awesome has its icons in variables (`content: var(--fa)`); not from all variables in the sheet, as that would ask for every file.
- A letter at the end of a line that ends in a word (`xx-` before `Txx`) is as wide as without the kerning for the next one (`Cell.snug`, `free_ends`), and has to fit so, as Chromium shapes the end of a line anew.
- `text-rendering: optimizeSpeed` leaves out ligatures but not kerning (`Forms.hasty`), as measured in Chromium.
- `avar` of version 2 also moves an axis by where the others stand (`bend_together`).
- A font whose `descender` is a positive number, by a mistake in it, goes as far below the line as that says, as in Chromium.
