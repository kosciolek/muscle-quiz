// Exercise icons are optional SVGs in src/assets/exercises/<exercise_id>.svg.
// Missing icons fall back to a generic glyph in the UI.
const files = import.meta.glob('../assets/exercises/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<
  string,
  string
>

export const EXERCISE_ICONS: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.svg$/, ''), url]),
)
