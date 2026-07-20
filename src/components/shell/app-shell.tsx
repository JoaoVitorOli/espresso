import type { ReactNode } from 'react'
import { useStore } from '@tanstack/react-store'
import { motion } from 'motion/react'

import { TooltipProvider } from '@/components/ui/tooltip'
import { isSidebarLayoutCollapsed, sidebarStore } from '@/lib/sidebar-store'
import { useActivePageBreadcrumb } from '@/lib/use-active-page-breadcrumb'
import { useDisableBrowserBehaviors } from '@/lib/use-disable-browser-behaviors'

import { Breadcrumb } from './breadcrumb'
import { Sidebar } from './sidebar'

const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const

function AppShell({ children }: { children: ReactNode }) {
  useDisableBrowserBehaviors()
  const layoutCollapsed = useStore(sidebarStore, (state) =>
    isSidebarLayoutCollapsed(state.phase),
  )
  const breadcrumb = useActivePageBreadcrumb()

  return (
    <TooltipProvider>
      <div
        className="grid h-screen gap-gutter overflow-hidden rounded-lg bg-background p-floating-margin"
        style={{
          gridTemplateColumns: 'auto 1fr',
          gridTemplateRows: layoutCollapsed ? 'auto 1fr' : '1fr',
          gridTemplateAreas: layoutCollapsed
            ? '"sidebar header" "content content"'
            : '"sidebar content"',
        }}
      >
        <Sidebar />

        {breadcrumb && (
          <motion.div
            // style={{ left: layoutCollapsed ? '256px' : '355px' }}
            animate={{ left: layoutCollapsed ? '256px' : '355px' }}
            className="flex items-center fixed top-11 p-2 px-3 bg-card rounded-xl"
          >
            <Breadcrumb
              workspaceTitle={breadcrumb.workspaceTitle}
              pageTitle={breadcrumb.pageTitle}
              className=''
            />
          </motion.div>
        )}

        <motion.main
          layout
          transition={{ duration: 0.4, ease: EASE_IN_OUT }}
          style={{ gridArea: 'content' }}
          className="overflow-auto rounded-lg p-container-padding"
        >
          {children}
        </motion.main>
      </div>
    </TooltipProvider>
  )
}

export { AppShell }
