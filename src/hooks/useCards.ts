import { useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Card } from '../lib/types'

/** Map DB row to Card (snake_case → same shape; we use same names in DB) */
function rowToCard(row: Record<string, unknown>): Card {
  return {
    id: row.id as string,
    type: row.type as Card['type'],
    content: row.content as Card['content'],
    x_pos: (row.x_pos as number) ?? 0,
    y_pos: (row.y_pos as number) ?? 0,
    width: row.width as number | undefined,
    height: row.height as number | undefined,
    z_index: (row.z_index as number) ?? 0,
  }
}

export interface UseCardsResult {
  fetchCards: (boardId: string) => Promise<Card[]>
  createCard: (boardId: string, card: Omit<Card, 'id'>) => Promise<Card>
  updateCard: (id: string, updates: Partial<Pick<Card, 'content' | 'x_pos' | 'y_pos' | 'width' | 'height' | 'z_index'>>) => Promise<void>
  deleteCard: (id: string) => Promise<void>
  /** Upload file to card-images bucket; returns storage path for use in image card content. */
  uploadImage: (boardId: string, file: File) => Promise<string>
}

export function useCards(): UseCardsResult {
  const fetchCards = useCallback(async (boardId: string): Promise<Card[]> => {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('cards')
      .select('id, type, content, x_pos, y_pos, width, height, z_index')
      .eq('board_id', boardId)
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map(rowToCard)
  }, [])

  const createCard = useCallback(
    async (boardId: string, card: Omit<Card, 'id'>): Promise<Card> => {
      if (!supabase) throw new Error('Supabase not configured')
      const {
        data: { user },
      } = await supabase.auth.getUser()
      const { data, error } = await supabase
        .from('cards')
        .insert({
          board_id: boardId,
          type: card.type,
          content: card.content,
          x_pos: card.x_pos,
          y_pos: card.y_pos,
          width: card.width ?? null,
          height: card.height ?? null,
          z_index: card.z_index,
          created_by: user?.id ?? null,
        })
        .select('id, type, content, x_pos, y_pos, width, height, z_index')
        .single()
      if (error) throw error
      return rowToCard(data)
    },
    []
  )

  const updateCard = useCallback(
    async (
      id: string,
      updates: Partial<Pick<Card, 'content' | 'x_pos' | 'y_pos' | 'width' | 'height' | 'z_index'>>
    ): Promise<void> => {
      if (!supabase) throw new Error('Supabase not configured')
      const { error } = await supabase.from('cards').update(updates).eq('id', id)
      if (error) throw error
    },
    []
  )

  const deleteCard = useCallback(async (id: string): Promise<void> => {
    if (!supabase) throw new Error('Supabase not configured')
    const { error } = await supabase.from('cards').delete().eq('id', id)
    if (error) throw error
  }, [])

  const uploadImage = useCallback(async (boardId: string, file: File): Promise<string> => {
    if (!supabase) throw new Error('Supabase not configured')
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `${boardId}/${crypto.randomUUID()}.${ext}`
    const { error } = await supabase.storage.from('card-images').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    })
    if (error) throw error
    return path
  }, [])

  return { fetchCards, createCard, updateCard, deleteCard, uploadImage }
}
