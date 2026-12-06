import { describe, expect, it } from 'vitest'
import { MUSCLES } from '@/data/muscles'
import { rate, Rating, getCard } from '@/lib/srs'
import { defaultData, loadData, saveData, STORAGE_KEY, streak } from '@/lib/storage'

function memStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }
}

describe('storage', () => {
  it('round-trips cards with dates intact', () => {
    const s = memStorage()
    const now = new Date('2026-03-10T10:00:00')
    const { data } = rate(defaultData('pl'), MUSCLES[0].id, Rating.Good, now)
    saveData(data, s)
    const loaded = loadData('en', s)
    expect(loaded.settings.lang).toBe('pl')
    const card = getCard(loaded, MUSCLES[0].id)
    expect(card.due).toBeInstanceOf(Date)
    expect(card.last_review?.getTime()).toBe(now.getTime())
  })

  it('falls back to defaults on corrupted storage', () => {
    const s = memStorage()
    s.setItem(STORAGE_KEY, '{nope')
    expect(loadData('en', s)).toEqual(defaultData('en'))
  })

  it('fills in new settings keys for old saves', () => {
    const s = memStorage()
    const d = defaultData('en') as unknown as Record<string, unknown>
    s.setItem(STORAGE_KEY, JSON.stringify({ ...d, settings: { lang: 'pl' }, introduced: undefined }))
    const loaded = loadData('en', s)
    expect(loaded.settings).toEqual({ lang: 'pl', theme: 'dark', newPerDay: 6 })
    expect(loaded.introduced).toEqual({})
  })
})

describe('streak', () => {
  const now = new Date('2026-03-10T12:00:00')
  it('counts consecutive days including today', () => {
    expect(streak({ '2026-03-10': 3, '2026-03-09': 1, '2026-03-08': 2, '2026-03-06': 1 }, now)).toBe(3)
  })
  it('still counts when today is not trained yet', () => {
    expect(streak({ '2026-03-09': 1, '2026-03-08': 2 }, now)).toBe(2)
  })
  it('is zero after a missed day', () => {
    expect(streak({ '2026-03-07': 1 }, now)).toBe(0)
  })
})
