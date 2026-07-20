import { Store } from '@tanstack/react-store'

const STORAGE_KEY = 'espresso:settings'

export interface AppSettings {
  /** Maximum width for document content (e.g. '850px', '900px', '1000px', '100%') */
  contentMaxWidth: string
}

const DEFAULT_SETTINGS: AppSettings = {
  contentMaxWidth: '1050px',
}

function readSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    return { ...DEFAULT_SETTINGS, ...parsed }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export const settingsStore = new Store<AppSettings>(readSettings())

export function updateSettings(partial: Partial<AppSettings>) {
  settingsStore.setState((state) => {
    const next = { ...state, ...partial }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    }
    return next
  })
}
