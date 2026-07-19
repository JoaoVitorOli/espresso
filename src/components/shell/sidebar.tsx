import { PlusIcon, SearchIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { mockPageTree } from '@/lib/mock-pages'

import { PageTree } from './page-tree'
import { TitleBarControls } from './title-bar-controls'

function Sidebar() {
  return (
    <aside className="flex h-full w-sidebar-width shrink-0 flex-col rounded-lg bg-card shadow-[0_24px_60px_0_rgba(0,0,0,0.35)]">
      <div
        data-tauri-drag-region
        className="flex items-center justify-between px-5 pt-5 pb-4"
      >
        <TitleBarControls />
        <div className="flex items-center gap-2">
          <Tooltip delayDuration={500}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Buscar"
                onMouseDown={(event) => event.stopPropagation()}
                className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-accent-foreground active:bg-accent active:text-accent-foreground active:brightness-90"
              >
                <SearchIcon className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Buscar por um documento</TooltipContent>
          </Tooltip>
          <Tooltip delayDuration={500}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Configurações da conta"
                onMouseDown={(event) => event.stopPropagation()}
                className="size-8 rounded-full bg-secondary-container transition-colors duration-200 hover:brightness-110 active:brightness-90"
              />
            </TooltipTrigger>
            <TooltipContent>Configurações da conta</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <nav className="flex-1 overflow-auto px-3 py-2">
        <PageTree nodes={mockPageTree} />
      </nav>

      <div className="p-4">
        <Button className="w-full">
          <PlusIcon />
          Add Page
        </Button>
      </div>
    </aside>
  )
}

export { Sidebar }
