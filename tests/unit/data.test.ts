import { describe, expect, it } from 'vitest'
import { EXERCISES } from '@/data/exercises'
import { MUSCLES } from '@/data/muscles'
import { VIEWS } from '@/data/views'
import report from '@/data/model-report.json'
import { STRINGS } from '@/lib/i18n'

describe('muscle data', () => {
  it('has unique ids', () => {
    expect(new Set(MUSCLES.map((m) => m.id)).size).toBe(MUSCLES.length)
  })

  it.each(MUSCLES.map((m) => [m.id, m] as const))('%s is complete', (_id, m) => {
    expect(m.name.en.trim()).not.toBe('')
    expect(m.name.pl.trim()).not.toBe('')
    expect(m.latin.trim()).not.toBe('')
    expect(m.exercises.length).toBeGreaterThanOrEqual(1)
    for (const e of m.exercises) expect(EXERCISES[e], e).toBeDefined()
    expect(VIEWS[m.id], `view for ${m.id}`).toBeDefined()
    expect(STRINGS.en.groups[m.group]).toBeDefined()
  })

  it('every muscle exists in the built 3D model with geometry', () => {
    expect(report.missing).toEqual([])
    for (const m of MUSCLES) {
      const entry = (report.muscles as Record<string, { tris: number }>)[m.id]
      expect(entry?.tris, m.id).toBeGreaterThan(50)
    }
  })

  it('every exercise is used by at least one muscle', () => {
    const used = new Set(MUSCLES.flatMap((m) => m.exercises))
    expect(Object.keys(EXERCISES).filter((e) => !used.has(e as never))).toEqual([])
  })

  it('tiers never increase importance later in the list (array order = importance)', () => {
    const tiers = MUSCLES.map((m) => m.tier)
    expect([...tiers].sort()).toEqual(tiers)
  })
})

describe('i18n', () => {
  it('pl and en have the same keys', () => {
    expect(Object.keys(STRINGS.pl).sort()).toEqual(Object.keys(STRINGS.en).sort())
    expect(Object.keys(STRINGS.pl.groups).sort()).toEqual(Object.keys(STRINGS.en.groups).sort())
  })
})
