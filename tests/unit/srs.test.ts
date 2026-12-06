import { describe, expect, it } from 'vitest'
import { MUSCLES, MUSCLE_BY_ID } from '@/data/muscles'
import { advanceQueue, buildQueue, dueIds, previewIntervals, rate, Rating } from '@/lib/srs'
import { defaultData, type AppData } from '@/lib/storage'

const now = new Date('2026-03-10T10:00:00')
const fresh = (): AppData => defaultData('en')

describe('buildQueue', () => {
  const tierOf = (id: string) => MUSCLE_BY_ID[id].tier

  it('includes every unseen muscle, ordered by tier', () => {
    const q = buildQueue(fresh(), now)
    expect([...q].sort()).toEqual(MUSCLES.map((m) => m.id).sort())
    const tiers = q.map(tierOf)
    expect([...tiers].sort()).toEqual(tiers)
  })

  it('shuffles within a tier', () => {
    const a = buildQueue(fresh(), now, mulberry(1))
    const b = buildQueue(fresh(), now, mulberry(2))
    expect(a).not.toEqual(b)
    expect(a.map(tierOf)).toEqual(b.map(tierOf))
  })

  it('merges due reviews with new muscles by tier and skips not-yet-due ones', () => {
    let d = fresh()
    const low = MUSCLES.find((m) => m.tier === 3)!.id
    const top = MUSCLES.find((m) => m.tier === 1)!.id
    d = rate(d, low, Rating.Easy, new Date('2026-01-01T10:00:00')).data // due long ago
    d = rate(d, top, Rating.Easy, now).data // scheduled days ahead
    const q = buildQueue(d, now)
    expect(q).toContain(low)
    expect(q).not.toContain(top)
    expect(tierOf(q[q.length - 1])).toBe(3)
    const tiers = q.map(tierOf)
    expect([...tiers].sort()).toEqual(tiers)
  })
})

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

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
