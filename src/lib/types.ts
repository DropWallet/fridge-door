/** Board (from Supabase) */
export interface Board {
  id: string
  name: string
  invite_code: string
  created_at: string
}

/** Card content by type (matches plan JSONB shape) */
export type TextCardContent = { text: string }
export type LinkCardContent = {
  url: string
  title?: string
  description?: string
  image?: string
}
export type ImageCardContent = { storage_path: string; alt?: string }

export type CardContent = TextCardContent | LinkCardContent | ImageCardContent

export type CardType = 'text' | 'link' | 'image'

export interface Card {
  id: string
  type: CardType
  content: CardContent
  x_pos: number
  y_pos: number
  width?: number
  height?: number
  z_index: number
}
