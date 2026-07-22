import { Store } from '@tanstack/react-store'

const STORAGE_KEY = 'espresso:settings'

export type ContentWidthPresetId =
  | 'pequeno'
  | 'leitura'
  | 'medio'
  | 'grande'
  | 'extragrande'
  | 'maxima'

export interface ContentWidthPreset {
  id: ContentWidthPresetId
  label: string
  description: string
  value: string
}

export const CONTENT_WIDTH_PRESETS: ContentWidthPreset[] = [
  {
    id: 'pequeno',
    label: 'Pequeno',
    description: 'Ultra focado',
    value: '680px',
  },
  {
    id: 'leitura',
    label: 'Leitura',
    description: 'Ideal para texto',
    value: '820px',
  },
  {
    id: 'medio',
    label: 'Médio',
    description: 'Padrão recomendado',
    value: '1050px',
  },
  {
    id: 'grande',
    label: 'Grande',
    description: 'Mais espaço lateral',
    value: '1280px',
  },
  {
    id: 'extragrande',
    label: 'Extra Grande',
    description: 'Amplo para tabelas',
    value: '1440px',
  },
  {
    id: 'maxima',
    label: 'Largura máxima',
    description: '100% da tela',
    value: '100%',
  },
]

export interface AppSettings {
  contentWidthPreset: ContentWidthPresetId
  contentMaxWidth: string
}

const DEFAULT_SETTINGS: AppSettings = {
  contentWidthPreset: 'medio',
  contentMaxWidth: '1050px',
}

function readSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    // Se o valor salvo não corresponder a um id válido, usar o padrão
    if (
      parsed.contentWidthPreset &&
      !CONTENT_WIDTH_PRESETS.some((p) => p.id === parsed.contentWidthPreset)
    ) {
      return DEFAULT_SETTINGS
    }
    return { ...DEFAULT_SETTINGS, ...parsed }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export const settingsStore = new Store<AppSettings>(readSettings())

export function getPresetIndex(presetId: ContentWidthPresetId): number {
  const index = CONTENT_WIDTH_PRESETS.findIndex((p) => p.id === presetId)
  return index >= 0 ? index : 2
}

export function setContentWidthStep(stepIndex: number) {
  const clamped = Math.max(0, Math.min(CONTENT_WIDTH_PRESETS.length - 1, stepIndex))
  const preset = CONTENT_WIDTH_PRESETS[clamped]
  if (!preset) return

  updateSettings({
    contentWidthPreset: preset.id,
    contentMaxWidth: preset.value,
  })
}

export function setContentWidthPreset(presetId: ContentWidthPresetId) {
  const preset = CONTENT_WIDTH_PRESETS.find((p) => p.id === presetId)
  if (!preset) return

  updateSettings({
    contentWidthPreset: preset.id,
    contentMaxWidth: preset.value,
  })
}

export function updateSettings(partial: Partial<AppSettings>) {
  settingsStore.setState((state) => {
    const next = { ...state, ...partial }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    }
    return next
  })
}
