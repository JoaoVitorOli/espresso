import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <h1 className="text-headline-lg text-foreground">Nenhuma página selecionada</h1>
      <p className="mt-2 text-body-md text-muted-foreground">
        Escolha uma página na barra lateral ou crie uma nova.
      </p>
    </div>
  )
}
