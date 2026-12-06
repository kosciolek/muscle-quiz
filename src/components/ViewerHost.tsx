import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Loader2, RotateCcw } from 'lucide-react'
import modelUrl from '@/assets/models/body.glb?url'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useData, useT } from '@/state/store'
import type { Backend, Viewer } from '@/three/Viewer'

interface ViewerState {
  viewer: Viewer | null
  ready: boolean
  backend: Backend | null
}

const Ctx = createContext<ViewerState>({ viewer: null, ready: false, backend: null })

export const useViewer = () => useContext(Ctx)

/**
 * Keeps a single WebGPU/WebGL canvas alive for the whole app lifetime so that
 * switching screens never re-initialises the renderer or re-parses the model.
 */
export function ViewerHost({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const t = useT()
  const theme = useData().settings.theme
  const [state, setState] = useState<ViewerState>({ viewer: null, ready: false, backend: null })
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let viewer: Viewer | null = null
    let cancelled = false
    setError(null)
    setProgress(0)
    ;(async () => {
      // three.js is code-split: the UI paints before the 3D chunk arrives.
      const { Viewer } = await import('@/three/Viewer')
      if (cancelled || !ref.current) return
      viewer = new Viewer(ref.current)
      const backend = await viewer.init()
      if (cancelled) return
      viewer.setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
      viewer.resetView(true)
      setState({ viewer, ready: false, backend })
      await viewer.load(modelUrl, setProgress)
      if (cancelled) return
      setState({ viewer, ready: true, backend })
      if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __viewer: Viewer }).__viewer = viewer
    })().catch((e) => {
      console.error(e)
      if (!cancelled) setError(String(e?.message ?? e))
    })
    return () => {
      cancelled = true
      viewer?.dispose()
    }
  }, [attempt])

  useEffect(() => {
    state.viewer?.setTheme(theme)
  }, [theme, state.viewer])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  return (
    <Ctx.Provider value={state}>
      <div className="scene-bg fixed inset-0">
        <div ref={ref} className="absolute inset-0" data-testid="viewer" data-ready={state.ready} data-backend={state.backend ?? ''} />
        {!state.ready && (
          <div className="pointer-events-none absolute inset-x-0 top-[38%] flex flex-col items-center gap-3 text-sm text-muted-foreground">
            {error ? (
              <div className="pointer-events-auto flex flex-col items-center gap-3">
                <p>{t.modelError}</p>
                <Button variant="outline" onClick={retry}>
                  <RotateCcw /> {t.retry}
                </Button>
              </div>
            ) : (
              <>
                <Loader2 className="size-6 animate-spin text-primary" />
                <span>{t.loadingModel}</span>
                <Progress value={Math.round(progress * 100)} className="w-40" />
              </>
            )}
          </div>
        )}
      </div>
      {children}
    </Ctx.Provider>
  )
}
