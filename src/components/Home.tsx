import { useEffect, useReducer, type ReactNode } from 'react'
import { applyPendingUpdate, leaveHome } from '@/lib/pwa'
import { BookOpen, Play, Settings2 } from 'lucide-react'
import { MUSCLES } from '@/data/muscles'
import { dueIds, learnedCount, newIds } from '@/lib/srs'
import { useData, useT } from '@/state/store'
import { Button } from '@/components/ui/button'
import { useViewer } from './ViewerHost'
import { IconButton } from './IconButton'

function Stat({ label, value, accent, testId }: { label: string; value: ReactNode; accent?: boolean; testId?: string }) {
  return (
    <div className="tile flex flex-col rounded-2xl border px-3 py-2.5">
      <span className={accent ? 'text-2xl font-semibold text-primary tabular-nums' : 'text-2xl font-semibold tabular-nums'} data-testid={testId}>
        {value}
      </span>
      <span className="text-[0.7rem] leading-tight text-muted-foreground">{label}</span>
    </div>
  )
}

export function Home({
  onStart,
  onMap,
  onSettings,
}: {
  onStart: () => void
  onMap: () => void
  onSettings: () => void
}) {
  const t = useT()
  const data = useData()
  const { viewer, ready } = useViewer()
  const [, refresh] = useReducer((x: number) => x + 1, 0)

  // Due counts depend on the clock: recompute when the app is resumed and every minute.
  useEffect(() => {
    applyPendingUpdate() // safe moment to activate a new app version
    const onVis = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', refresh)
    const iv = setInterval(refresh, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', refresh)
      clearInterval(iv)
      leaveHome()
    }
  }, [])

  useEffect(() => {
    if (!viewer || !ready) return
    viewer.setHighlight(null)
    viewer.setBottomInset(0)
    viewer.resetView()
    viewer.setIdleSpin(true)
    return () => viewer.setIdleSpin(false)
  }, [viewer, ready])

  const due = dueIds(data).length
  const unseen = newIds(data).length
  const queueLen = due + unseen

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col">
      <header className="pt-safe pointer-events-auto flex justify-end px-4">
        <IconButton label={t.settings} onClick={onSettings} data-testid="open-settings">
          <Settings2 />
        </IconButton>
      </header>

      <div className="flex-1" />

      <div className="pb-safe pointer-events-auto mx-auto w-full max-w-lg space-y-3 px-4">
        <div className="grid grid-cols-3 gap-2">
          <Stat label={t.due} value={due} accent={due > 0} testId="stat-due" />
          <Stat label={t.newMuscles} value={unseen} testId="stat-new" />
          <Stat label={t.learned} value={`${learnedCount(data)}/${MUSCLES.length}`} testId="stat-learned" />
        </div>

        {queueLen > 0 ? (
          <Button className="h-14 w-full rounded-2xl text-base shadow-lg shadow-primary/20" onClick={onStart} data-testid="start">
            <Play className="fill-current" /> {t.startSession}
            <span className="ml-1 rounded-full bg-primary-foreground/15 px-2 py-0.5 text-xs tabular-nums">{queueLen}</span>
          </Button>
        ) : (
          <div className="glass space-y-2 rounded-2xl border p-3 text-center">
            <p className="font-semibold">{t.allDone}</p>
            <p className="text-xs text-muted-foreground">{t.allDoneSub}</p>
          </div>
        )}

        <Button variant="outline" className="glass h-12 w-full rounded-2xl text-base" onClick={onMap} data-testid="open-map">
          <BookOpen /> {t.map}
        </Button>
      </div>
    </div>
  )
}
