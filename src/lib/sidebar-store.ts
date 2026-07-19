import { Store } from '@tanstack/react-store'

const STORAGE_KEY = 'espresso:sidebar-collapsed'

const CONTENT_FADE_MS = 180
const SHAPE_TRANSITION_MS = 420

export type SidebarPhase =
  | 'expanded'
  | 'collapsing-content'
  | 'collapsing-shape'
  | 'collapsed'
  | 'expanding'

function readPersisted(): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(STORAGE_KEY) === 'true'
}

export const sidebarStore = new Store<{ phase: SidebarPhase }>({
  phase: readPersisted() ? 'collapsed' : 'expanded',
})

export function isSidebarShapeExpanded(phase: SidebarPhase): boolean {
  return phase !== 'collapsing-shape' && phase !== 'collapsed'
}

export function isSidebarLayoutCollapsed(phase: SidebarPhase): boolean {
  return phase === 'collapsed'
}

export function isSidebarContentVisible(phase: SidebarPhase): boolean {
  return phase === 'expanded'
}

function advanceIfStillIn(expected: SidebarPhase, next: SidebarPhase) {
  if (sidebarStore.state.phase === expected) {
    sidebarStore.setState(() => ({ phase: next }))
  }
}

export function toggleSidebar() {
  const { phase } = sidebarStore.state

  if (phase === 'expanded') {
    window.localStorage.setItem(STORAGE_KEY, 'true')
    sidebarStore.setState(() => ({ phase: 'collapsing-content' }))
    setTimeout(() => {
      advanceIfStillIn('collapsing-content', 'collapsing-shape')
      setTimeout(() => {
        advanceIfStillIn('collapsing-shape', 'collapsed')
      }, SHAPE_TRANSITION_MS)
    }, CONTENT_FADE_MS)
  } else if (phase === 'collapsed') {
    window.localStorage.setItem(STORAGE_KEY, 'false')
    sidebarStore.setState(() => ({ phase: 'expanding' }))
    setTimeout(() => {
      advanceIfStillIn('expanding', 'expanded')
    }, SHAPE_TRANSITION_MS)
  }
}
