# Form controls

What controls look like and how large they are.

- A text field that is told a height has the line its font asks for, whatever `line-height` says, as in Chromium, also when that height comes to nothing. After a `<br>` at the end of a block an inline box is flat, and the last baseline is that of the line before.
- Outlines and shadows of a tick go by its own shape, not by `border-radius` (`native_round`). It stands on its edge, not on its margin, for every `vertical-align` that counts from the baseline.
- A `<select>` always has `overflow: clip` (browser sheet), as in Chromium, so what a page says there does not move its line. The one row of a flex box with `contain: size` is as thick as that box is high (`flex_begin`), and a lost picture whose height comes from its ratio is no lower than its `contain-intrinsic-size`.
- `opacity` on `::placeholder` goes in the colour of its text, as that is all there is of it. `sendBeacon` is `no-cors` unless what is sent has a kind that needs to be asked for first.
- `dial.blood`: the picture in a field for dates and times, dressed by `::-webkit-calendar-picker-indicator` (`Dial`). Its size goes into the width and height of the field, and where a press opens the calendar is where it stands (`dial_seen`). In the browser sheet a gradient of `#010203` stands for the browser's own picture: any other background is drawn as it is.
- A field is as many letters wide as the first font of its text says, but as many of a `0` when that font has none or says it is much wider (`own_width`), as in Chromium.
- A tick box or radio button that the browser draws has no border and no padding, whatever a page asks (`finish`).
- What a field shows stands in the middle of the height that `min-height` and `max-height` leave (`Inner.lo` and `.hi`).
- A `<fieldset>` is always a block or an inline block, whatever `display` asks for (`settle_display`), and the gap for its `<legend>` is cut out of the border over its whole height. It is never lower than its legend and padding, and its ratio does not give way to what is in it.
- `cols`, `rows` and `size` that are 0 or no number mean the usual one (`count_asked`). A `document.NAME` that gives a list gives the same one every time.
- The room beside the text of a `<select>` and for its arrow is part of what is in it, not padding (`list_room`), so a width holds it.
- A `<select>` with `line-height: normal` has a line without the room between lines that its font asks for (`bare` in `layout.blood`).
- What is disabled is painted half through on a light page, with colours measured on white, black and red (`OFF_EDGE`), whatever its accent. The colours of a dark page are those of Chromium's `color_provider_utils.cc` and `html.css`. An accent colour with a contrast below 3 to what lies beside it turns light and dark around for that control (`is_dim`).
- The pixel above and below the parts of a date is that of `::-webkit-datetime-edit-fields-wrapper`, which Bootstrap takes away; of that and `::-webkit-datetime-edit` the padding, height and line height count (`fields_of` in `dial.blood`), and nothing of the parts themselves.
- `field-sizing: content` makes a text field a control as wide as its text and a `<textarea>` a box with text in it. A `<select>` keeps the height it has otherwise, a few pixels more than Chromium's.
- `control.blood`: what form controls show, how wide they are and their native look as Chromium's on Linux: text fields, buttons, lists, sliders, progress
  bars, meters, file and colour fields. Fields for dates are in `moment.blood`. A `<legend>` is placed by `place_legend` in `layout.blood`.
  A border or background from the page takes the look of its own from a control (`Style.dressed`), but not with `revert`. `accent-color` goes to what draws ticks, bars and knobs.
- `gauge.blood`: the pieces of sliders, progress bars and meters that the page dresses itself (`::-webkit-slider-thumb`, `::-webkit-slider-runnable-track`, `::-webkit-progress-bar` ..). Their styles are worked out when they are needed (`piece_style`) and are not kept in frames. The track says how high the slider is (`slider_height`), and the knob starts at the top of
  the track. A knob is dressed only when both it and the slider have `appearance: none`. Transforms, opacity, filters, clips and masks on pieces are reported. Without a report: a disabled slider still shows its track, and pulling at one reckons with a knob of 16 pixels.
- `moment.blood` (what a field for dates shows, and its width), `live_card.blood` (what opens: a page of its own drawn over the window, one for all windows, `Card.pane`), `dom/84-dates.js` (typing in the parts, calendar, clock, colours). What is half typed is in `Doc.parts`. Scripts may open one only after someone did something (`spendAct`, `isActing`,
  `navigator.userActivation`). Suggestions from a `<datalist>` are reported.
- A button by `<input>` whose `white-space` lets lines wrap is laid out as a `<button>` (`replaced` in `layout.blood`), all others in one line.
- The text of a field of one line, the hint too, is cut off where the padding starts, but only to the sides (`cut_there`). A field for searches keeps room for its button (`search_room`, by `::-webkit-search-cancel-button`), one for numbers 15 pixels for its arrows (`::-webkit-inner-spin-button`), though neither is drawn.
- The text of a date stands in what its button leaves over and is cut off there (`cut_chosen`), always runs to the right, and takes no line under it. The button is a flex item beside it: both are in the middle of the higher one.
- A tick has no background or border while it has its own looks; shadows inside it are drawn over it. It stands in the middle of its box, also at half a pixel.
- A box shadow takes the look of the browser away from text fields and dates, but not from buttons and lists (`is_native`). A checkbox or radio button is as large as fits in its box and stands in the middle; its corners are 2 pixels at any size. The numbers of ticks, knobs and grips are those of `native_theme_base.cc` and `scrollable_area_painter.cc`.
- The text of a closed list ends before its arrow (`cut_chosen`).
- With `contain: size` or `content-visibility: hidden` fields, ticks and closed lists keep the height of their text, buttons and dates do not, as in Chromium (`lay_sort`).
- The button of a file field has the line height `normal` whatever the page says, until the page gives it a border or background (`dressed`) or `appearance: none`.
- What is disabled lets the page through: the built-in sheet has the see-through colours of Chromium, and `paint_native` its own for fields that the page does not dress. On a white page that is hard to see; look at it on a coloured one.
- To compare the style that every element has of itself: ask both browsers for all of `getComputedStyle` on each element of Chromium's own sheet (`third_party/blink/renderer/core/html/resources/html.css`), which is quicker than reading it. Known to differ: `::file-selector-button`, `white-space` of fields, `<rp>` (shown here, as ruby is not laid out).
