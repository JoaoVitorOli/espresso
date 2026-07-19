import * as React from 'react'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-11 w-full min-w-0 rounded-full border border-outline-variant bg-on-tertiary-fixed px-5 text-body-md text-foreground outline-none placeholder:text-muted-foreground transition-[color,box-shadow,border-color] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        'hover:border-outline',
        'focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring',
        'aria-invalid:ring-2 aria-invalid:ring-destructive aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
