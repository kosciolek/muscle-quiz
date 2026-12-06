import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Crosshair, List, ScanEye, Search, X } from 'lucide-react'
import { MUSCLES, MUSCLE_BY_ID, type MuscleGroup } from '@/data/muscles'
import { useData, useT } from '@/state/store'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ExerciseList, MuscleHeader } from './MuscleInfo'
import { useViewer } from './ViewerHost'
import { IconButton } from './IconButton'

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')

export function MapScreen({ onExit }: { onExit: () => void }) {
  const t = useT()
  const lang = useData().settings.lang
  const { viewer, ready } = useViewer()
  const [selected, setSelected] = useState<string | null>(null)
  const [xray, setXray] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [query, setQuery] = useState('')
  const panelRef = useRef<HTMLDivElement>(null)
  const muscle = selected ? MUSCLE_BY_ID[selected] : undefined

  useEffect(() => {
    if (!viewer || !ready) return
    viewer.setIdleSpin(false)
    viewer.setHighlight(null)
    viewer.resetView()
    viewer.onPick((id) => {
      viewer.clearFocus() // don't fly back to a muscle picked earlier from the list
      setSelected(id)
    })
    return () => {
      viewer.onPick(() => {})
      viewer.setHighlight(null)
    }
  }, [viewer, ready])

  useEffect(() => {
    if (!viewer || !ready) return
    viewer.setHighlight(selected, { ghost: xray })
  }, [viewer, ready, selected, xray])

  useLayoutEffect(() => {
    const el = panelRef.current
    if (!viewer) return
    if (!el) {
      viewer.setBottomInset(0)
      return
    }
    const ro = new ResizeObserver(() => viewer.setBottomInset(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [viewer, muscle])

  useEffect(() => () => viewer?.setBottomInset(0), [viewer])

  const pickFromList = (id: string) => {
    setListOpen(false)
    setSelected(id)
    setXray(!!MUSCLE_BY_ID[id].deep)
    viewer?.focus(id)
  }

  const groups = useMemo(() => {
    const q = normalize(query.trim())
    const out = new Map<MuscleGroup, typeof MUSCLES>()
    for (const m of MUSCLES) {
      const hay = normalize([m.name.en, m.name.pl, m.latin, m.nick?.en ?? '', m.nick?.pl ?? ''].join(' '))
      if (q && !hay.includes(q)) continue
      if (!out.has(m.group)) out.set(m.group, [])
      out.get(m.group)!.push(m)
    }
    return [...out.entries()]
  }, [query])

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col">
      <div className="pt-safe pointer-events-auto flex items-center gap-2 px-3">
        <IconButton label={t.backHome} onClick={onExit} data-testid="exit-map">
          <ArrowLeft />
        </IconButton>
        <button
          className="glass flex h-11 flex-1 items-center gap-2 rounded-full border px-4 text-sm text-muted-foreground shadow-lg"
          onClick={() => setListOpen(true)}
          data-testid="open-list"
        >
          <Search className="size-4" /> {t.search}
        </button>
        <IconButton label={t.allMuscles} onClick={() => setListOpen(true)}>
          <List />
        </IconButton>
      </div>

      <div className="pointer-events-auto top-tools absolute right-3 flex flex-col gap-2">
        {muscle && (
          <IconButton label={t.refocus} onClick={() => viewer?.focus(muscle.id)} data-testid="refocus">
            <Crosshair />
          </IconButton>
        )}
        <IconButton label={t.xray} active={xray} onClick={() => setXray((x) => !x)} data-testid="xray">
          <ScanEye />
        </IconButton>
      </div>

      <div className="flex-1" />

      {muscle ? (
        <div ref={panelRef} className="pb-safe pointer-events-auto px-3">
          <div key={muscle.id} className="glass animate-rise relative mx-auto max-w-lg space-y-4 rounded-3xl border p-4 shadow-2xl" data-testid="map-panel">
            <button
              className="absolute top-3 right-3 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              onClick={() => setSelected(null)}
              aria-label={t.close}
            >
              <X className="size-4" />
            </button>
            <MuscleHeader muscle={muscle} />
            <ExerciseList muscle={muscle} />
          </div>
        </div>
      ) : (
        <p className="pb-safe px-6 text-center text-sm text-muted-foreground drop-shadow">{t.mapHint}</p>
      )}

      <Sheet open={listOpen} onOpenChange={setListOpen}>
        <SheetContent side="bottom" className="pointer-events-auto max-h-[85dvh] rounded-t-3xl">
          <SheetHeader className="pb-0">
            <SheetTitle>{t.allMuscles}</SheetTitle>
          </SheetHeader>
          <div className="px-4">
            <Input
              autoFocus={false}
              placeholder={t.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 rounded-xl"
              data-testid="search"
            />
          </div>
          <div className="pb-safe overflow-y-auto px-4">
            {groups.map(([g, list]) => (
              <section key={g} className="mb-3">
                <h3 className="sticky top-0 bg-popover py-1.5 text-[0.7rem] font-semibold tracking-wider text-muted-foreground uppercase">
                  {t.groups[g]}
                </h3>
                <ul>
                  {list.map((m) => (
                    <li key={m.id}>
                      <button
                        className="flex w-full flex-col items-start rounded-xl px-3 py-2 text-left hover:bg-muted active:bg-muted"
                        onClick={() => pickFromList(m.id)}
                        data-testid={`list-${m.id}`}
                      >
                        <span className="text-sm font-medium">{m.name[lang]}</span>
                        <span className="text-xs text-muted-foreground italic">{m.latin}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
