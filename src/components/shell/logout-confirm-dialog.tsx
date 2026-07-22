import { LogOutIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

function LogoutConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] gap-6 rounded-2xl border-border/60 bg-popover p-7 text-popover-foreground shadow-2xl">
        <DialogHeader className="gap-3">
          <div className="flex size-11 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <LogOutIcon className="size-5" />
          </div>
          <DialogTitle className="text-headline-sm font-semibold text-foreground">
            Sair da conta?
          </DialogTitle>
          <DialogDescription className="text-body-md text-muted-foreground">
            Você vai parar de sincronizar suas páginas até fazer login novamente. Seus
            documentos continuam salvos localmente.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-full"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
            className="rounded-full"
          >
            Sair da conta
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { LogoutConfirmDialog }
