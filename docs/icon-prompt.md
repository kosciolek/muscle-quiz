# Exercise icon prompt (style guide)

Use this prompt verbatim (fill in the placeholders) when generating new exercise icons,
whether by hand, with an LLM writing SVG, or with an image model + vectorisation.
Icons live in `src/assets/exercises/<exercise_id>.svg` and are picked up automatically
(`src/lib/icons.ts`). The app renders them as a **CSS mask**, so only the shape/alpha matters;
colour comes from the theme.

---

**Prompt**

> Create a minimal, monochrome line-art SVG icon of the gym exercise **"{EXERCISE NAME}"**
> ({one-sentence description of the movement and equipment}).
>
> Hard requirements:
> - `viewBox="0 0 64 64"`, no `width`/`height` attributes, no `<style>`, no text, no gradients,
>   no filters, no embedded images, no comments.
> - Use only `<path>`, `<circle>`, `<line>`, `<rect>`, `<polyline>`, `<g>`.
> - Everything uses `stroke="currentColor"` with `stroke-width="3"`, `stroke-linecap="round"`,
>   `stroke-linejoin="round"` and `fill="none"` — EXCEPT the head, which is a solid circle
>   `r="4"` with `fill="currentColor"`, and weight plates, which may be solid
>   (`fill="currentColor"`).
> - Figure: a simple **stick figure** (head + single-stroke torso, upper/lower arms, thighs,
>   shins; feet as short strokes). Proportions: torso ≈ 16 units, upper arm ≈ 10, forearm ≈ 10,
>   thigh ≈ 13, shin ≈ 13. Side (profile) view unless the movement is only readable from the front.
> - Show the **single most recognisable moment** of the movement (usually the hardest
>   position, e.g. bottom of a squat, top of a curl). Optionally add ONE small motion cue:
>   a short curved arrow (stroke-width 2, with a 2-segment arrowhead) showing the direction.
> - Equipment drawn schematically with the same stroke: barbell = horizontal line with
>   solid rectangular plates (4×12); dumbbell = short bar with two small solid plates (3×8);
>   cable = thin line (stroke-width 2) to a small pulley circle at the frame edge; bench =
>   horizontal line with two short legs; machine pads = rounded rectangles; pull-up bar =
>   horizontal line at the top.
> - Keep ≥ 3 units of padding from the viewBox edge, keep the drawing centered, and avoid
>   detail below 2 units — it must read clearly at 36×36 px.
> - Output only the SVG markup.

---

Consistency checklist before saving:

1. Opens with `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">`.
2. The head is the only solid circle; the floor line (if any) is a single line at y ≈ 58.
3. File name equals the exercise id from `src/data/exercises.ts`.
4. Under ~1.5 KB.
