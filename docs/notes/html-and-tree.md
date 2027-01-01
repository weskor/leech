# HTML and the tree

From markup to the tree, shadow trees, names for screen readers, encodings.

- `html.blood`: tokenizer with source lines. Knows all 2,231 names of characters, the rare ones from `entity_data.blood` (`python3 bench/entities.py FILE > entity_data.blood`); the oldest names count without a `;` too (`is_oldest`), and `&#146;` and the like go by windows-1252, as in browsers. A page without a doctype is
  drawn by today's rules, with a report, and attributes such as `hspace` are left alone.
- `tree.blood`: the tree by the steps of the HTML standard: marks that go on in the next block, what stands wrong in a table, templates. A page always
  gets its `<html>`, `<head>` and `<body>`. Nesting stops at 512, as in Chromium, with a report; what a table needs is opened past that (`need`).
  `<script>` and `<style>` are in the tree without their text. Of 10,000 random pages 37 trees differ from Chromium's, those looked at by HTML inside an SVG or formula.
- `shadow.blood`: shadow trees from `<template shadowrootmode>`. `Dom.nodes` is the tree as it is shown: a host has the kids of its shadow, a `<slot>` what was put in it. What
  selectors go by, the tree as it is written, is beside it in `Written`, and every rule knows the tree it stands in (`Rule.tree`). `:host`, `:host()`, `:host-context()`, `::slotted()`,
  `::part()` and `exportparts`; the page goes before the shadow, but not when it is `!important`. What is not shown stands at the end of `nodes`, so those are not all in the order of the page.
- A lazy picture that was never near the window (`NEAR` in `Node.bits`, `waits_far`) is empty, also when its file is there for another one or its address is a `data:` one, as in Chromium. While sheets are still to come none counts as near. But the first `<img>` for a file gets it when a plain one for the same file, or a `<link rel=preload as=image>`, stands behind it on the page as it came, as browsers fetch those ahead (`app_look_ahead`). A copy (`cloneNode`) of a lazy picture does not wait when `src` stands before `loading` in it (`hurries` in `doc.blood`); one that a script sets up in that order does here, and in Chromium only when no other picture had that file.
- An attribute that is set to what it was already asks for no layout if it is `class`, `style`, `id`, `role`, `data-*` or `aria-*` (`set_attr` in `doc.blood`).
- `eastern.blood`: Shift_JIS, EUC-JP, ISO-2022-JP, EUC-KR, GBK, gb18030 and Big5 both ways, by the steps of the Encoding Standard. The tables (57 KB, Brotli) are
  `eastern_data.blood`, written by `python3 bench/eastern.py`, and each is unpacked when first needed: 0.1 to 0.6 ms. `TextDecoder` keeps them in `Live.tables`, all else unpacks per text.
  Against Chromium 159: the same but for four letters of Big5, which it gets wrong, and a second U+FFFD after some broken escapes of ISO-2022-JP. A sheet goes by the server, `@charset`, its `<link charset>`, then the page (`text_of_sheet`); a script by the server, its `charset`, then the page; a module is UTF-8.
  Forms sent as `multipart/form-data` or `text/plain` are still in UTF-8.
- `names.blood`: the page by role and name, for agents and screen readers: `fleam names PAGE W H FONTS`, `Page.names`, `App.names`, `FLEAM_NAMES`, the step `names`. Roles by HTML and ARIA, names by the steps of the standard, a line for each: `- link "Home" @12 url=/`. On a live page the number stays with the element: `click @12`,
  `App.find_point`. Only what shows is told, and with a modal dialog open only that. Of the front pages of 20 sites and the ten bench pages 92% of the lines were those of Chromium's own tree, in the same order (26 December 2026). On purpose different: SVGs without a name are left out, nothing in a tab or button is told by itself, a `<figure>` is called by its caption.
  Without a report: text of `::before` and `::after`, pages in frames, `aria-owns` and `aria-describedby`. The text of `<title>` is in the tree for this.
- `doc.blood`: the page as scripts will change it: `Doc`, a tree of linked `Knot`s with what `Dom` leaves out (comments, the text of scripts, templates, shadows as they are written, what is typed in a field). `doc_of` reads a
  page, `read_piece` a part of one for `innerHTML`, `markup` writes one out, and `dom_of` makes the `Dom` that is laid out and drawn. All 37 bench pages and 20 saved sites gave the same `inspect` through it as straight.
- What a script writes into a `<noscript>` is text, as is one within what it writes; not in a `<template>`, where nothing runs (`Doc.read_piece`).
- Markup for `innerHTML` is read with the element it goes into on the stack (`Tree.floor`, `Tree.around`), but no tag in that markup closes it or finds it in scope: ask `Tree.opened` or `Tree.reaches`, which stop at the floor. Loose content in a part of a table stays there, and HTML in a drawing closes only what the markup itself opened (`leave_drawing`, `html_in`).
