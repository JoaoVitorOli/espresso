import { PlusIcon, SearchIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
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
          <button
            type="button"
            aria-label="Buscar"
            onMouseDown={(event) => event.stopPropagation()}
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-accent-foreground active:bg-accent active:text-accent-foreground active:brightness-90"
          >
            <SearchIcon className="size-4" />
          </button>
          <div className="size-8 rounded-full bg-secondary-container" />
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
