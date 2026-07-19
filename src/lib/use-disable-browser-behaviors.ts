import { useEffect } from 'react'

const BLOCKED_KEYS = new Set([
  'Tab',
  'F1',
  'F2',
  'F3',
  'F4',
  'F5',
  'F6',
  'F7',
  'F8',
  'F9',
  'F10',
  'F11',
  'F12',
])

export function useDisableBrowserBehaviors() {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (BLOCKED_KEYS.has(event.key)) event.preventDefault()
    }

    function handleContextMenu(event: MouseEvent) {
      event.preventDefault()
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('contextmenu', handleContextMenu)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('contextmenu', handleContextMenu)
    }
  }, [])
}
