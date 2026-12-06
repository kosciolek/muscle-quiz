import { registerSW } from 'virtual:pwa-register'

// New versions are activated only from the Home screen, never mid-session.
let pending: (() => Promise<void>) | null = null
let onHome = false

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    pending = () => updateSW(true)
    if (onHome) applyPendingUpdate()
  },
})

export function applyPendingUpdate() {
  onHome = true
  if (pending) {
    const run = pending
    pending = null
    void run()
  }
}

export function leaveHome() {
  onHome = false
}
