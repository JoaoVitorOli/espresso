import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'

import { BacklinksPanel } from '@/components/editor/backlinks-panel'
import { PageEditor } from '@/components/editor/page-editor'
import { PageIconPicker } from '@/components/page-appearance/page-icon-picker'
import { AddBannerButton, PageBanner } from '@/components/page-appearance/page-banner'
import { PageTagsPicker } from '@/components/tags/page-tags-picker'
import { workspaceStore } from '@/stores/workspace-store'

export const Route = createFileRoute('/page/$pageId')({ component: PageRoute })

function PageRoute() {
  const { pageId } = Route.useParams()
  const navigate = useNavigate()
  const pages = useStore(workspaceStore, (state) => state.pages)
  const status = useStore(workspaceStore, (state) => state.status)
  const page = pages.find((row) => row.id === pageId)
  const [headerHovered, setHeaderHovered] = useState(false)

  useEffect(() => {
    setHeaderHovered(false)
  }, [pageId])

  useEffect(() => {
    if (status === 'loaded' && !page) {
      navigate({ to: '/' })
    }
  }, [status, page, navigate])

  if (!page) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <p className="text-body-md text-muted-foreground">Carregando página…</p>
      </div>
    )
  }

  return (
    <div key={page.id} className="flex h-full flex-col gap-6 pt-9">
      <div className="flex flex-col gap-3">
        {page.banner_url && (
          <PageBanner
            pageId={page.id}
            bannerUrl={page.banner_url}
            bannerPositionY={page.banner_position_y}
          />
        )}
        <div
          className="flex flex-col items-start gap-2"
          onMouseEnter={() => setHeaderHovered(true)}
          onMouseLeave={() => setHeaderHovered(false)}
        >
          <div className="flex items-center gap-2">
            <PageIconPicker
              pageId={page.id}
              iconEmoji={page.icon_emoji}
              iconImageUrl={page.icon_image_url}
              forceVisible={headerHovered}
            />
            {!page.banner_url && (
              <AddBannerButton pageId={page.id} forceVisible={headerHovered} />
            )}
          </div>
          <h1 className="text-headline-lg text-foreground">{page.title}</h1>
          <PageTagsPicker pageId={page.id} />
        </div>
      </div>
      <PageEditor key={page.id} pageId={page.id} content={page.content} />
      <BacklinksPanel key={page.id} pageId={page.id} />
    </div>
  )
}
