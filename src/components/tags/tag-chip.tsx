import { XIcon } from 'lucide-react'

type TagChipProps = {
  label: string
  onRemove?: () => void
}

function TagChip({ label, onRemove }: TagChipProps) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-label-sm text-primary">
      {label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remover tag ${label}`}
          className="rounded-full transition-opacity duration-150 hover:opacity-70"
        >
          <XIcon className="size-3" />
        </button>
      )}
    </span>
  )
}

export { TagChip }
