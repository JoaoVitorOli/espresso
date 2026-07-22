import { useEffect, useState } from 'react'
import { DndContext, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type {
  DragEndEvent,
  DragOverEvent,
  UniqueIdentifier,
} from '@dnd-kit/core'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { AnimatePresence, motion } from 'motion/react'
import {
  FolderPlusIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  SearchIcon,
  SettingsIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { classifyDropZone, resolveDrop } from '@/utils/drag-drop'
import type { DragItem, DropZone } from '@/utils/drag-drop'
import { authStore } from '@/stores/auth-store'
import {
  isSidebarContentVisible,
  isSidebarShapeExpanded,
  sidebarStore,
  toggleSidebar,
} from '@/stores/sidebar-store'
import { cn } from '@/lib/utils'
import { useOperatingSystem } from '@/hooks/use-operating-system'
import { buildWorkspaceTree } from '@/utils/workspace-tree'
import {
  createPage,
  createWorkspace,
  loadWorkspaceTree,
  movePage,
  moveWorkspace,
  workspaceStore,
} from '@/stores/workspace-store'

import { SearchDialog } from './search-dialog'
import { SettingsDialog } from './settings-dialog'
import { WorkspaceTree } from './workspace-tree'

const EASE_OUT = [0.23, 1, 0.32, 1] as const

const DICEBEAR_AVATAR_URL =
  'https://api.dicebear.com/10.x/bottts-neutral/svg?eyesVariant=bulging,eva,hearts&mouthVariant=bite,diagram,smile01,smile02&textureVariant=circuits,dirty02,grunge02&seed=vz5jweyh'

function DicebearAvatar({ className }: { className?: string }) {
  const avatarUrl = useStore(
    authStore,
    (state) => state.session?.user.user_metadata.avatar_url as string | undefined,
  )

  return (
    <img
      src={avatarUrl ?? DICEBEAR_AVATAR_URL}
      alt="Avatar do usuário"
      className={cn(
        'size-8 shrink-0 rounded-full bg-surface-container-high border border-border/40 overflow-hidden object-cover select-none',
        className,
      )}
    />
  )
}

function resolveHoveredZone(
  event: DragOverEvent | DragEndEvent,
): { id: string; zone: DropZone } | null {
  const { active, over } = event
  const overRect = over?.rect
  const activeRect = active.rect.current.translated
  if (!over || !overRect || !activeRect || over.id === active.id) return null

  const activeCenterY = activeRect.top + activeRect.height / 2
  const ratio = (activeCenterY - overRect.top) / overRect.height

  return { id: String(over.id), zone: classifyDropZone(ratio) }
}

function dragItemFrom(
  id: UniqueIdentifier,
  data: Record<string, unknown> | undefined,
): DragItem | null {
  const kind = data?.kind
  if (kind !== 'workspace' && kind !== 'page') return null
  return { kind, id: String(id) }
}

function Sidebar() {
  const navigate = useNavigate()
  const { pageId } = useParams({ strict: false })
  const os = useOperatingSystem()
  const workspaces = useStore(workspaceStore, (state) => state.workspaces)
  const pages = useStore(workspaceStore, (state) => state.pages)
  const workspaceTree = buildWorkspaceTree(workspaces, pages)
  const phase = useStore(sidebarStore, (state) => state.phase)
  const shapeExpanded = isSidebarShapeExpanded(phase)
  const contentVisible = isSidebarContentVisible(phase)
  const canToggle = phase === 'expanded' || phase === 'collapsed'
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [dropTarget, setDropTarget] = useState<{
    id: string
    zone: DropZone
  } | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  )

  useEffect(() => {
    loadWorkspaceTree()
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  async function handleAddWorkspace() {
    const workspace = await createWorkspace('Novo workspace')
    toast.success('Workspace criado', { description: workspace.title })
  }

  async function handleAddPage(workspaceId: string) {
    const page = await createPage(workspaceId, 'Nova página')
    toast.success('Página criada', { description: page.title })
    navigate({ to: '/page/$pageId', params: { pageId: page.id } })
  }

  function handleSelectPage(id: string) {
    navigate({ to: '/page/$pageId', params: { pageId: id } })
  }

  function handleDragOver(event: DragOverEvent) {
    setDropTarget(resolveHoveredZone(event))
  }

  function handleDragEnd(event: DragEndEvent) {
    const hovered = resolveHoveredZone(event)
    setDropTarget(null)
    if (!hovered || !event.over) return

    const dragged = dragItemFrom(event.active.id, event.active.data.current)
    const target = dragItemFrom(event.over.id, event.over.data.current)
    if (!dragged || !target) return

    const result = resolveDrop(workspaces, pages, dragged, target, hovered.zone)
    if (!result) return

    if (result.kind === 'movePage') {
      movePage(dragged.id, result.workspaceId, result.index)
    } else {
      moveWorkspace(dragged.id, result.index)
    }
  }

  return (
    <>
      <aside
        style={{ gridArea: 'sidebar' }}
        className={cn(
          'flex shrink-0 flex-col self-start rounded-2xl justify-self-start overflow-hidden bg-card shadow-none transition-[width,height] duration-[400ms] ease-[cubic-bezier(0.77,0,0.175,1)]',
          shapeExpanded ? 'h-full w-sidebar-width' : 'h-[68px] w-[216px]',
        )}
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4">
          <div className="flex items-center gap-2">
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full overflow-hidden transition-transform duration-200 hover:scale-105">
                  <DicebearAvatar />
                </div>
              </TooltipTrigger>
              <TooltipContent>Perfil do usuário</TooltipContent>
            </Tooltip>
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="Configurações"
                  onClick={() => setSettingsOpen(true)}
                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-accent-foreground active:bg-accent active:text-accent-foreground active:brightness-90"
                >
                  <SettingsIcon className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Configurações</TooltipContent>
            </Tooltip>
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="Buscar"
                  onClick={() => setSearchOpen(true)}
                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-accent-foreground active:bg-accent active:text-accent-foreground active:brightness-90"
                >
                  <SearchIcon className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Buscar por um documento</TooltipContent>
            </Tooltip>
          </div>
        <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={
                phase === 'expanded' || phase === 'collapsing-content'
                  ? 'Recolher sidebar'
                  : 'Expandir sidebar'
              }
              disabled={!canToggle}
              onClick={toggleSidebar}
              className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-accent-foreground active:bg-accent active:text-accent-foreground active:brightness-90 disabled:pointer-events-none disabled:opacity-50"
            >
              {phase === 'expanded' || phase === 'collapsing-content' ? (
                <PanelLeftCloseIcon className="size-4" />
              ) : (
                <PanelLeftOpenIcon className="size-4" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent>
            {phase === 'expanded' || phase === 'collapsing-content'
              ? 'Recolher sidebar'
              : 'Expandir sidebar'}
          </TooltipContent>
        </Tooltip>
      </div>

      <AnimatePresence initial={false}>
        {contentVisible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: 0.18, ease: EASE_OUT },
            }}
            exit={{
              opacity: 0,
              transition: { duration: 0.16, ease: EASE_OUT },
            }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <nav className="flex-1 overflow-auto px-3 py-2">
              <DndContext
                sensors={sensors}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
              >
                <WorkspaceTree
                  workspaces={workspaceTree}
                  activeId={pageId ?? null}
                  onSelectPage={handleSelectPage}
                  onAddPage={handleAddPage}
                  dropTarget={dropTarget}
                />
              </DndContext>
            </nav>

            <div className="p-4">
              <Button className="w-full" onClick={handleAddWorkspace}>
                <FolderPlusIcon />
                Criar Workspace
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>

    <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  )
}

export { Sidebar }
