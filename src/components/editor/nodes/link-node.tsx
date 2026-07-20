import { open as openShell } from '@tauri-apps/plugin-shell'
import type { TElement } from 'platejs'
import type { PlateElementProps } from 'platejs/react'
import { PlateElement } from 'platejs/react'

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

type TLinkElement = TElement & { url?: string }

async function openExternalUrl(url: string) {
  if (!url || url === '#') return

  const formattedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`

  try {
    await openShell(formattedUrl)
  } catch (err) {
    console.warn('Fallback to window.open:', err)
    window.open(formattedUrl, '_blank', 'noopener,noreferrer')
  }
}

function LinkElement(props: PlateElementProps<TLinkElement>) {
  const url = props.element.url ?? '#'

  function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    void openExternalUrl(url)
  }

  return (
    <PlateElement {...props} as="span" className="inline">
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>
          <a
            href={url}
            onClick={handleClick}
            className="text-primary font-medium underline underline-offset-4 transition-opacity duration-150 hover:opacity-80 cursor-pointer"
          >
            {props.children}
          </a>
        </TooltipTrigger>
        <TooltipContent side="bottom" align="start">
          <span className="flex items-center gap-1">
            <span>Abrir link no navegador:</span>
            <span className="font-mono text-primary font-medium">{url}</span>
          </span>
        </TooltipContent>
      </Tooltip>
    </PlateElement>
  )
}

export { LinkElement }
