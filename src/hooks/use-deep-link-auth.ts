import { useEffect } from 'react'
import { onOpenUrl } from '@tauri-apps/plugin-deep-link'
import { toast } from 'sonner'

import { completeSignInFromCallbackUrl } from '@/utils/auth'

export function useDeepLinkAuth() {
  useEffect(() => {
    const unlisten = onOpenUrl((urls) => {
      for (const url of urls) {
        completeSignInFromCallbackUrl(url).catch((error) => {
          toast.error('Não foi possível concluir o login', {
            description: String(error),
          })
        })
      }
    })

    return () => {
      unlisten.then((stop) => stop())
    }
  }, [])
}
