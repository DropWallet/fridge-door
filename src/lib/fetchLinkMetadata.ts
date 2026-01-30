export interface LinkMetadata {
  title?: string
  description?: string
  image?: string
}

/**
 * Fetches Open Graph metadata for a URL using microlink.io API.
 * Returns title, description, and og:image if available.
 */
export async function fetchLinkMetadata(url: string): Promise<LinkMetadata> {
  try {
    const res = await fetch(
      `https://api.microlink.io?url=${encodeURIComponent(url)}`
    )

    if (!res.ok) {
      console.warn('Failed to fetch link metadata:', res.status)
      return {}
    }

    const json = await res.json()
    const data = json.data

    return {
      title: data?.title ?? undefined,
      description: data?.description ?? undefined,
      image: data?.image?.url ?? undefined,
    }
  } catch (error) {
    console.warn('Error fetching link metadata:', error)
    return {}
  }
}
