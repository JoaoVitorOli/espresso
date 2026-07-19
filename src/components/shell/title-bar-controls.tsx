import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'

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

function TitleBarDot({
  color,
  label,
  onClick,
}: {
  color: string
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      onMouseDown={(event) => event.stopPropagation()}
      className={cn(
        'size-3 rounded-full transition-opacity duration-200 hover:opacity-80 active:opacity-60',
        color,
      )}
    />
  )
}

function TitleBarControls() {
  return (
    <div className="flex items-center gap-2">
      <TitleBarDot color="bg-[#ff5f57]" label="Fechar" onClick={close} />
      <TitleBarDot color="bg-[#febc2e]" label="Minimizar" onClick={minimize} />
      <TitleBarDot color="bg-[#28c840]" label="Maximizar" onClick={toggleMaximize} />
    </div>
  )
}

export { TitleBarControls }
