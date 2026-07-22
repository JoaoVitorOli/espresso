import type { ReactNode } from 'react'
import { useStore } from '@tanstack/react-store'
import { motion } from 'motion/react'

import { TooltipProvider } from '@/components/ui/tooltip'
import { settingsStore } from '@/stores/settings-store'
import { isSidebarLayoutCollapsed, sidebarStore } from '@/stores/sidebar-store'
import { useActivePageBreadcrumb } from '@/hooks/use-active-page-breadcrumb'
import { useAppUpdater } from '@/hooks/use-app-updater'
import { useAutoSync } from '@/hooks/use-auto-sync'
import { useDeepLinkAuth } from '@/hooks/use-deep-link-auth'
import { useDisableBrowserBehaviors } from '@/hooks/use-disable-browser-behaviors'
import { useOperatingSystem } from '@/hooks/use-operating-system'
import { cn } from '@/lib/utils'

import { Breadcrumb } from './breadcrumb'
import { Sidebar } from './sidebar'
import { TitleBar } from './title-bar'

function AppShell({ children }: { children: ReactNode }) {
  useDisableBrowserBehaviors()
  useDeepLinkAuth()
  useAutoSync()
  useAppUpdater()
  const layoutCollapsed = useStore(sidebarStore, (state) =>
    isSidebarLayoutCollapsed(state.phase),
  )
  const contentMaxWidth = useStore(
    settingsStore,
    (state) => state.contentMaxWidth,
  )
  const breadcrumb = useActivePageBreadcrumb()
  const os = useOperatingSystem()

  return (
    <TooltipProvider>
      <div
        className={cn(
          'relative grid h-screen gap-gutter overflow-hidden bg-background p-4',
          os === 'linux' ? 'rounded-2xl' : '',
        )}
        style={{
          gridTemplateColumns: 'auto 1fr',
          gridTemplateRows: layoutCollapsed ? 'auto 1fr' : '1fr',
          gridTemplateAreas: layoutCollapsed
            ? '"sidebar header" "content content"'
            : '"sidebar content"',
        }}
      >
        <TitleBar />

        <Sidebar />

        {breadcrumb && (
          <motion.div
            animate={{ left: layoutCollapsed ? '256px' : '355px' }}
            className={cn(
              'flex items-center fixed top-9 p-2 px-3 bg-card z-20 rounded-xl'
            )}
          >
            <Breadcrumb
              workspaceTitle={breadcrumb.workspaceTitle}
              pageTitle={breadcrumb.pageTitle}
              className=""
            />
          </motion.div>
        )}

        <motion.main
          layout
          transition={{ duration: 0.4, ease: [0.77, 0, 0.175, 1] }}
          style={{ gridArea: 'content' }}
          className={cn(
            'overflow-auto p-container-padding pb-24',
            layoutCollapsed ? 'pt-16' : 'mt-14 pt-2',
            os === 'linux' ? 'rounded-2xl' : '',
          )}
        >
          <div
            className="mx-auto flex h-full w-full flex-col transition-[max-width] duration-300"
            style={{ maxWidth: contentMaxWidth }}
          >
            {children}
          </div>
        </motion.main>
      </div>
    </TooltipProvider>
  )
}

export { AppShell }
