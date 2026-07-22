import { useEffect } from 'react'
import { isTauri } from '@tauri-apps/api/core'
import { relaunch } from '@tauri-apps/plugin-process'
import { check } from '@tauri-apps/plugin-updater'
import { toast } from 'sonner'

async function installUpdate(update: Awaited<ReturnType<typeof check>>) {
  if (!update) return
  try {
    await update.downloadAndInstall()
    await relaunch()
  } catch (error) {
    toast.error('Não foi possível instalar a atualização', { description: String(error) })
  }
}

export function useAppUpdater() {
  useEffect(() => {
    if (!isTauri()) return

    check()
      .then((update) => {
        if (!update) return
        toast('Atualização disponível', {
          description: `Espresso ${update.version} está pronto para instalar.`,
          duration: Infinity,
          action: {
            label: 'Atualizar agora',
            onClick: () => void installUpdate(update),
          },
        })
      })
      .catch((error) => {
        console.error('Verificação de atualização falhou', error)
      })
  }, [])
}
