# SVG

Shapes, gradients, clips, masks, markers, text and filters in drawings.

- A picture is an SVG only when its first element is an `<svg>` (`starts_as_svg`), as servers send pages for pictures that are not there.
- `Picture.told` says which sides an SVG gives itself. One without a shape is laid out as 300 by 150 but drawn as large as its place. `file.svg#name` shows that `<view>` (`show_view`).
- In the `style` of an element of SVG a bare number is as good as pixels (`add_units`), as icons of React have `width:16` there.
- An SVG that says it is nothing wide or high draws nothing.
- `drawing.blood`: draws an SVG shape by shape: colours, opacity, `<use>`, `<symbol>` and inner `<svg>` with their boxes and what they
  cut off, `preserveAspectRatio`, linear and radial gradients from anywhere on the page. The `svg` package only reads paths and
  fills outlines. `stroke.blood` widens lines (`widen`), with true directions at the ends of a curve, and whole inside bends tighter than the line is wide. `dashes.blood`: strokes with `stroke-dasharray`, as a path of their own. `label.blood`: `<text>`, `<tspan>` and `<a>`, shaped like the text of a page with frames made for the moment, then
  put in place by Chromium's rules: lists in `x`, `y`, `dx`, `dy` and `rotate`, `text-anchor`, `dominant-baseline`, `baseline-shift`,
  `textLength`, `paint-order`, gradients, both directions, and `<textPath>` with `path`, `side`, `startOffset` and `pathLength`: letters are placed as on one line and then brought to
  the path by their middle (`set_on_roads`). What follows starts at the end of the path, as in Chromium. `pixels.blood`: gradients in any colour space (`pour_straight` is the short way for those that are straight, on a box that is not turned: 341 to 209 million instructions for `01-social`, the same to the pixel), blur, filters, blend modes.
- `smil.blood`: animations in drawings on pages that stand still (without scripts, or with `App.motion(false)`), put in the tree at the end of `read_markup`, before styling: `fill="freeze"` leaves the value at the end, the rest goes back, what never ends is left out with a report. Times that
  hang on another animation are settled in rounds; those that wait for each other in a circle never end. At most 10,000 a page. On purpose different: `rotate` also works with `values` and as a number, and `none` is a
  value of `fill` and `stroke`. Of 1,500 random drawings, some of which were used to fix things, 6 have more than 8 pixels off by over 60 of 255.
- A `<script>` in a drawing is read as any other element, and those in it run first. `<![CDATA[` counts in the elements of a drawing or formula that hold HTML themselves too (`Tree.drawn_last`).
- `filter`, `clip-path` and `mask` with something from another file or a `data:` URL work on boxes of the page (`open_file`, `close_file` in `drawing.blood`), filters in drawings too; clips and masks there are reported. A `backdrop-filter` goes over what is there, so `opacity()` in it does next to nothing.
- `stencil.blood`: `<clipPath>`, `<mask>` and `<pattern>`, on parts of a drawing and (the first two) on boxes of the page, and what CSS does to a part of a drawing as a whole:
  `clip-path` with shapes, filter functions, `mix-blend-mode`. `draw_apart` draws an element on a canvas of its own, `Drawing.flat` only its outlines, and with `Drawing.dry` nothing is
  drawn, to see how large a group is. `Drawing.sizes` are the boxes being measured, one per turned group, as in Chromium. `arrow.blood`: markers. All of a page goes over
  at most a billion pixels, then a report. CSS transforms work inside drawings; the attribute is made into a declaration first.
  A `<use>` from another file (`draw_from_file`) is drawn by the rules of that file, with what it inherits from the page; the file comes in as a picture, and its rules are kept in `Flow.sprites`. What is used is the `:target` there, as sprites hide all others that way; then every icon has rules of its own. Pictures in it are asked for like those of the page (`pictures_in_used`), by their address as seen from the file.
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
- `strike.blood`: which part of a drawing stands at a point, for `elementFromPoint`, the pointer and `:hover`: the drawing is gone through with `Drawing.aim` on a canvas of one pixel, and `Art.hit` is the last part that holds the point, by `pointer-events`. What a `<use>` shows counts as the `<use>`.
  `clip-path` counts there and on boxes of the page (`is_clipped_here`). The same parts as in Chromium at 3,503 of 3,570 points of a page with shapes, text, clips and turned drawings; the others lie in letters of another font and at the last half pixel of a box (27 December 2026).
- Text in a drawing is styled as it is painted, after the fonts of the page were chosen. So `take_flow` looks at the first 300 texts in drawings itself (`drawn_texts`) when the page has fonts of its own.
- Outlines of parts are kept in `Drawing.rings` and drawn after everything else, by the painter of boxes (`draw_ring`); `<a>`, `<tspan>` and inner `<svg>` have none yet. A `mask` of gradients or pictures on a part goes by its fill box (`hold_layer`).
