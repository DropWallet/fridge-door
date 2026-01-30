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

export type PathCardContent = {
  points: Array<{ x: number; y: number }>
  strokeWidth?: number
  /** Original drawing bounding-box size; used for SVG viewBox so the stroke scales with the card. */
  originalWidth: number
  originalHeight: number
}

export type CardContent = TextCardContent | LinkCardContent | ImageCardContent | PathCardContent

export type CardType = 'text' | 'link' | 'image' | 'path'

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
