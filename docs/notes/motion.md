# Motion

Transitions, animations, animations by scrolling, view transitions.

- `motion.blood`, for still pages only: a page is drawn as it stands when all that ends has ended: `forwards` leaves the last keyframe. An animation without an end is left out, with a report.
- `along.blood`: animations that go by scrolling: `scroll()`, `view()`, names, ranges and steps by stretch. `Course` has where it is scrolled to and both ends of the seven stretches, in pixels; `goes_by` finds what a name leads to (a later one on the page counts, `timeline-scope`
  keeps it in). A page without scripts is laid out, measured (`stands_along`) and laid out again until that settles, at most ten times (`Page.along`). `live_along.blood` has what scripts ask. In `dom/56-motion.js` `tick` measures all timelines once per frame and `again` once more after a
  layout; `restOf` says which animations scrolling cannot change, so that they are passed over. What newly changes such an animation has to go through `put` or `aim`. Different from Chromium on purpose: names without a `timeline-scope`, ranges that end before they begin, sticky boxes with
  margins. Not right yet: axes from right to left. Animations by where a part of a drawing is are reported. After changes sweep "stands as a live one" with `--seeds --release`.
- `Page.moved` lets one look at what moves; `lend_moving` and `give_moving` move the whole layout record twice, so those are for changes only.
- An animation that is over is passed by at every frame as long as its place, rate and start are those of the last time (`isOver`, `lively` in `dom/56-motion.js`). Whatever newly wakes one has to change one of those or go through `put`.
- Nothing sets off from how a page looked before its sheets were there (`Watch.seen`), as nobody has seen that. A sheet that gives everything a `transition` had Coolblue measure its page with margins that were on their way out.
- Without motion an animation that sets off anew each time it ends gets its own time after eight rounds (`tireless` in `dom/56-motion.js`), or a carousel moved at every frame. One of two seconds or more has its time from the start if the page listens for `animationend`.
- `x`, `y`, `cx`, `cy`, `r`, `rx`, `ry` and `d` go from one value to another each by itself (`spot_met` in `between.blood`).
- `Move.Skew` says in `by` whether it was `skew()`, `skewX()` or `skewY()`: they do not go over into each other. `perspective(none)` is `Near` without an end. `accumulate` puts one turn after the other (`mixed_solid`). A matrix that cannot be undone draws nothing (`has_way_back`).
- Without a report: an animation that still waits (`animation-delay`) does not make its box stand apart and `transform-box` that moves reads as `view-box`.
