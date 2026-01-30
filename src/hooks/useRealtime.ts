import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { Card } from '../lib/types'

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
            if (payload.new.id === draggingId) return
            const card = rowToCard(payload.new as Record<string, unknown>)
            setCards((prev) =>
              prev.map((c) => (c.id === card.id ? card : c))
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
