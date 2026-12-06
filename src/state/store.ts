import { useSyncExternalStore } from 'react'
import { detectLang, STRINGS } from '@/lib/i18n'
import { defaultData, loadData, saveData, type AppData } from '@/lib/storage'

let data: AppData = loadData(detectLang())
const listeners = new Set<() => void>()

export function getData() {
  return data
}

export function setData(next: AppData | ((d: AppData) => AppData)) {
  data = typeof next === 'function' ? next(data) : next
  try {
    saveData(data)
  } catch {
    // storage full / disabled: keep working in memory
  }
  listeners.forEach((l) => l())
}

export function resetData() {
  setData({ ...defaultData(data.settings.lang), settings: data.settings })
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useData() {
  return useSyncExternalStore(subscribe, getData)
}

export function useT() {
  const d = useData()
  return STRINGS[d.settings.lang]
}
