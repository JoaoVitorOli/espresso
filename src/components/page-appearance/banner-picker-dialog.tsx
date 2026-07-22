import { useState } from 'react'
import { ImagePlusIcon, LinkIcon, SearchIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { pickAttachment } from '@/utils/attachments'
import { searchOpenverseImages } from '@/utils/openverse'
import type { OpenverseImage } from '@/utils/openverse'
import { cn } from '@/lib/utils'

const DEFAULT_BANNER_POSITION_Y = 50

type BannerPickerDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (url: string) => void
}

type Tab = 'upload' | 'openverse' | 'link'

function BannerPickerDialog({ open, onOpenChange, onSelect }: BannerPickerDialogProps) {
  const [tab, setTab] = useState<Tab>('openverse')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<OpenverseImage[]>([])
  const [searching, setSearching] = useState(false)
  const [searched, setSearched] = useState(false)
  const [linkValue, setLinkValue] = useState('')

  function choose(url: string) {
    onSelect(url)
    onOpenChange(false)
  }

  async function handleUpload() {
    const result = await pickAttachment('image')
    if (!result || result.error || !result.url) return
    choose(result.url)
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    setSearching(true)
    setSearched(true)
    const images = await searchOpenverseImages(query)
    setResults(images)
    setSearching(false)
  }

  function handleUseLink() {
    const trimmed = linkValue.trim()
    if (!trimmed) return
    choose(trimmed)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-w-[560px] gap-6 rounded-2xl border-border/60 bg-popover p-8 text-popover-foreground shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-headline-md font-semibold text-foreground">
            Adicionar capa
          </DialogTitle>
          <DialogDescription className="text-body-md text-muted-foreground">
            Escolha uma imagem do computador, busque no Openverse ou cole um link.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-1 rounded-full bg-surface-container-low p-1">
          {(
            [
              { id: 'openverse', label: 'Openverse' },
              { id: 'upload', label: 'Upload' },
              { id: 'link', label: 'Link' },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setTab(option.id)}
              className={cn(
                'flex-1 rounded-full px-4 py-2 text-label-md font-medium transition-colors duration-200',
                tab === option.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-surface-container-highest hover:text-foreground',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {tab === 'upload' && (
          <Button
            type="button"
            variant="outline"
            onClick={handleUpload}
            className="w-full justify-center gap-2 rounded-full"
          >
            <ImagePlusIcon className="size-4" />
            Escolher imagem do computador
          </Button>
        )}

        {tab === 'openverse' && (
          <div className="flex flex-col gap-3">
            <form onSubmit={handleSearch} className="flex gap-2">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar imagens…"
                className="flex-1"
              />
              <Button type="submit" size="icon" disabled={searching}>
                <SearchIcon className="size-4" />
              </Button>
            </form>

            <div className="grid max-h-72 grid-cols-3 auto-rows-[96px] gap-2 overflow-y-auto">
              {searching && (
                <p className="col-span-3 py-6 text-center text-body-md text-muted-foreground">
                  Buscando…
                </p>
              )}
              {!searching && searched && results.length === 0 && (
                <p className="col-span-3 py-6 text-center text-body-md text-muted-foreground">
                  Nenhuma imagem encontrada.
                </p>
              )}
              {!searching &&
                results.map((image) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => choose(image.imageUrl)}
                    className="block h-24 w-full overflow-hidden rounded-lg outline-none ring-primary transition-all duration-150 hover:ring-2 focus-visible:ring-2"
                  >
                    <img
                      src={image.thumbnailUrl}
                      alt={image.title}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
            </div>
          </div>
        )}

        {tab === 'link' && (
          <div className="flex gap-2">
            <Input
              value={linkValue}
              onChange={(e) => setLinkValue(e.target.value)}
              placeholder="https://…"
              className="flex-1"
            />
            <Button type="button" onClick={handleUseLink} className="gap-2">
              <LinkIcon className="size-4" />
              Usar
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export { BannerPickerDialog, DEFAULT_BANNER_POSITION_Y }
