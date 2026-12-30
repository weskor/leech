# Traps

What went wrong before: of Blood, of the tools, of this code. Read it before the first change.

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
- A slice whose end lies inside a letter of more than one byte stops the program: `x[0..20]` to see how a text starts, or `s[i - 3..i] == "var"`. Ask `starts_with` or `same_word`. Six of those were in the program until 27 December 2026; "letters of more than a byte in the middle of anything" sweeps for them.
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
- The same for a style that a frame outside a container gets after what is in the container was made: `Flow.marked_late` has those for markers, as `let_go` cuts the list of styles too. A page with two cells as containers stopped the program that way before 27 December 2026.
- Chromium hints text on this machine whatever `--font-render-hinting` says; turn it off with a fontconfig file. Take `loading="lazy"` and `decoding="async"` out before a screenshot.
- Blood holds one lock per store for as long as a test runs, so tests started side by side wait for each other. `./check.sh` builds in one store, gives each of four lanes (`LANES`) a copy of it, and lets them take jobs from one list; `./check.sh wide` adds the longer sweeps for changes in the cascade, the layout or `dom/`. All 52 jobs of that take six minutes and 9 GB at the peak (26 December 2026; one after another it was 24 minutes). Never run two checks at a time: on 25 December 2026 several of them together with other work took all 31 GB of memory and the 22 GB of swap, and the system stopped everything.
- A new sweep gets a line in `check.sh`: `seeds NAME FROM COUNT PIECES`. Pieces try the same seeds as one run would; the long ones stand first. Try it with `LANES=1` when memory is short.
- A job of `check.sh` can fail on a busy machine by a timeout of 30 s: run the command it names by itself. After the first failure the lanes take up nothing new, and what was said stands in `bench/out/jobs`.
- What `slots.blood` knows of frames (`Flow.broad`, `spots`, `across`, `loose`, `inside`) is let go in `forget_columns`: a new map that points at frames has to go in there.
- The last line of a block can hold nothing but what is out of the flow (`hollow_rest`): it has no height and doesn't count for `widows`.
- Reports must be true: say what was measured, where, and what was not tried.
