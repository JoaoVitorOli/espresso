import { createFileRoute } from '@tanstack/react-router'
import { ChevronDownIcon, PlusIcon, SettingsIcon, TrashIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { AudioPlayer } from '@/components/media/audio-player'
import { VideoPlayer } from '@/components/media/video-player'

const SAMPLE_VIDEO_URL =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'
const SAMPLE_AUDIO_URL =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3'

export const Route = createFileRoute('/dev/components')({ component: ComponentsShowcase })

function ComponentsShowcase() {
  return (
    <div className="flex flex-col gap-stack-gap">
      <header>
        <h1 className="text-headline-lg text-foreground">Kit de componentes</h1>
        <p className="mt-2 text-body-md text-muted-foreground">
          shadcn/ui sobre os tokens do DESIGN.md, pra revisão antes de usar em telas reais.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-lg bg-card-foreground/5 p-container-padding">
        <h2 className="text-label-sm text-muted-foreground uppercase">Buttons</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            <PlusIcon />
            Add Page
          </Button>
          <Button variant="outline">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="secondary">Secondary (fill)</Button>
          <Button variant="destructive">
            <TrashIcon />
            Destructive
          </Button>
          <Button variant="link">Link</Button>
          <Button variant="ghost" size="icon">
            <SettingsIcon />
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-lg bg-card-foreground/5 p-container-padding">
        <h2 className="text-label-sm text-muted-foreground uppercase">Input</h2>
        <Input placeholder="Buscar ou criar uma página..." />
      </section>

      <section className="flex flex-col gap-4 rounded-lg bg-card-foreground/5 p-container-padding">
        <h2 className="text-label-sm text-muted-foreground uppercase">Dropdown Menu</h2>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              Opções
              <ChevronDownIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Página</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Duplicar</DropdownMenuItem>
            <DropdownMenuItem>Mover para...</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">Apagar</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </section>

      <section className="flex flex-col gap-4 rounded-lg bg-card-foreground/5 p-container-padding">
        <h2 className="text-label-sm text-muted-foreground uppercase">Tooltip</h2>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon">
              <SettingsIcon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Configurações</TooltipContent>
        </Tooltip>
      </section>

      <section className="flex flex-col gap-4 rounded-lg bg-card-foreground/5 p-container-padding">
        <h2 className="text-label-sm text-muted-foreground uppercase">Toast</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={() =>
              toast.success('Página criada', { description: 'Nova página' })
            }
          >
            Sucesso
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast.error('Falha ao salvar', {
                description: 'Verifique sua conexão e tente novamente.',
              })
            }
          >
            Erro
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-lg bg-card-foreground/5 p-container-padding">
        <h2 className="text-label-sm text-muted-foreground uppercase">Vídeo</h2>
        <div className="max-w-xl overflow-hidden rounded-xl">
          <VideoPlayer src={SAMPLE_VIDEO_URL} />
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-lg bg-card-foreground/5 p-container-padding">
        <h2 className="text-label-sm text-muted-foreground uppercase">Áudio</h2>
        <div className="max-w-md">
          <AudioPlayer src={SAMPLE_AUDIO_URL} />
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-lg bg-card-foreground/5 p-container-padding">
        <h2 className="text-label-sm text-muted-foreground uppercase">Dialog</h2>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">Abrir dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Apagar página</DialogTitle>
              <DialogDescription>
                Essa ação apaga a página e todas as suas sub-páginas. Não pode ser desfeita.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancelar</Button>
              </DialogClose>
              <Button variant="destructive">Apagar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
    </div>
  )
}
