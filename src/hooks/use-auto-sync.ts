import { useEffect, useRef } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'

import { authStore } from '@/stores/auth-store'
import { runSync, shouldAutoSync } from '@/utils/sync'

const PAGE_SWITCH_DEBOUNCE_MS = 2000
const PERIODIC_SYNC_INTERVAL_MS = 10 * 60 * 1000

function triggerSync() {
  runSync().catch((error) => {
    console.error('Sincronização em segundo plano falhou', error)
  })
}

export function useAutoSync() {
  const session = useStore(authStore, (state) => state.session)
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const sessionRef = useRef(session)
  sessionRef.current = session

  useEffect(() => {
    const interval = setInterval(() => {
      if (shouldAutoSync(sessionRef.current, navigator.onLine)) triggerSync()
    }, PERIODIC_SYNC_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!shouldAutoSync(session, navigator.onLine)) return
    const timeout = setTimeout(triggerSync, PAGE_SWITCH_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [pathname, session])

  useEffect(() => {
    if (!isTauri()) return

    let unlisten: (() => void) | undefined
    let cancelled = false
    const win = getCurrentWindow()

    win
      .onCloseRequested(async (event) => {
        event.preventDefault()
        try {
          if (shouldAutoSync(sessionRef.current, navigator.onLine)) {
            await runSync()
          }
        } catch (error) {
          console.error('Sincronização antes de fechar o app falhou', error)
        } finally {
          await win.destroy()
        }
      })
      .then((stop) => {
        if (cancelled) stop()
        else unlisten = stop
      })

    return () => {
      cancelled = true
      unlisten?.()
    }
  }, [])
}
