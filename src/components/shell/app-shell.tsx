import type { ReactNode } from 'react'

import { TooltipProvider } from '@/components/ui/tooltip'
import { useDisableTabNavigation } from '@/lib/use-disable-tab-navigation'

import { Sidebar } from './sidebar'

function AppShell({ children }: { children: ReactNode }) {
  useDisableTabNavigation()

  return (
    <TooltipProvider>
      <div className="flex h-screen gap-gutter bg-background p-floating-margin">
        <Sidebar />
        <main className="flex-1 overflow-auto rounded-lg p-container-padding">
          {children}
        </main>
      </div>
    </TooltipProvider>
  )
}

export { AppShell }
