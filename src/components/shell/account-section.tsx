import { UserIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.26v3.15C3.24 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.26C.46 8.23 0 10.06 0 12s.46 3.77 1.26 5.39l4.02-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.24 2.7 1.26 6.61l4.02 3.15c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  )
}

function AccountSection() {
  function handleGoogleLogin() {
    toast.info('Login com Google em desenvolvimento', {
      description: 'A integração com conta Google estará disponível em breve.',
    })
  }

  return (
    <div className="flex flex-col gap-4 rounded-md bg-surface-container-low p-5">
      <div className="flex items-center gap-3.5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary-container text-muted-foreground">
          <UserIcon className="size-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-body-lg font-semibold text-foreground">
            Conta de usuário
          </span>
          <span className="text-body-md text-muted-foreground">
            Conecte-se para sincronizar seus documentos e preferências
          </span>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={handleGoogleLogin}
        className="w-full justify-center gap-3"
      >
        <GoogleIcon className="size-4" />
        Fazer login com o Google
      </Button>
    </div>
  )
}

export { AccountSection }
