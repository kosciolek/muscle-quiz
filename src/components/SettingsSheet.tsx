import { useRef, useState, type ReactNode } from 'react'
import { Download, Minus, Plus, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { isAppData, localDay, normalizeData } from '@/lib/storage'
import { cn } from '@/lib/utils'
import { getData, resetData, setData, useData, useT } from '@/state/store'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useViewer } from './ViewerHost'

function Segmented<T extends string>({
  value,
  options,
  onChange,
  testId,
}: {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  testId?: string
}) {
  return (
    <div className="inline-flex rounded-xl bg-muted p-1" role="radiogroup" data-testid={testId}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          data-value={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-lg px-3 py-1.5 text-sm font-medium transition',
            value === o.value ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <span className="text-sm">{label}</span>
      {children}
    </div>
  )
}

export function SettingsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT()
  const { settings } = useData()
  const { backend } = useViewer()
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const update = (patch: Partial<typeof settings>) => setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }))

  const exportData = () => {
    const blob = new Blob([JSON.stringify(getData(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `muscle-quiz-${localDay()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const importData = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text())
      if (!isAppData(parsed)) throw new Error('invalid')
      setData(normalizeData(parsed, getData().settings.lang))
      toast.success(t.importOk)
    } catch {
      toast.error(t.importFail)
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto rounded-t-3xl" data-testid="settings">
          <SheetHeader>
            <SheetTitle>{t.settings}</SheetTitle>
          </SheetHeader>
          <div className="pb-safe space-y-3 px-4">
            <Row label={t.language}>
              <Segmented
                testId="lang"
                value={settings.lang}
                onChange={(lang) => update({ lang })}
                options={[
                  { value: 'pl', label: 'Polski' },
                  { value: 'en', label: 'English' },
                ]}
              />
            </Row>
            <Row label={t.theme}>
              <Segmented
                testId="theme"
                value={settings.theme}
                onChange={(theme) => update({ theme })}
                options={[
                  { value: 'dark', label: t.dark },
                  { value: 'light', label: t.light },
                ]}
              />
            </Row>
            <Row label={t.newPerDay}>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon-lg"
                  className="rounded-full"
                  aria-label={`${t.newPerDay} −1`}
                  onClick={() => update({ newPerDay: Math.max(1, settings.newPerDay - 1) })}
                >
                  <Minus />
                </Button>
                <span className="w-6 text-center font-semibold tabular-nums" data-testid="new-per-day">
                  {settings.newPerDay}
                </span>
                <Button
                  variant="outline"
                  size="icon-lg"
                  className="rounded-full"
                  aria-label={`${t.newPerDay} +1`}
                  onClick={() => update({ newPerDay: Math.min(30, settings.newPerDay + 1) })}
                >
                  <Plus />
                </Button>
              </div>
            </Row>

            <Separator />
            <p className="text-[0.7rem] font-semibold tracking-wider text-muted-foreground uppercase">{t.backup}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="h-11" onClick={exportData}>
                <Download /> {t.exportData}
              </Button>
              <Button variant="outline" className="h-11" onClick={() => fileRef.current?.click()}>
                <Upload /> {t.importData}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) importData(f)
                  e.target.value = ''
                }}
              />
            </div>
            <Button variant="destructive" className="h-11 w-full" onClick={() => setConfirmReset(true)}>
              <Trash2 /> {t.resetProgress}
            </Button>

            <Separator />
            <p className="text-[0.7rem] font-semibold tracking-wider text-muted-foreground uppercase">{t.about}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{t.credits}</p>
            <p className="text-xs text-muted-foreground">
              {t.renderer}: <span className="font-medium text-foreground">{backend === 'webgpu' ? 'WebGPU' : backend === 'webgl' ? 'WebGL 2' : '…'}</span>
            </p>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.resetProgress}</DialogTitle>
            <DialogDescription>{t.resetConfirm}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmReset(false)}>
              {t.cancel}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                resetData()
                setConfirmReset(false)
                toast(t.resetDone)
              }}
            >
              {t.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
