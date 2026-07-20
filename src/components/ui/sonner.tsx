import { Toaster as SonnerToaster } from 'sonner'
import type { ToasterProps } from 'sonner'

function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      theme="dark"
      position="bottom-right"
      gap={8}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'group flex w-[356px] items-start gap-3 rounded-md border border-border bg-popover p-4 text-popover-foreground shadow-[0_16px_40px_0_rgba(0,0,0,0.35)]',
          icon: 'mt-0.5 shrink-0 [&_svg]:size-4',
          content: 'flex flex-1 flex-col gap-0.5 min-w-0',
          title: 'text-body-md text-foreground',
          description: 'text-label-md text-muted-foreground',
          success: '[&_[data-icon]]:text-primary',
          error: '[&_[data-icon]]:text-destructive',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
