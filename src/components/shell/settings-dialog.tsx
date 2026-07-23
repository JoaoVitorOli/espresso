import { useEffect, useState } from 'react'
import { useStore } from '@tanstack/react-store'
import { getVersion } from '@tauri-apps/api/app'
import { isTauri } from '@tauri-apps/api/core'
import { open as openShell } from '@tauri-apps/plugin-shell'
import { CheckIcon, LayoutIcon, LogOutIcon, RefreshCwIcon, TrashIcon, UserIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  CONTENT_WIDTH_PRESETS,
  setContentWidthPreset,
  settingsStore,
} from '@/stores/settings-store'
import { authStore } from '@/stores/auth-store'
import { signInWithGoogle, signOut } from '@/utils/auth'
import { cleanupUnusedAttachments } from '@/utils/attachments'
import { runSync } from '@/utils/sync'
import { cn } from '@/lib/utils'

import { LogoutConfirmDialog } from './logout-confirm-dialog'

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.26v3.15C3.24 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.26C.46 8.23 0 10.06 0 12s.46 3.77 1.26 5.39l4.02-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.24 2.7 1.26 6.61l4.02 3.15c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  )
}

function SettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const currentPresetId = useStore(
    settingsStore,
    (state) => state.contentWidthPreset,
  )
  const [cleaningUp, setCleaningUp] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [version, setVersion] = useState<string | null>(null)
  const session = useStore(authStore, (state) => state.session)

  useEffect(() => {
    if (!isTauri()) return
    getVersion().then(setVersion).catch(() => {})
  }, [])

  function handleOpenGithub() {
    void openShell('https://github.com/JoaoVitorOli')
  }

  async function handleGoogleLogin() {
    setSigningIn(true)
    try {
      await signInWithGoogle()
    } catch (error) {
      toast.error('Não foi possível iniciar o login', { description: String(error) })
    } finally {
      setSigningIn(false)
    }
  }

  async function handleLogout() {
    try {
      await signOut()
    } catch (error) {
      toast.error('Não foi possível sair da conta', { description: String(error) })
    }
  }

  async function handleSync() {
    setSyncing(true)
    try {
      const summary = await runSync()
      const total = summary.pushed + summary.pulled + summary.conflicts + summary.deleted
      if (total === 0) {
        toast.success('Tudo sincronizado', { description: 'Nenhuma mudança pendente.' })
      } else {
        toast.success('Sincronização concluída', {
          description: `${summary.pushed} enviada(s), ${summary.pulled} recebida(s), ${summary.deleted} apagada(s), ${summary.conflicts} conflito(s).`,
        })
      }
    } catch (error) {
      toast.error('Não foi possível sincronizar', { description: String(error) })
    } finally {
      setSyncing(false)
    }
  }

  async function handleCleanupAttachments() {
    setCleaningUp(true)
    try {
      const report = await cleanupUnusedAttachments()
      console.log('cleanup_unused_attachments report', report)

      if (report.failed.length > 0) {
        toast.error(
          `${report.failed.length} falha(s) ao apagar`,
          {
            description: report.failed
              .map(([key, error]) => `${key}: ${error}`)
              .join('\n'),
          },
        )
      } else if (report.deleted.length === 0) {
        toast.success('Nenhum anexo órfão encontrado', {
          description: `${report.scanned} arquivo(s) no bucket, ${report.referenced} referenciado(s).`,
        })
      } else {
        toast.success(
          `${report.deleted.length} ${report.deleted.length === 1 ? 'anexo removido' : 'anexos removidos'}`,
          {
            description: `${report.scanned} arquivo(s) no bucket, ${report.referenced} referenciado(s).`,
          },
        )
      }
    } catch (error) {
      toast.error('Não foi possível limpar os anexos', { description: String(error) })
    } finally {
      setCleaningUp(false)
    }
  }

  function handleSelectPreset(presetId: (typeof CONTENT_WIDTH_PRESETS)[number]['id']) {
    setContentWidthPreset(presetId)
    const preset = CONTENT_WIDTH_PRESETS.find((p) => p.id === presetId)
    if (preset) {
      toast.success(`Largura do conteúdo: ${preset.value}`, {
        description: `Limite definido para ${preset.value}`,
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[620px] max-w-[620px] gap-7 p-8 rounded-2xl border-border/60 bg-popover text-popover-foreground shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-headline-md font-semibold text-foreground">
            Configurações
          </DialogTitle>
          <DialogDescription className="text-body-md text-muted-foreground">
            Gerencie sua conta e preferências de exibição do aplicativo.
          </DialogDescription>
        </DialogHeader>

        {/* Seção de Conta / Login */}
        <div className="flex flex-col gap-4 rounded-lg border border-border/60 bg-surface-container-low/70 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex size-11 items-center justify-center overflow-hidden rounded-full bg-secondary-container text-muted-foreground">
              {session?.user.user_metadata.avatar_url ? (
                <img
                  src={session.user.user_metadata.avatar_url}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <UserIcon className="size-5.5" />
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-body-lg font-semibold text-foreground">
                {session
                  ? session.user.user_metadata.full_name ?? session.user.email
                  : 'Conta de Usuário'}
              </span>
              <span className="text-body-md text-muted-foreground">
                {session
                  ? session.user.email
                  : 'Conecte-se para sincronizar seus documentos e preferências'}
              </span>
            </div>
          </div>

          {session ? (
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                disabled={syncing}
                onClick={handleSync}
                className="w-full rounded-full py-2.5 justify-center gap-2.5 border-border/80 bg-background font-medium text-foreground transition-all duration-200 hover:bg-accent hover:text-accent-foreground active:scale-[0.97]"
              >
                <RefreshCwIcon className={cn('size-4', syncing && 'animate-spin')} />
                {syncing ? 'Sincronizando…' : 'Sincronizar agora'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setLogoutConfirmOpen(true)}
                className="w-full rounded-full py-2.5 justify-center gap-3 border-border/80 bg-background font-medium text-foreground transition-all duration-200 hover:bg-accent hover:text-accent-foreground active:scale-[0.97]"
              >
                <LogOutIcon className="size-4" />
                Sair da conta
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={signingIn}
              onClick={handleGoogleLogin}
              className="w-full rounded-full py-2.5 justify-center gap-3 border-border/80 bg-background font-medium text-foreground transition-all duration-200 hover:bg-accent hover:text-accent-foreground active:scale-[0.97]"
            >
              <GoogleIcon className="size-4" />
              {signingIn ? 'Abrindo navegador…' : 'Fazer login com o Google'}
            </Button>
          )}
        </div>

        {/* Seção de Largura do Conteúdo com Opções em Pixels */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <LayoutIcon className="size-4 text-muted-foreground" />
            <h3 className="text-label-md font-semibold text-foreground">
              Largura do Conteúdo
            </h3>
          </div>
          <p className="text-body-md text-muted-foreground">
            Escolha o limite de largura para a exibição dos textos na tela.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {CONTENT_WIDTH_PRESETS.map((preset) => {
              const isSelected = currentPresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={cn(
                    'flex items-center gap-2 rounded-full px-4 py-2.5 text-label-md font-medium transition-all duration-200 active:scale-[0.97]',
                    isSelected
                      ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                      : 'border border-border/60 bg-surface-container-low text-muted-foreground hover:border-border hover:bg-accent hover:text-accent-foreground',
                  )}
                >
                  <span>{preset.value}</span>
                  {isSelected && (
                    <CheckIcon className="size-3.5 shrink-0 text-primary-foreground" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Seção de Armazenamento */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <TrashIcon className="size-4 text-muted-foreground" />
            <h3 className="text-label-md font-semibold text-foreground">
              Armazenamento
            </h3>
          </div>
          <p className="text-body-md text-muted-foreground">
            Remove do R2 os anexos (imagens, vídeos, áudios, arquivos) que não estão mais
            usados em nenhuma página.
          </p>

          <Button
            type="button"
            variant="outline"
            disabled={cleaningUp}
            onClick={handleCleanupAttachments}
            className="w-fit rounded-full py-2.5 gap-2.5 border-border/80 bg-background font-medium text-foreground transition-all duration-200 hover:bg-accent hover:text-accent-foreground active:scale-[0.97]"
          >
            <TrashIcon className="size-4" />
            {cleaningUp ? 'Limpando…' : 'Limpar anexos não usados'}
          </Button>
        </div>

        <p className="text-center text-label-sm text-muted-foreground">
          {version ? `Espresso v${version}` : 'Espresso'} — desenvolvido por{' '}
          <button
            type="button"
            onClick={handleOpenGithub}
            className="underline underline-offset-2 hover:text-foreground"
          >
            João Vitor
          </button>
        </p>
      </DialogContent>

      <LogoutConfirmDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        onConfirm={handleLogout}
      />
    </Dialog>
  )
}

export { SettingsDialog }
