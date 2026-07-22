import { Store } from '@tanstack/react-store'
import { invoke } from '@tauri-apps/api/core'
import type { Session } from '@supabase/supabase-js'

import { supabase } from '@/utils/supabase-client'

export interface AuthState {
  session: Session | null
  loading: boolean
}

export const authStore = new Store<AuthState>({ session: null, loading: true })

function syncSessionToBackend(session: Session | null) {
  invoke('set_supabase_session', {
    accessToken: session?.access_token ?? null,
    userId: session?.user.id ?? null,
  }).catch((error) => {
    console.error('Falha ao repassar sessão do Supabase pro backend', error)
  })
}

supabase.auth.getSession().then(({ data }) => {
  authStore.setState((state) => ({ ...state, session: data.session, loading: false }))
  syncSessionToBackend(data.session)
})

supabase.auth.onAuthStateChange((_event, session) => {
  authStore.setState((state) => ({ ...state, session, loading: false }))
  syncSessionToBackend(session)
})
