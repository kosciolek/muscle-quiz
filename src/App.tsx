import { useEffect, useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { Home } from '@/components/Home'
import { MapScreen } from '@/components/MapScreen'
import { Session } from '@/components/Session'
import { SettingsSheet } from '@/components/SettingsSheet'
import { ViewerHost } from '@/components/ViewerHost'
import { useData } from '@/state/store'

type Screen = { name: 'home' } | { name: 'session'; extraNew: number; key: number } | { name: 'map' }

export default function App() {
  const { settings } = useData()
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', settings.theme === 'dark')
    root.lang = settings.lang
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.theme === 'dark' ? '#141011' : '#faf8f5')
  }, [settings.theme, settings.lang])

  const start = (extraNew: number) => setScreen({ name: 'session', extraNew, key: Date.now() })

  return (
    <ViewerHost>
      {screen.name === 'home' && <Home onStart={start} onMap={() => setScreen({ name: 'map' })} onSettings={() => setSettingsOpen(true)} />}
      {screen.name === 'session' && (
        <Session key={screen.key} extraNew={screen.extraNew} onExit={() => setScreen({ name: 'home' })} onMore={() => start(5)} />
      )}
      {screen.name === 'map' && <MapScreen onExit={() => setScreen({ name: 'home' })} />}
      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
      <Toaster position="top-center" />
    </ViewerHost>
  )
}
