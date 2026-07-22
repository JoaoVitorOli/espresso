import { invoke, isTauri } from '@tauri-apps/api/core'

type AttachmentKind = 'audio' | 'file' | 'image' | 'video'

const MB = 1024 * 1024

const MAX_ATTACHMENT_BYTES: Record<AttachmentKind, number> = {
  audio: 50 * MB,
  file: 20 * MB,
  image: 10 * MB,
  video: 50 * MB,
}

const ATTACHMENT_ACCEPT: Record<AttachmentKind, string> = {
  audio: 'audio/*',
  file: '.pdf,.txt,.epub,.md,.csv,.json,.doc,.docx,.odt,.zip',
  image: 'image/*',
  video: 'video/*',
}

function attachmentSizeError(kind: AttachmentKind, size: number): string | null {
  if (size <= 0) return 'O arquivo está vazio.'
  const limit = MAX_ATTACHMENT_BYTES[kind]
  if (size > limit) {
    return `O arquivo excede o limite de ${Math.floor(limit / MB)} MB.`
  }
  return null
}

function pickFile(kind: AttachmentKind): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = ATTACHMENT_ACCEPT[kind]
    input.onchange = () => resolve(input.files?.[0] ?? null)
    input.oncancel = () => resolve(null)
    input.click()
  })
}

async function saveAttachment(file: File): Promise<string> {
  if (!isTauri()) return URL.createObjectURL(file)

  const bytes = await file.arrayBuffer()
  return invoke<string>('save_attachment', bytes, {
    headers: {
      'x-file-name': encodeURIComponent(file.name),
      'x-content-type': file.type || 'application/octet-stream',
    },
  })
}

async function pickAttachment(
  kind: AttachmentKind,
): Promise<{ error?: string; name: string; url?: string } | null> {
  const file = await pickFile(kind)
  if (!file) return null

  const sizeError = attachmentSizeError(kind, file.size)
  if (sizeError) return { error: sizeError, name: file.name }

  const url = await saveAttachment(file)
  return { name: file.name, url }
}

type CleanupReport = {
  scanned: number
  referenced: number
  deleted: string[]
  failed: [string, string][]
}

async function cleanupUnusedAttachments(): Promise<CleanupReport> {
  return invoke<CleanupReport>('cleanup_unused_attachments')
}

export {
  ATTACHMENT_ACCEPT,
  attachmentSizeError,
  cleanupUnusedAttachments,
  MAX_ATTACHMENT_BYTES,
  pickAttachment,
}
export type { AttachmentKind, CleanupReport }
