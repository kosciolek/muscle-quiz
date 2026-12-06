export type Lang = 'en' | 'pl'

const en = {
  appName: 'Muscle Quiz',
  startSession: 'Start session',
  map: 'Atlas',
  mapHint: 'Tap a muscle to see its name and exercises',
  due: 'Due',
  newMuscles: 'New',
  learned: 'Learned',
  allDone: 'All caught up!',
  allDoneSub: 'Nothing due right now. Come back later.',
  whichMuscle: 'Which muscle is this?',
  showAnswer: 'Show answer',
  exercises: 'Top exercises',
  again: 'Again',
  hard: 'Hard',
  good: 'Good',
  easy: 'Easy',
  refocus: 'Refocus',
  xray: 'X-ray',
  sessionDone: 'Session complete',
  sessionDoneSub: 'Nice work. The next reviews are scheduled.',
  reviewed: 'Reviewed',
  backHome: 'Back home',
  settings: 'Settings',
  language: 'Language',
  theme: 'Theme',
  dark: 'Dark',
  light: 'Light',
  backup: 'Backup',
  exportData: 'Export progress',
  importData: 'Import progress',
  importOk: 'Progress imported',
  importFail: 'Could not import that file',
  resetProgress: 'Reset progress',
  resetConfirm: 'Delete all progress? This cannot be undone.',
  resetDone: 'Progress reset',
  cancel: 'Cancel',
  confirm: 'Delete',
  about: 'About',
  credits:
    '3D model: Z-Anatomy (CC BY-SA 4.0), derived from BodyParts3D © DBCLS (CC BY-SA 2.1 JP). Model modified (merged, simplified).',
  loadingModel: 'Loading 3D model…',
  modelError: 'Could not load the 3D model.',
  retry: 'Retry',
  search: 'Search muscles…',
  allMuscles: 'All muscles',
  close: 'Close',
  tier1: 'Essential',
  tier2: 'Important',
  tier3: 'Good to know',
  newBadge: 'New',
  renderer: 'Renderer',
  left: 'left',
  progressOf: (a: number, b: number) => `${a} / ${b}`,
  inDays: (d: string) => d,
  groups: {
    chest: 'Chest',
    shoulders: 'Shoulders',
    back: 'Back',
    arms: 'Arms',
    forearms: 'Forearms',
    core: 'Core',
    glutes: 'Hips & glutes',
    thighs: 'Thighs',
    calves: 'Lower legs',
    neck: 'Neck',
  },
}

export type Strings = typeof en

const pl: Strings = {
  appName: 'Muscle Quiz',
  startSession: 'Zacznij sesję',
  map: 'Atlas',
  mapHint: 'Dotknij mięśnia, aby zobaczyć nazwę i ćwiczenia',
  due: 'Do powtórki',
  newMuscles: 'Nowe',
  learned: 'Poznane',
  allDone: 'Wszystko powtórzone!',
  allDoneSub: 'Na razie nie ma nic do powtórki. Wróć później.',
  whichMuscle: 'Jaki to mięsień?',
  showAnswer: 'Pokaż odpowiedź',
  exercises: 'Najlepsze ćwiczenia',
  again: 'Nie wiem',
  hard: 'Trudne',
  good: 'Dobrze',
  easy: 'Łatwe',
  refocus: 'Wycentruj',
  xray: 'Prześwietl',
  sessionDone: 'Sesja ukończona',
  sessionDoneSub: 'Dobra robota. Kolejne powtórki są zaplanowane.',
  reviewed: 'Powtórzone',
  backHome: 'Wróć',
  settings: 'Ustawienia',
  language: 'Język',
  theme: 'Motyw',
  dark: 'Ciemny',
  light: 'Jasny',
  backup: 'Kopia zapasowa',
  exportData: 'Eksportuj postęp',
  importData: 'Importuj postęp',
  importOk: 'Postęp zaimportowany',
  importFail: 'Nie udało się zaimportować pliku',
  resetProgress: 'Resetuj postęp',
  resetConfirm: 'Usunąć cały postęp? Tej operacji nie można cofnąć.',
  resetDone: 'Postęp zresetowany',
  cancel: 'Anuluj',
  confirm: 'Usuń',
  about: 'O aplikacji',
  credits:
    'Model 3D: Z-Anatomy (CC BY-SA 4.0), na podstawie BodyParts3D © DBCLS (CC BY-SA 2.1 JP). Model zmodyfikowany (scalony, uproszczony).',
  loadingModel: 'Wczytywanie modelu 3D…',
  modelError: 'Nie udało się wczytać modelu 3D.',
  retry: 'Spróbuj ponownie',
  search: 'Szukaj mięśni…',
  allMuscles: 'Wszystkie mięśnie',
  close: 'Zamknij',
  tier1: 'Kluczowe',
  tier2: 'Ważne',
  tier3: 'Warto znać',
  newBadge: 'Nowy',
  renderer: 'Renderer',
  left: 'zostało',
  progressOf: (a: number, b: number) => `${a} / ${b}`,
  inDays: (d: string) => d,
  groups: {
    chest: 'Klatka piersiowa',
    shoulders: 'Barki',
    back: 'Plecy',
    arms: 'Ramiona',
    forearms: 'Przedramiona',
    core: 'Brzuch i tułów',
    glutes: 'Biodra i pośladki',
    thighs: 'Uda',
    calves: 'Podudzia',
    neck: 'Szyja',
  },
}

export const STRINGS: Record<Lang, Strings> = { en, pl }

export function detectLang(): Lang {
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('pl') ? 'pl' : 'en'
}

/** Human-friendly interval, e.g. "10m", "3d", "2mo". */
export function formatInterval(ms: number, lang: Lang): string {
  const min = Math.max(1, Math.round(ms / 60000))
  if (min < 60) return `${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} h`
  const d = Math.round(h / 24)
  if (d < 31) return lang === 'pl' ? `${d} d` : `${d}d`
  const mo = Math.round(d / 30)
  if (mo < 12) return lang === 'pl' ? `${mo} mies.` : `${mo}mo`
  const y = Math.round((d / 365) * 10) / 10
  return lang === 'pl' ? `${y} r.` : `${y}y`
}
