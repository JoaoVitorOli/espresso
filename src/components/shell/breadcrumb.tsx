import { ChevronRightIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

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
    <nav
      // layoutId="page-breadcrumb"
      // transition={{ duration: 0.4, ease: EASE_IN_OUT }}
      aria-label="Breadcrumb"
      className={cn(
        'flex items-center gap-1 text-label-md text-muted-foreground',
        className,
      )}
    >
      <span>{workspaceTitle}</span>
      <ChevronRightIcon className="size-3.5 shrink-0" />
      <span className="text-foreground">{pageTitle}</span>
    </nav>
  )
}

export { Breadcrumb }
