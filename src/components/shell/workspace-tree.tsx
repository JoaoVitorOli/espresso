import { useState } from 'react'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowDownAZIcon,
  ChevronRightIcon,
  ClockArrowDownIcon,
  FileTextIcon,
  FolderIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { cn } from '@/lib/utils'
import type { DropZone } from '@/utils/drag-drop'
import type { PageRow, WorkspaceTreeNode } from '@/utils/workspace-tree'
import {
  deletePage,
  deleteWorkspace,
  renamePage,
  renameWorkspace,
  sortWorkspacePages,
} from '@/stores/workspace-store'

import { DeleteConfirmDialog } from './delete-confirm-dialog'
import { RenameDialog } from './rename-dialog'

const EASE_OUT = [0.23, 1, 0.32, 1] as const

const itemVariants = {
  initial: { opacity: 0, scale: 0.95 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.22, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: { duration: 0.16, ease: EASE_OUT },
  },
}

type DropTarget = { id: string; zone: DropZone } | null

function PageItem({
  page,
  isActive,
  onSelect,
  dropTarget,
}: {
  page: PageRow
  isActive: boolean
  onSelect: (id: string) => void
  dropTarget: DropTarget
}) {
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const {
    setNodeRef: setDraggableRef,
    listeners,
    transform,
    isDragging,
  } = useDraggable({
    id: page.id,
    data: { kind: 'page' },
  })
  const { setNodeRef: setDroppableRef } = useDroppable({
    id: page.id,
    data: { kind: 'page' },
  })
  const zone = dropTarget?.id === page.id ? dropTarget.zone : null

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <motion.div
            variants={itemVariants}
            initial="initial"
            animate={{ ...itemVariants.animate, opacity: isDragging ? 0.4 : 1 }}
            exit="exit"
            ref={(element) => {
              setDraggableRef(element)
              setDroppableRef(element)
            }}
            {...listeners}
            style={{
              x: transform?.x ?? 0,
              y: transform?.y ?? 0,
              paddingLeft: '12px',
            }}
            className={cn(
              'flex w-full items-center gap-1 rounded-full pr-3 text-label-md transition-[color,background-color,filter] duration-200 has-[button:active]:brightness-90',
              isActive
                ? 'bg-primary text-primary-foreground font-medium'
                : 'text-foreground hover:bg-accent hover:text-accent-foreground',
              zone === 'before' &&
                'shadow-[inset_0_2px_0_0_var(--color-primary)]',
              zone === 'after' &&
                'shadow-[inset_0_-2px_0_0_var(--color-primary)]',
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(page.id)}
              className="flex flex-1 items-center gap-2 py-2"
            >
              {page.icon_image_url ? (
                <img
                  src={page.icon_image_url}
                  alt=""
                  className="size-3.5 shrink-0 rounded-full object-cover"
                />
              ) : page.icon_emoji ? (
                <span className="shrink-0 text-label-md leading-none">
                  {page.icon_emoji}
                </span>
              ) : (
                <FileTextIcon className="size-3.5 shrink-0" />
              )}
              <span className="truncate">{page.title}</span>
            </button>
          </motion.div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={() => setRenameOpen(true)}>
            <PencilIcon />
            Renomear
          </ContextMenuItem>
          <ContextMenuItem
            variant="destructive"
            onSelect={() => setDeleteOpen(true)}
          >
            <TrashIcon />
            Excluir
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <RenameDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        title="Renomear página"
        initialValue={page.title}
        onSubmit={(value) => {
          void renamePage(page.id, value).then(() => {
            toast.success('Página renomeada', { description: value })
          })
        }}
      />
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir página"
        description={`Tem certeza que deseja excluir "${page.title}"? Essa ação não pode ser desfeita.`}
        onConfirm={() => {
          void deletePage(page.id).then(() => {
            toast.success('Página excluída', { description: page.title })
          })
        }}
      />
    </>
  )
}

function WorkspaceItem({
  workspace,
  activeId,
  onSelectPage,
  onAddPage,
  dropTarget,
}: {
  workspace: WorkspaceTreeNode
  activeId: string | null
  onSelectPage: (id: string) => void
  onAddPage: (workspaceId: string) => void
  dropTarget: DropTarget
}) {
  const [expanded, setExpanded] = useState(true)
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const hasPages = workspace.pages.length > 0

  const {
    setNodeRef: setDraggableRef,
    listeners,
    transform,
    isDragging,
  } = useDraggable({
    id: workspace.id,
    data: { kind: 'workspace' },
  })
  const { setNodeRef: setDroppableRef } = useDroppable({
    id: workspace.id,
    data: { kind: 'workspace' },
  })
  const zone = dropTarget?.id === workspace.id ? dropTarget.zone : null

  return (
    <motion.div
      layout="position"
      variants={itemVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            ref={(element) => {
              setDraggableRef(element)
              setDroppableRef(element)
            }}
            {...listeners}
            style={{
              paddingLeft: '4px',
              transform: CSS.Translate.toString(transform),
              opacity: isDragging ? 0.4 : 1,
            }}
            className={cn(
              'group flex w-full items-center gap-1 rounded-full pr-2 text-label-md text-foreground transition-[color,background-color,filter] duration-200 hover:bg-accent hover:text-accent-foreground has-[button:active]:brightness-90',
              zone === 'inside' && 'ring-2 ring-primary',
              zone === 'before' &&
                'shadow-[inset_0_2px_0_0_var(--color-primary)]',
              zone === 'after' &&
                'shadow-[inset_0_-2px_0_0_var(--color-primary)]',
            )}
          >
            {hasPages ? (
              <button
                type="button"
                aria-label={
                  expanded
                    ? `Recolher ${workspace.title}`
                    : `Expandir ${workspace.title}`
                }
                aria-expanded={expanded}
                onClick={() => setExpanded((value) => !value)}
                className="flex size-6 shrink-0 items-center justify-center"
              >
                <ChevronRightIcon
                  className={cn(
                    'size-3.5 transition-transform',
                    expanded && 'rotate-90',
                  )}
                />
              </button>
            ) : (
              <span className="size-6 shrink-0" />
            )}
            <span className="flex flex-1 items-center gap-2 py-2">
              <FolderIcon className="size-4 shrink-0" />
              <span className="truncate">{workspace.title}</span>
            </span>
            <button
              type="button"
              aria-label={`Adicionar página em ${workspace.title}`}
              onClick={() => onAddPage(workspace.id)}
              className="flex size-6 shrink-0 items-center justify-center rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-100 hover:bg-background/40"
            >
              <PlusIcon className="size-3.5" />
            </button>
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={() => setRenameOpen(true)}>
            <PencilIcon />
            Renomear
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() => {
              void sortWorkspacePages(workspace.id, 'title').then(() => {
                toast.success('Páginas organizadas por nome')
              })
            }}
          >
            <ArrowDownAZIcon />
            Ordenar por nome
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() => {
              void sortWorkspacePages(workspace.id, 'created_at').then(() => {
                toast.success('Páginas organizadas por data de criação')
              })
            }}
          >
            <ClockArrowDownIcon />
            Ordenar por data de criação
          </ContextMenuItem>
          <ContextMenuItem
            variant="destructive"
            onSelect={() => setDeleteOpen(true)}
          >
            <TrashIcon />
            Excluir
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <AnimatePresence initial={false}>
        {hasPages && expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="my-1 ml-7 flex flex-col gap-0.5 border-l border-outline-variant/40 pl-2">
              <AnimatePresence initial={false}>
                {workspace.pages.map((page) => (
                  <PageItem
                    key={page.id}
                    page={page}
                    isActive={activeId === page.id}
                    onSelect={onSelectPage}
                    dropTarget={dropTarget}
                  />
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <RenameDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        title="Renomear workspace"
        initialValue={workspace.title}
        onSubmit={(value) => {
          void renameWorkspace(workspace.id, value).then(() => {
            toast.success('Workspace renomeado', { description: value })
          })
        }}
      />
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir workspace"
        description={`Tem certeza que deseja excluir "${workspace.title}" e todas as suas páginas? Essa ação não pode ser desfeita.`}
        onConfirm={() => {
          void deleteWorkspace(workspace.id).then(() => {
            toast.success('Workspace excluído', { description: workspace.title })
          })
        }}
      />
    </motion.div>
  )
}

function WorkspaceTree({
  workspaces,
  activeId,
  onSelectPage,
  onAddPage,
  dropTarget,
}: {
  workspaces: WorkspaceTreeNode[]
  activeId: string | null
  onSelectPage: (id: string) => void
  onAddPage: (workspaceId: string) => void
  dropTarget: DropTarget
}) {
  return (
    <div className="flex flex-col gap-1">
      <AnimatePresence initial={false}>
        {workspaces.map((workspace) => (
          <WorkspaceItem
            key={workspace.id}
            workspace={workspace}
            activeId={activeId}
            onSelectPage={onSelectPage}
            onAddPage={onAddPage}
            dropTarget={dropTarget}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}

export { WorkspaceTree }
