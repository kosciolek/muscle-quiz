import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Crosshair, PartyPopper, ScanEye, Sparkles, X } from 'lucide-react'
import { MUSCLE_BY_ID } from '@/data/muscles'
import { formatInterval } from '@/lib/i18n'
import { advanceQueue, buildQueue, GRADES, isNew, newIds, previewIntervals, rate, Rating, type Grade } from '@/lib/srs'
import { cn } from '@/lib/utils'
import { getData, setData, useData, useT } from '@/state/store'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ExerciseList, MuscleHeader } from './MuscleInfo'
import { useViewer } from './ViewerHost'
import { IconButton } from './IconButton'

const GRADE_STYLE: Record<Grade, string> = {
  [Rating.Again]: 'bg-red-500/12 text-red-600 dark:text-red-300 border-red-500/30 hover:bg-red-500/20',
  [Rating.Hard]: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20',
  [Rating.Good]: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20',
  [Rating.Easy]: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30 hover:bg-sky-500/20',
}

export function Session({ extraNew, onExit, onMore }: { extraNew: number; onExit: () => void; onMore: () => void }) {
  const t = useT()
  const data = useData()
  const lang = data.settings.lang
  const { viewer, ready } = useViewer()
  const [queue, setQueue] = useState<string[]>(() => buildQueue(getData(), new Date(), extraNew))
  const [total] = useState(() => queue.length)
  const [done, setDone] = useState(0)
  // Reveal time doubles as the scheduling timestamp, so the fuzzed interval
  // shown on a grade button is exactly the one that gets applied.
  const [revealedAt, setRevealedAt] = useState<Date | null>(null)
  const revealed = revealedAt !== null
  const [xray, setXray] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const id = queue[0]
  const muscle = id ? MUSCLE_BY_ID[id] : undefined
  const cardIsNew = id ? isNew(data, id) : false

  // Highlight + fly to the current muscle.
  useEffect(() => {
    if (!viewer || !ready) return
    viewer.setIdleSpin(false)
    if (!muscle) {
      viewer.setHighlight(null)
      viewer.resetView()
      return
    }
    setXray(!!muscle.deep)
    viewer.setHighlight(muscle.id, { ghost: !!muscle.deep })
    viewer.focus(muscle.id)
  }, [viewer, ready, muscle])

  useEffect(() => {
    if (viewer && muscle) viewer.setGhost(xray)
  }, [xray, viewer, muscle])

  // Keep the muscle centred in the area above the bottom panel.
  useLayoutEffect(() => {
    const el = panelRef.current
    if (!el || !viewer) return
    const ro = new ResizeObserver(() => viewer.setBottomInset(el.offsetHeight))
    ro.observe(el)
    return () => {
      ro.disconnect()
      viewer.setBottomInset(0)
    }
  }, [viewer])

  const intervals = useMemo(() => (id && revealedAt ? previewIntervals(data, id, revealedAt) : null), [data, id, revealedAt])

  const answer = (grade: Grade) => {
    if (!id) return
    const now = revealedAt ?? new Date()
    const res = rate(getData(), id, grade, now)
    setData(res.data)
    setQueue((q) => advanceQueue(q, id, res.card, now))
    setDone((d) => d + 1)
    setRevealedAt(null)
  }

  // Keyboard: space/enter reveals, 1–4 rate (handy on desktop).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!id) return
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault()
        setRevealedAt(new Date())
      } else if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        answer(GRADES[Number(e.key) - 1])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const progress = total ? Math.min(100, (done / Math.max(total, done + queue.length)) * 100) : 100

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col">
      {/* Top bar */}
      <div className="pt-safe pointer-events-auto flex items-center gap-3 px-3">
        <IconButton label={t.backHome} onClick={onExit} data-testid="exit-session">
          <X />
        </IconButton>
        <Progress value={progress} className="flex-1" />
        <span className="min-w-12 text-right text-xs text-muted-foreground tabular-nums" data-testid="session-left">
          {queue.length} {t.left}
        </span>
      </div>

      {/* Floating tools */}
      {muscle && (
        <div className="pointer-events-auto top-tools absolute right-3 flex flex-col gap-2">
          <IconButton label={t.refocus} onClick={() => viewer?.refocus()} data-testid="refocus">
            <Crosshair />
          </IconButton>
          <IconButton label={t.xray} active={xray} onClick={() => setXray((x) => !x)} data-testid="xray">
            <ScanEye />
          </IconButton>
        </div>
      )}

      <div className="flex-1" />

      {/* Bottom panel */}
      <div ref={panelRef} className="pb-safe pointer-events-auto px-3">
        <div className="glass mx-auto max-w-lg rounded-3xl border p-4 shadow-2xl">
          {!muscle ? (
            <div className="animate-rise space-y-4 py-2 text-center" data-testid="session-done">
              <PartyPopper className="mx-auto size-10 text-primary" />
              <div>
                <h2 className="text-xl font-semibold">{t.sessionDone}</h2>
                <p className="text-sm text-muted-foreground">{t.sessionDoneSub}</p>
              </div>
              <p className="text-sm">
                {t.reviewed}: <span className="font-semibold tabular-nums">{done}</span>
              </p>
              <div className="flex gap-2">
                {newIds(data).length > 0 && (
                  <Button variant="outline" className="h-12 flex-1" onClick={onMore}>
                    <Sparkles /> {t.continueLearning}
                  </Button>
                )}
                <Button className="h-12 flex-1" onClick={onExit}>
                  {t.backHome}
                </Button>
              </div>
            </div>
          ) : !revealed ? (
            <div key={`q-${id}-${done}`} className="animate-rise space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-lg font-semibold">{t.whichMuscle}</p>
                {cardIsNew && (
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">{t.newBadge}</span>
                )}
              </div>
              <Button className="h-14 w-full text-base" onClick={() => setRevealedAt(new Date())} data-testid="reveal">
                {t.showAnswer}
              </Button>
            </div>
          ) : (
            <div key={`a-${id}-${done}`} className="animate-rise space-y-4">
              <MuscleHeader muscle={muscle} />
              <ExerciseList muscle={muscle} />
              <div className="grid grid-cols-4 gap-2" data-testid="grades">
                {GRADES.map((g) => (
                  <button
                    key={g}
                    onClick={() => answer(g)}
                    data-testid={`grade-${g}`}
                    className={cn(
                      'flex h-16 flex-col items-center justify-center rounded-2xl border text-sm font-semibold transition active:scale-95',
                      GRADE_STYLE[g],
                    )}
                  >
                    <span>{[t.again, t.hard, t.good, t.easy][g - 1]}</span>
                    <span className="text-[0.7rem] font-normal opacity-80">
                      {intervals ? formatInterval(intervals[g], lang) : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
