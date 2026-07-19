import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ChevronRightIcon,
  CodeIcon,
  FileTextIcon,
  FolderIcon,
  Gamepad2Icon,
  GlobeIcon,
  ServerIcon,
  SmartphoneIcon,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import type { MockPageIcon, MockPageNode } from '@/lib/mock-pages'

const iconByType: Record<MockPageIcon, typeof FolderIcon> = {
  folder: FolderIcon,
  gamepad: Gamepad2Icon,
  globe: GlobeIcon,
  'file-text': FileTextIcon,
  code: CodeIcon,
  server: ServerIcon,
  smartphone: SmartphoneIcon,
}

function PageTreeItem({
  node,
  depth,
  activeId,
  onSelect,
}: {
  node: MockPageNode
  depth: number
  activeId: string | null
  onSelect: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = !!node.children?.length
  const isActive = activeId === node.id
  const Icon = iconByType[node.icon]

  return (
    <div>
      <div
        style={{ paddingLeft: `${depth * 16 + 4}px` }}
        className={cn(
          'flex w-full items-center gap-1 rounded-full pr-3 text-label-md transition-[color,background-color,filter] duration-200 has-[button:active]:brightness-90',
          isActive
            ? 'bg-primary text-primary-foreground font-medium'
            : 'text-foreground hover:bg-accent hover:text-accent-foreground',
        )}
      >
        {hasChildren ? (
          <button
            type="button"
            aria-label={expanded ? `Recolher ${node.title}` : `Expandir ${node.title}`}
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
            className="flex size-6 shrink-0 items-center justify-center"
          >
            <ChevronRightIcon
              className={cn('size-3.5 transition-transform', expanded && 'rotate-90')}
            />
          </button>
        ) : (
          <span className="size-6 shrink-0" />
        )}
        <button
          type="button"
          onClick={() => onSelect(node.id)}
          className="flex flex-1 items-center gap-2 py-2"
        >
          <Icon className="size-4 shrink-0" />
          <span className="truncate">{node.title}</span>
        </button>
      </div>
      <AnimatePresence initial={false}>
        {hasChildren && expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            {node.children!.map((child) => (
              <PageTreeItem
                key={child.id}
                node={child}
                depth={depth + 1}
                activeId={activeId}
                onSelect={onSelect}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function PageTree({ nodes }: { nodes: MockPageNode[] }) {
  const [activeId, setActiveId] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-1">
      {nodes.map((node) => (
        <PageTreeItem key={node.id} node={node} depth={0} activeId={activeId} onSelect={setActiveId} />
      ))}
    </div>
  )
}

export { PageTree }
