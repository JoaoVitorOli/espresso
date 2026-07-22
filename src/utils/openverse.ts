export type OpenverseImage = {
  id: string
  title: string
  thumbnailUrl: string
  imageUrl: string
}

export async function searchOpenverseImages(query: string): Promise<OpenverseImage[]> {
  if (!query.trim()) return []

  try {
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=20`
    const response = await fetch(url)
    if (!response.ok) return []

    const data = (await response.json()) as {
      results?: { id: string; title: string; thumbnail: string; url: string }[]
    }

    return (data.results ?? []).map((result) => ({
      id: result.id,
      title: result.title,
      thumbnailUrl: result.thumbnail,
      imageUrl: result.url,
    }))
  } catch {
    return []
  }
}
