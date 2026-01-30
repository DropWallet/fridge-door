import { useMemo } from 'react'
import { supabase } from '../../lib/supabase'
import type { Card, ImageCardContent } from '../../lib/types'

interface ImageCardProps {
  card: Card
  /** When true, fills parent container (for ResizableBox). Otherwise uses natural sizing. */
  fillParent?: boolean
}

/** Image card — displays image from Supabase storage (card-images bucket). */
export function ImageCard({ card, fillParent = false }: ImageCardProps) {
  const content = card.type === 'image' ? (card.content as ImageCardContent) : null
  const publicUrl = useMemo(() => {
    if (!content?.storage_path || !supabase) return null
    const { data } = supabase.storage.from('card-images').getPublicUrl(content.storage_path)
    return data.publicUrl
  }, [content?.storage_path])

  if (!content?.storage_path) return null

  return (
    <div className={`bg-card rounded-lg shadow-md overflow-hidden ${fillParent ? 'w-full h-full' : 'inline-block'}`}>
      {publicUrl ? (
        <img
          src={publicUrl}
          alt={content.alt ?? 'Pinned image'}
          className={`block rounded-lg pointer-events-none select-none ${fillParent ? 'w-full h-full object-cover' : 'max-w-sm'}`}
          draggable={false}
        />
      ) : (
        <div className="flex items-center justify-center text-muted-foreground text-sm bg-muted min-h-[80px] min-w-[120px]">
          Image
        </div>
      )}
    </div>
  )
}
