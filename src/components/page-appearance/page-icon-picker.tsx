import { useEffect, useState } from 'react'
import { EmojiPicker } from 'frimousse'
import { ImagePlusIcon, SmilePlusIcon, Trash2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { pickAttachment } from '@/utils/attachments'
import { cn } from '@/lib/utils'
import { setPageIcon } from '@/stores/workspace-store'

type PageIconPickerProps = {
  pageId: string
  iconEmoji: string | null
  iconImageUrl: string | null
  forceVisible: boolean
}

function PageIconPicker({ pageId, iconEmoji, iconImageUrl, forceVisible }: PageIconPickerProps) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'emoji' | 'upload'>('emoji')
  const hasIcon = Boolean(iconEmoji || iconImageUrl)

  useEffect(() => {
    setOpen(false)
  }, [pageId])

  async function handleUpload() {
    const result = await pickAttachment('image')
    if (!result || result.error || !result.url) return
    await setPageIcon(pageId, { imageUrl: result.url })
    setOpen(false)
  }

  async function handleSelectEmoji(emoji: string) {
    await setPageIcon(pageId, { emoji })
    setOpen(false)
  }

  async function handleRemove() {
    await setPageIcon(pageId, {})
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex w-fit shrink-0 items-center justify-center overflow-hidden rounded-2xl transition-all duration-200 hover:bg-surface-container-highest active:scale-[0.97]',
            hasIcon
              ? 'size-16 text-5xl'
              : cn(
                  'gap-1.5 rounded-full px-3 py-1.5 text-label-md text-muted-foreground',
                  forceVisible ? 'opacity-100' : 'opacity-0',
                ),
          )}
        >
          {iconImageUrl ? (
            <img
              src={iconImageUrl}
              alt=""
              className="size-full rounded-2xl object-cover"
            />
          ) : iconEmoji ? (
            <span>{iconEmoji}</span>
          ) : (
            <>
              <SmilePlusIcon className="size-4" />
              Adicionar ícone
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="flex items-center gap-1 border-b border-border/60 p-2">
          <button
            type="button"
            onClick={() => setTab('emoji')}
            className={cn(
              'flex-1 rounded-full px-3 py-1.5 text-label-md font-medium transition-colors duration-200',
              tab === 'emoji'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-surface-container-highest hover:text-foreground',
            )}
          >
            Emoji
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={cn(
              'flex-1 rounded-full px-3 py-1.5 text-label-md font-medium transition-colors duration-200',
              tab === 'upload'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-surface-container-highest hover:text-foreground',
            )}
          >
            Upload
          </button>
        </div>

        {tab === 'emoji' ? (
          <EmojiPicker.Root
            locale="pt"
            emojibaseUrl="/emojibase-data"
            className="flex h-80 flex-col"
            onEmojiSelect={({ emoji }) => handleSelectEmoji(emoji)}
          >
            <EmojiPicker.Search
              className="m-2 rounded-full border-0 bg-input px-3 py-2 text-body-md text-foreground outline-none ring-primary placeholder:text-muted-foreground focus-visible:ring-2"
              placeholder="Buscar emoji…"
            />
            <EmojiPicker.Viewport className="relative flex-1 overflow-y-auto px-2 pb-2">
              <EmojiPicker.Loading className="flex h-full items-center justify-center text-body-md text-muted-foreground">
                Carregando…
              </EmojiPicker.Loading>
              <EmojiPicker.Empty className="flex h-full items-center justify-center text-body-md text-muted-foreground">
                Nenhum emoji encontrado.
              </EmojiPicker.Empty>
              <EmojiPicker.List
                className="select-none"
                components={{
                  CategoryHeader: ({ category, ...props }) => (
                    <div
                      {...props}
                      className="bg-popover px-1 pt-2 pb-1 text-label-sm text-muted-foreground"
                    >
                      {category.label}
                    </div>
                  ),
                  Row: ({ children, ...props }) => (
                    <div {...props} className="flex gap-0.5">
                      {children}
                    </div>
                  ),
                  Emoji: ({ emoji, ...props }) => (
                    <button
                      {...props}
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg text-xl transition-colors duration-150 hover:bg-primary/15 data-[active]:bg-primary/15"
                    >
                      {emoji.emoji}
                    </button>
                  ),
                }}
              />
            </EmojiPicker.Viewport>
          </EmojiPicker.Root>
        ) : (
          <div className="flex flex-col gap-2 p-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleUpload}
              className="w-full justify-center gap-2 rounded-full"
            >
              <ImagePlusIcon className="size-4" />
              Escolher imagem do computador
            </Button>
          </div>
        )}

        {hasIcon && (
          <div className="border-t border-border/60 p-2">
            <button
              type="button"
              onClick={handleRemove}
              className="flex w-full items-center justify-center gap-2 rounded-full px-3 py-2 text-label-md text-muted-foreground transition-colors duration-200 hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2Icon className="size-3.5" />
              Remover ícone
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

export { PageIconPicker }
