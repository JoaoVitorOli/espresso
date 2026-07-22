import { useEffect, useRef, useState } from 'react'
import { ImageIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { clampBannerPositionY, positionYFromDrag } from '@/utils/banner-position'
import { cn } from '@/lib/utils'
import { setPageBanner } from '@/stores/workspace-store'

import { BannerPickerDialog, DEFAULT_BANNER_POSITION_Y } from './banner-picker-dialog'

type AddBannerButtonProps = {
  pageId: string
  forceVisible: boolean
}

function AddBannerButton({ pageId, forceVisible }: AddBannerButtonProps) {
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    setPickerOpen(false)
  }, [pageId])

  async function handleSelect(url: string) {
    await setPageBanner(pageId, { url, positionY: DEFAULT_BANNER_POSITION_Y })
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setPickerOpen(true)}
        className={cn(
          'gap-1.5 text-muted-foreground',
          forceVisible ? 'opacity-100' : 'opacity-0',
        )}
      >
        <ImageIcon className="size-4" />
        Adicionar capa
      </Button>
      <BannerPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onSelect={handleSelect} />
    </>
  )
}

type PageBannerProps = {
  pageId: string
  bannerUrl: string
  bannerPositionY: number | null
}

function PageBanner({ pageId, bannerUrl, bannerPositionY }: PageBannerProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [repositioning, setRepositioning] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [previewPositionY, setPreviewPositionY] = useState(
    clampBannerPositionY(bannerPositionY ?? DEFAULT_BANNER_POSITION_Y),
  )
  const containerRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ startY: number; startPosition: number } | null>(null)

  useEffect(() => {
    setPreviewPositionY(clampBannerPositionY(bannerPositionY ?? DEFAULT_BANNER_POSITION_Y))
  }, [bannerPositionY])

  useEffect(() => {
    setPickerOpen(false)
    setRepositioning(false)
  }, [pageId])

  async function handleSelect(url: string) {
    await setPageBanner(pageId, { url, positionY: DEFAULT_BANNER_POSITION_Y })
  }

  async function handleRemove() {
    await setPageBanner(pageId, { url: null, positionY: null })
  }

  function handlePointerDown(e: React.PointerEvent<HTMLImageElement>) {
    if (!repositioning) return
    dragRef.current = { startY: e.clientY, startPosition: previewPositionY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLImageElement>) {
    if (!repositioning || !dragRef.current || !containerRef.current) return
    const deltaY = e.clientY - dragRef.current.startY
    const height = containerRef.current.getBoundingClientRect().height
    setPreviewPositionY(positionYFromDrag(dragRef.current.startPosition, deltaY, height))
  }

  function handlePointerUp() {
    dragRef.current = null
  }

  async function handleSavePosition() {
    setRepositioning(false)
    await setPageBanner(pageId, { url: bannerUrl, positionY: previewPositionY })
  }

  function handleCancelReposition() {
    setRepositioning(false)
    setPreviewPositionY(clampBannerPositionY(bannerPositionY ?? DEFAULT_BANNER_POSITION_Y))
  }

  return (
    <div
      ref={containerRef}
      className="relative h-60 w-full overflow-hidden rounded-xl"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <img
        src={bannerUrl}
        alt=""
        draggable={false}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={cn(
          'size-full touch-none object-cover select-none',
          repositioning && 'cursor-grab active:cursor-grabbing',
        )}
        style={{ objectPosition: `50% ${previewPositionY}%` }}
      />

      {repositioning ? (
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={handleCancelReposition}>
            Cancelar
          </Button>
          <Button type="button" size="sm" onClick={handleSavePosition}>
            Salvar posição
          </Button>
        </div>
      ) : (
        <div
          className={cn(
            'absolute right-3 bottom-3 flex gap-2 transition-opacity duration-200',
            hovered ? 'opacity-100' : 'opacity-0',
          )}
        >
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setPickerOpen(true)}
          >
            Alterar capa
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setRepositioning(true)}
          >
            Reposicionar
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={handleRemove}>
            Remover
          </Button>
        </div>
      )}

      <BannerPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onSelect={handleSelect} />
    </div>
  )
}

export { AddBannerButton, PageBanner }
