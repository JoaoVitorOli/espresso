import { invoke } from '@tauri-apps/api/core'

export type UnsplashImage = {
  id: string
  title: string
  thumbnailUrl: string
  imageUrl: string
}

export async function searchUnsplashImages(query: string): Promise<UnsplashImage[]> {
  if (!query.trim()) return []

  try {
    return await invoke<UnsplashImage[]>('search_unsplash_images', { query })
  } catch (error) {
    console.error('Busca no Unsplash falhou', error)
    return []
  }
}
