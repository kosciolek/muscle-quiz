import type { Card } from 'ts-fsrs'
import type { Lang } from './i18n'

export interface Settings {
  lang: Lang
  theme: 'dark' | 'light'
}

/** JSON-safe Card (dates as ISO strings). */
export type StoredCard = Omit<Card, 'due' | 'last_review'> & { due: string; last_review?: string }

export interface AppData {
  v: 1
  cards: Record<string, StoredCard>
  settings: Settings
  /** Local date (YYYY-MM-DD) → number of reviews that day. */
  history: Record<string, number>
}

export const STORAGE_KEY = 'muscle-quiz:v1'

export function defaultData(lang: Lang): AppData {
  return { v: 1, cards: {}, settings: { lang, theme: 'dark' }, history: {} }
}

export function toStored(card: Card): StoredCard {
  return { ...card, due: card.due.toISOString(), last_review: card.last_review?.toISOString() }
}

export function fromStored(s: StoredCard): Card {
  return { ...s, due: new Date(s.due), last_review: s.last_review ? new Date(s.last_review) : undefined }
}

export function isAppData(x: unknown): x is AppData {
  if (!x || typeof x !== 'object') return false
  const d = x as Partial<AppData>
  return d.v === 1 && typeof d.cards === 'object' && typeof d.settings === 'object' && typeof d.history === 'object'
}

/** Fill in defaults and drop invalid settings (old saves, imported files). */
export function normalizeData(parsed: AppData, fallbackLang: Lang): AppData {
  const def = defaultData(fallbackLang)
  const s = { ...def.settings, ...parsed.settings }
  return {
    v: 1,
    cards: parsed.cards ?? {},
    settings: {
      lang: s.lang === 'pl' || s.lang === 'en' ? s.lang : def.settings.lang,
      theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : def.settings.theme,
    },
    history: parsed.history ?? {},
  }
}

export function loadData(fallbackLang: Lang, storage: Pick<Storage, 'getItem'> = localStorage): AppData {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (isAppData(parsed)) return normalizeData(parsed, fallbackLang)
    }
  } catch {
    // corrupted storage → start fresh (an export is the backup mechanism)
  }
  return defaultData(fallbackLang)
}

export function saveData(data: AppData, storage: Pick<Storage, 'setItem'> = localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function localDay(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
