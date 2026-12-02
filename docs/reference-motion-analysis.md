# Surya Aditya motion reference

Inspected on 2026-12-03 from the public site and the files it serves:

- [HTML](https://surya-aditya.com/)
- [main runtime](https://surya-aditya.com/js/_-1794994722331.js)
- [WebGPU/WebGL renderer](https://surya-aditya.com/js/_-37333fww.js)
- [site styles](https://surya-aditya.com/css/_-1794994722331.css)

The original authoring repository and source maps were not published; both checked `.js.map` URLs return 404. The shipped bundle is minified, but its runtime structure, pointer-field integrator, hover state machine, renderer passes and CSS are inspectable.

## Layers found

1. **The operating-system cursor remains visible.** The page does not replace it on the home or project list.
2. **A fixed, pointer-transparent `#gl` canvas** covers the viewport. The main runtime checks WebGPU and falls back to WebGL2; the renderer draws the page's text, image and pointer-field passes.
3. **A full-page pointer ink field** records normalized pointer coordinates and movement vectors. On the home route it also includes scroll displacement. The field uses a fixed 120 Hz simulation, a radius of roughly 9% of viewport height, and an energy cutoff of `0.006`; its energy is multiplied by `sqrt(0.985)` per simulation step. A separate eased focus point follows at `1 - exp(-12 × dt)`. This produces the soft moving wake and lets it dissipate after input ends.
4. **The project image is a stationary scene, not a cursor follower.** `#ho-wo-im` is positioned absolutely in the center of the project list. Pointer enter selects a row's image texture; pointer movement tracks the active row during scrolling. The image is revealed over about 900 ms with a sine easing, while opacity rises in 350 ms and leaves in 650 ms. A separate ink/grain reveal runs about 650 ms. Reduced-motion mode skips these transitions.
5. **The background changes through the scene renderer.** List and route backgrounds are separate elements whose colors and visible heights are driven by the row transition. The scroll view itself does not use a custom wheel handler to hijack scrolling.

## Adaptation in AI Study Buddy

- `CursorInk` keeps the native cursor, draws a low-resolution blurred trail on a transparent 2D canvas, incorporates scroll movement, and removes marks after 1.25 seconds. This recreates the motion and disappearance in a lightweight way; it is not a copy of the original WebGL fluid shader.
- The subject artwork stays inside its own row. Hover clears a soft veil, sharpens the illustration in 350 ms, and opens a clip mask over 900 ms; leaving restores the veil over the same reveal curve. No element follows the pointer.
- Ten built-in subjects have separate original SVG illustrations. User-created subjects get a neutral study illustration.
- The 350/650/900 ms hover timings are measured from the shipped runtime. The exact visual output also depends on the original shader and source textures, which are not included in this project.
