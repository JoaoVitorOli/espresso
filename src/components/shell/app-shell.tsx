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
        <main className="flex-1 overflow-auto rounded-lg bg-card p-container-padding shadow-[0_24px_60px_0_rgba(0,0,0,0.35)]">
          {children}
        </main>
      </div>
    </TooltipProvider>
  )
}

export { AppShell }
