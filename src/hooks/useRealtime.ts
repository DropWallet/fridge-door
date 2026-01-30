import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { Card } from '../lib/types'

function num(v: unknown): number | undefined {
  if (v === null || v === undefined) return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

function rowToCard(row: Record<string, unknown>): Card {
  return {
    id: row.id as string,
    type: row.type as Card['type'],
    content: row.content as Card['content'],
    x_pos: num(row.x_pos) ?? 0,
    y_pos: num(row.y_pos) ?? 0,
    width: num(row.width),
    height: num(row.height),
    z_index: num(row.z_index) ?? 0,
  }
}

/** Build partial card updates from payload; only includes present keys, with numbers coerced. */
function payloadToUpdates(row: Record<string, unknown>): Partial<Card> {
  const updates: Partial<Card> = {}
  if (row.type !== undefined) updates.type = row.type as Card['type']
  if (row.content !== undefined) updates.content = row.content as Card['content']
  if (row.x_pos !== undefined) { const v = num(row.x_pos); if (v !== undefined) updates.x_pos = v }
  if (row.y_pos !== undefined) { const v = num(row.y_pos); if (v !== undefined) updates.y_pos = v }
  if (row.width !== undefined) { const v = num(row.width); updates.width = v }
  if (row.height !== undefined) { const v = num(row.height); updates.height = v }
  if (row.z_index !== undefined) { const v = num(row.z_index); if (v !== undefined) updates.z_index = v }
  return updates
}

export interface RealtimePayload {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE'
  new: Record<string, unknown> | null
  old: Record<string, unknown> | null
}

/**
 * Subscribe to cards table for a board. Applies INSERT/UPDATE/DELETE to setCards.
 * Ignores remote UPDATEs for the card currently being dragged (draggingCardIdRef.current).
 */
export function useRealtime(
  boardId: string | null,
  setCards: React.Dispatch<React.SetStateAction<Card[]>>,
  draggingCardIdRef: React.MutableRefObject<string | null>
) {
  useEffect(() => {
    const client = supabase
    if (!client || !boardId) return

    const channel = client
      .channel(`cards:${boardId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cards',
          filter: `board_id=eq.${boardId}`,
        },
        (payload: RealtimePayload) => {
          const draggingId = draggingCardIdRef.current
          if (payload.eventType === 'INSERT' && payload.new) {
            setCards((prev) => {
              const card = rowToCard(payload.new as Record<string, unknown>)
              if (prev.some((c) => c.id === card.id)) return prev
              return [...prev, card]
            })
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            console.log('[Realtime UPDATE]', payload.new)
            const raw = payload.new as Record<string, unknown>
            if (raw.id === draggingId) return
            const id = raw.id as string
            const updates = payloadToUpdates(raw)
            setCards((prev) =>
              prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
            )
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const id = payload.old.id as string
            setCards((prev) => prev.filter((c) => c.id !== id))
          }
        }
      )
      .subscribe()

    return () => {
      client.removeChannel(channel)
    }
  }, [boardId, setCards, draggingCardIdRef])
}
