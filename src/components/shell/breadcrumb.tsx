import { motion } from 'motion/react'
import { ChevronRightIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const

function Breadcrumb({
  workspaceTitle,
  pageTitle,
  className,
}: {
  workspaceTitle: string
  pageTitle: string
  className?: string
}) {
  return (
    <motion.nav
      layoutId="page-breadcrumb"
      transition={{ duration: 0.4, ease: EASE_IN_OUT }}
      aria-label="Breadcrumb"
      className={cn(
        'flex items-center gap-1 text-label-md text-muted-foreground',
        className,
      )}
    >
      <span>{workspaceTitle}</span>
      <ChevronRightIcon className="size-3.5 shrink-0" />
      <span className="text-foreground">{pageTitle}</span>
    </motion.nav>
  )
}

export { Breadcrumb }
