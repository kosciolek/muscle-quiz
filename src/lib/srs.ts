import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs'
import { MUSCLES, MUSCLE_BY_ID } from '@/data/muscles'
import { fromStored, localDay, toStored, type AppData } from './storage'

export { Rating, State }
export type { Grade }

export const scheduler = fsrs(generatorParameters({ enable_fuzz: true, enable_short_term: true }))

export const GRADES: Grade[] = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]

/** If a card comes due again within this window it is re-shown in the same session. */
export const IN_SESSION_WINDOW_MS = 20 * 60 * 1000

export function getCard(data: AppData, id: string): Card {
  const s = data.cards[id]
  return s ? fromStored(s) : createEmptyCard(new Date())
}

export function isNew(data: AppData, id: string) {
  const s = data.cards[id]
  return !s || s.state === State.New
}

export function dueIds(data: AppData, now = new Date()): string[] {
  return MUSCLES.filter((m) => !isNew(data, m.id) && new Date(data.cards[m.id].due) <= now).map((m) => m.id)
}

/** Muscle ids never reviewed yet. */
export function newIds(data: AppData): string[] {
  return MUSCLES.filter((m) => isNew(data, m.id)).map((m) => m.id)
}

/**
 * Builds a session queue: every due review and every unseen muscle, ordered by
 * priority tier (essential → important → good to know). Within a tier the
 * order is shuffled, so the user can stop at any point and will always have
 * covered the most important muscles first.
 */
export function buildQueue(data: AppData, now = new Date(), random: () => number = Math.random): string[] {
  const ids = [...dueIds(data, now), ...newIds(data)]
  const key = new Map(ids.map((id) => [id, random()]))
  return ids.sort((a, b) => MUSCLE_BY_ID[a].tier - MUSCLE_BY_ID[b].tier || key.get(a)! - key.get(b)!)
}

export function previewIntervals(data: AppData, id: string, now = new Date()): Record<Grade, number> {
  const log = scheduler.repeat(getCard(data, id), now)
  return Object.fromEntries(GRADES.map((g) => [g, log[g].card.due.getTime() - now.getTime()])) as Record<Grade, number>
}

/** Pure: returns the updated data and the new card. */
export function rate(data: AppData, id: string, grade: Grade, now = new Date()): { data: AppData; card: Card } {
  const { card } = scheduler.next(getCard(data, id), now, grade)
  const day = localDay(now)
  return {
    card,
    data: {
      ...data,
      cards: { ...data.cards, [id]: toStored(card) },
      history: { ...data.history, [day]: (data.history[day] ?? 0) + 1 },
    },
  }
}

/**
 * After rating the head of the queue: drop it, and if the card is due again
 * soon (learning steps), re-insert it a few positions later.
 */
export function advanceQueue(queue: string[], id: string, card: Card, now = new Date()): string[] {
  const rest = queue.filter((q) => q !== id)
  if (card.due.getTime() - now.getTime() <= IN_SESSION_WINDOW_MS) {
    // Space it out: shorter steps come back sooner.
    const gap = card.due.getTime() - now.getTime() <= 2 * 60 * 1000 ? 3 : 6
    const pos = Math.min(rest.length, gap)
    rest.splice(pos, 0, id)
  }
  return rest
}

export function learnedCount(data: AppData) {
  return Object.values(data.cards).filter((c) => c.state === State.Review).length
}

export function seenCount(data: AppData) {
  return Object.values(data.cards).filter((c) => c.state !== State.New).length
}
