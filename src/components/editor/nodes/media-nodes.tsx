import { FileIcon } from 'lucide-react'
import type { TElement } from 'platejs'
import type { PlateElementProps } from 'platejs/react'
import { PlateElement, useSelected } from 'platejs/react'

import { AudioPlayer } from '@/components/media/audio-player'
import { VideoPlayer } from '@/components/media/video-player'
import { cn } from '@/lib/utils'

type TMediaElement = TElement & { name?: string; url: string }

function mediaFrame(selected: boolean) {
  return cn(
    'overflow-hidden rounded-xl transition-shadow duration-200',
    selected && 'ring-2 ring-primary',
  )
}

function VideoElement(props: PlateElementProps<TMediaElement>) {
  const selected = useSelected()

  return (
    <PlateElement {...props} className="my-3">
      <div contentEditable={false} className={mediaFrame(selected)}>
        <VideoPlayer src={props.element.url} />
      </div>
      {props.children}
    </PlateElement>
  )
}

function AudioElement(props: PlateElementProps<TMediaElement>) {
  const selected = useSelected()

  return (
    <PlateElement {...props} className="my-3">
      <div contentEditable={false}>
        <AudioPlayer
          src={props.element.url}
          className={cn(
            'transition-shadow duration-200',
            selected && 'ring-2 ring-primary',
          )}
        />
      </div>
      {props.children}
    </PlateElement>
  )
}

function FileElement(props: PlateElementProps<TMediaElement>) {
  const selected = useSelected()

  return (
    <PlateElement {...props} className="my-2">
      <a
        contentEditable={false}
        href={props.element.url}
        download={props.element.name}
        className={cn(
          'flex items-center gap-3 rounded-md bg-surface-container-low px-4 py-3 transition-[background-color,box-shadow] duration-200 hover:bg-surface-container-high',
          selected && 'ring-2 ring-primary',
        )}
      >
        <FileIcon className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate text-body-md text-foreground">
          {props.element.name ?? 'Arquivo'}
        </span>
      </a>
      {props.children}
    </PlateElement>
  )
}

export { AudioElement, FileElement, VideoElement }
