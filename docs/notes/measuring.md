# Measuring

Pictures, computed styles and boxes against Chromium; size and speed of the program.

`sh bench/release.sh [OUT]` builds the program by what it does most: a build that counts goes over the pages here first, and over `bench/train.html`, which does with scripts what sites do. On four saved sites with their
scripts it took 5 to 7% fewer instructions than the plain build and was 1.4% smaller (26 December 2026). `check.sh` does not build it, and the tests were not run with it.

Text that runs both ways in many boxes in each other, fonts per letter, and sheets with `@font-face` or `@keyframes` that come and go while a page is read, on 28 December 2026, in million instructions before and after: gradle 3,980 and 2,482, segment 7,216 and 6,816, React 5,927 and 5,723, Wikipedia 13,952 and 13,686; GitHub and Kadaster the same. Hold only programs against each other that were built alike: one without `--symbols` takes 1 to 2% more.

Blood 0.0.25 in place of 0.0.23, on 27 December 2026, without a change in the code: 2 to 5% fewer instructions on five saved sites with their scripts, 5 to 10% fewer on three still pages, and the program 13.8 MB in place of 14.1.

The plain program is 14.1 MB on 27 December 2026 (13.0 before windows, media elements and the encodings came in). On 26 December it was 11.3 MB: 8.6 MB of steps, 2.0 MB of tables and scripts, and 0.6 MB of places for traps, which no option leaves out. With `blood build --opt s` it is 10.0 MB and takes 3 to 5% more instructions on four saved sites
with their scripts, 3 to 35% more on three still pages; with `--opt 2` 10.9 MB and about 1% more on the sites.
`sh bench/still.sh OUT` builds the C library without scripts, from `cabi/abi.blood` only: 6.5 MB, 5.7 MB with `--opt s`, and as WebAssembly 7.4 MB (2.7 MB gzipped). Three bench pages came out of it with the same pixels.

`bench/pages` holds ten self-contained Tailwind 4.3.5 pages and `bench/chromium` how headless Chromium
drew them with the fonts in `bench/fonts`. `bench/tailwind/gen.py` makes the pages.
`bench/more` holds pages of our own, which only `tool.sh boxes` compares.

    sh bench/tool.sh compare --time -- ./fleam render {html} {png} {w} {h} bench/fonts
    sh bench/tool.sh styles
    sh bench/tool.sh boxes [--page FILE.html 1200 900]

The first holds pictures against those in `bench/chromium`. The other two compare every computed style and every
box with the Chromium on this machine. The tools are in Blood, in `bench/tools`: a workspace of its own, as it has to
build while what it writes does not, so `blood toolchain use` and `blood pkg update` are to be run there as well. Try `tool.sh boxes --page` on a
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

## Pages made from a seed

The fastest way to find what differs, since 31 December 2026: small pages with random displays, sizes and contents that sites use, every box held against Chromium,
and each difference made smaller until nothing can be left out. 9,000 pages take under a minute, and a round of 40 sites half an hour. Run Chromium with
`--hide-scrollbars`, as bars take no room here. Of 4,500 pages of up to 7 elements 350 differed at first, and of 9,000 others 151 after the first day of mending.
Left out on purpose: `writing-mode`, `contain` and `<details>` as a flex box or grid.
Reading the rule in Chromium's source once a family of differences is known is quicker than guessing it from numbers.

**Every element with every property.** `elx.py` (not in the repository yet) puts 74 kinds of elements against some 215 values of properties, each in a cell of its own of 160 by 100, and counts the cells with more than 12 pixels that differ by more than 70 from Chromium's. It takes under half a minute and shows what no page does.

**Random small trees.** `elr.py` (not in the repository yet) makes trees of a few of those elements with several properties each by seed, compares them in the same cells, and cuts what differs down to the least markup that still does. 2,000 trees take a few seconds, so it is what to run after every change in the layout or the painter. `elo.py` does the same with boxes that lie over each other (positions, `z-index`, floats, effects, overflow), for the order things are painted in: `elr.py` hardly ever has two boxes on one place.
- Two more kinds of generated pages, since 1 January 2027: random trees that a script changes step by step, which have to come out as the same page laid out from nothing (`elm.py`; no Chromium needed, 10,000 in 46 s), and random selectors beside Chromium: whether they are valid, how they are written out and what they match (`els.py`).
- What scripts read, since 1 January 2027: `elc.py` sets 276 declarations on eight kinds of elements and compares all 480 computed properties and `style.cssText` with Chromium.
- 1 January 2027: a film of 1920 by 1080 takes 12 ms for each picture drawn at its own size (17.7 before its colours were worked out 8 pixels at a time), 7 of them to unpack it, and about 90 MB; out of sight 0.1 ms. Reckoned from the difference between 30 and 90 drawings of a film of 10 pictures a second, as `fleam live` runs a page for five seconds before the first of them.
- `Network.setBypassServiceWorker` in Chromium makes every picture a request of its own, which no browser of a visitor does: leave it off in comparisons (found 2 January 2027; the references of the saved sites were made again).
- A page that is slow here and fast in Chromium: count first, then look. A copy of the saved page with a script at its top that counts calls of built-in functions and of what timers, observers and events call, run in both browsers, shows at once where Fleam does something a thousand times that Chromium does once (2 January 2027: Webhallen's XPath from 39 s to 9, React on The Straits Times and About You that waited for files which lay ready). Seconds say little on a busy computer: count instructions (`perf_event_open`, no program needed), which come out the same to a tenth of a percent.
