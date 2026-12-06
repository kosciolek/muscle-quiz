# Muscle Quiz

Learn the gym-relevant muscles with spaced repetition (FSRS) on an interactive 3D body.
Mobile-first PWA, Polish + English, works offline. Progress lives in `localStorage`.

- **Session** — muscles are shown highlighted on the 3D model, most important first
  (by `tier` in `src/data/muscles.ts`, shuffled within a tier). Reveal → name, Latin, nickname, top exercises →
  rate Again / Hard / Good / Easy ([ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)).
- **Atlas** — free orbit; tap any muscle or search to see its name and exercises.
- Rendering: three.js `WebGPURenderer` (WebGPU, automatic WebGL 2 fallback; force with `?webgl`).
- The model (~1.6 MB, meshopt-compressed) is cached by the service worker after first load.

## Develop

```sh
pnpm install
pnpm dev            # http://localhost:5173/muscle-quiz/
pnpm test           # unit tests (Vitest)
pnpm e2e            # e2e tests (Playwright, own browser, port 47615)
```

## Data

- `src/data/muscles.ts` — muscles (order = importance), names, mesh mapping, exercises
- `src/data/exercises.ts` — exercise names (PL/EN)
- `src/data/views.ts` — camera angle per muscle
- `src/assets/exercises/<exercise_id>.svg` — optional icons, style guide in `docs/icon-prompt.md`

## Rebuilding the 3D model

See the header of `scripts/model/build.mjs` (Z-Anatomy FBX → FBX2glTF → build script).
QA helper: `node scripts/contact-sheet.mjs http://localhost:5173/muscle-quiz/ sheet.png`
renders the camera framing of every muscle.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml` (tests → build → GitHub Pages).

## License

Code MIT. 3D model CC BY-SA 4.0 (Z-Anatomy / BodyParts3D) — see `ATTRIBUTION.md`.
