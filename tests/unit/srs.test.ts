import { describe, expect, it } from 'vitest'
import { MUSCLES, MUSCLE_RANK } from '@/data/muscles'
import { advanceQueue, buildQueue, dueIds, newRemainingToday, previewIntervals, rate, Rating } from '@/lib/srs'
import { defaultData, type AppData } from '@/lib/storage'

const now = new Date('2026-03-10T10:00:00')
const fresh = (): AppData => defaultData('en')

describe('buildQueue', () => {
  it('introduces new muscles in importance order up to the daily limit', () => {
    const d = fresh()
    const q = buildQueue(d, now)
    expect(q).toEqual(MUSCLES.slice(0, d.settings.newPerDay).map((m) => m.id))
  })

  it('supports extra new cards beyond the limit', () => {
    const d = fresh()
    expect(buildQueue(d, now, 5)).toHaveLength(d.settings.newPerDay + 5)
  })

  it('merges due reviews and new cards sorted by importance', () => {
    let d = fresh()
    // learn a low-priority muscle long ago so it is due now
    const lowId = MUSCLES[MUSCLES.length - 1].id
    d = rate(d, lowId, Rating.Easy, new Date('2026-01-01T10:00:00')).data
    const q = buildQueue(d, now)
    expect(q).toContain(lowId)
    const ranks = q.map((id) => MUSCLE_RANK[id])
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks)
    expect(q[q.length - 1]).toBe(lowId)
  })

  it('counts introduced muscles against today’s new limit', () => {
    let d = fresh()
    d = rate(d, MUSCLES[0].id, Rating.Good, now).data
    d = rate(d, MUSCLES[1].id, Rating.Good, now).data
    expect(newRemainingToday(d, now)).toBe(d.settings.newPerDay - 2)
    // re-rating a non-new card does not count again
    d = rate(d, MUSCLES[0].id, Rating.Good, now).data
    expect(newRemainingToday(d, now)).toBe(d.settings.newPerDay - 2)
    // next day the allowance resets
    expect(newRemainingToday(d, new Date('2026-03-11T10:00:00'))).toBe(d.settings.newPerDay)
  })
})

describe('rate', () => {
  it('schedules Easy further out than Good, Good further than Hard, Hard further than Again', () => {
    const iv = previewIntervals(fresh(), MUSCLES[0].id, now)
    expect(iv[Rating.Again]).toBeLessThan(iv[Rating.Hard])
    expect(iv[Rating.Hard]).toBeLessThan(iv[Rating.Good])
    expect(iv[Rating.Good]).toBeLessThan(iv[Rating.Easy])
  })

  it('persists card + history and does not mutate input', () => {
    const d = fresh()
    const { data, card } = rate(d, MUSCLES[0].id, Rating.Easy, now)
    expect(d.cards).toEqual({})
    expect(data.cards[MUSCLES[0].id].due).toBe(card.due.toISOString())
    expect(Object.values(data.history)).toEqual([1])
    expect(card.due.getTime()).toBeGreaterThan(now.getTime() + 24 * 3600e3)
    expect(dueIds(data, now)).toEqual([])
  })
})

describe('advanceQueue', () => {
  it('re-inserts a card that is due again within the session', () => {
    const d = fresh()
    const q = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
    const { card } = rate(d, MUSCLES[0].id, Rating.Again, now) // 1 minute
    const next = advanceQueue(q, 'a', card, now)
    expect(next[0]).toBe('b')
    expect(next).toContain('a')
    expect(next.indexOf('a')).toBe(3)
  })

  it('drops a card scheduled for another day', () => {
    const { card } = rate(fresh(), MUSCLES[0].id, Rating.Easy, now)
    expect(advanceQueue(['a', 'b'], 'a', card, now)).toEqual(['b'])
  })

  it('keeps re-showing a card alone at the end of the session', () => {
    const { card } = rate(fresh(), MUSCLES[0].id, Rating.Again, now)
    expect(advanceQueue(['a'], 'a', card, now)).toEqual(['a'])
  })
})
