import { open } from '@tauri-apps/plugin-shell'

import { supabase } from '@/utils/supabase-client'

const AUTH_CALLBACK_URL = 'espresso://auth/callback'

export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: AUTH_CALLBACK_URL,
      skipBrowserRedirect: true,
    },
  })

  if (error) throw error
  await open(data.url)
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function completeSignInFromCallbackUrl(url: string) {
  if (!url.startsWith(AUTH_CALLBACK_URL)) return

  const code = new URL(url).searchParams.get('code')
  if (!code) throw new Error(`URL de callback sem parâmetro "code": ${url}`)

  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) throw error
}
