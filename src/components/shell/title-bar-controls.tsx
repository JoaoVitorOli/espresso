import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { MinusIcon, XIcon, SquareIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

function close() {
  if (isTauri()) void getCurrentWindow().close()
}

function minimize() {
  if (isTauri()) void getCurrentWindow().minimize()
}

function toggleMaximize() {
  if (isTauri()) void getCurrentWindow().toggleMaximize()
}

function TitleBarButton({
  label,
  onClick,
  icon: Icon,
  variant = 'default',
}: {
  label: string
  onClick: () => void
  icon: React.ComponentType<{ className?: string }>
  variant?: 'default' | 'danger'
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors duration-200 active:brightness-90',
        variant === 'danger'
          ? 'hover:bg-destructive hover:text-destructive-foreground'
          : 'hover:bg-accent hover:text-accent-foreground',
      )}
    >
      <Icon className="size-3.5" />
    </button>
  )
}

function TitleBarControls() {
  return (
    <div className="flex items-center gap-0.5 rounded-xl border border-border/40 bg-card/80 p-1 backdrop-blur-md shadow-none">
      <TitleBarButton label="Minimizar" onClick={minimize} icon={MinusIcon} />
      <TitleBarButton
        label="Maximizar"
        onClick={toggleMaximize}
        icon={SquareIcon}
      />
      <TitleBarButton
        label="Fechar"
        onClick={close}
        icon={XIcon}
        variant="danger"
      />
    </div>
  )
}

export { TitleBarControls }
