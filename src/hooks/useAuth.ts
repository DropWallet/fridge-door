import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Board } from '../lib/types'

export interface UseAuthResult {
  user: { id: string } | null
  boards: Board[]
  loading: boolean
  error: string | null
  createBoard: (name: string) => Promise<Board>
  joinBoard: (inviteCode: string) => Promise<string>
  leaveBoard: (boardId: string) => Promise<void>
  refetchBoards: () => Promise<void>
}

export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<{ id: string } | null>(null)
  const [boards, setBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchBoards = useCallback(async () => {
    if (!supabase || !user) {
      setBoards([])
      return
    }
    setError(null)
    const { data, error: e } = await supabase
      .from('board_members')
      .select('board_id, boards(id, name, invite_code, created_at)')
      .eq('user_id', user.id)
    if (e) {
      setError(e.message)
      setBoards([])
      return
    }
    type Row = { board_id: string; boards: Board | Board[] | null }
    const list = (data ?? []).flatMap((row: Row) => {
      const b = row.boards
      return Array.isArray(b) ? b : b ? [b] : []
    })
    setBoards(list)
  }, [user])

  useEffect(() => {
    const client = supabase
    if (!client) {
      setLoading(false)
      return
    }
    let mounted = true
    client.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return
      if (session?.user) {
        setUser({ id: session.user.id })
      } else {
        client.auth.signInAnonymously().then(({ data, error: e }) => {
          if (!mounted) return
          if (e) {
            setError(e.message)
            setLoading(false)
            return
          }
          if (data?.user) setUser({ id: data.user.id })
          setLoading(false)
        })
        return
      }
      setLoading(false)
    })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    if (!user) return
    fetchBoards()
  }, [user, fetchBoards])

  useEffect(() => {
    const client = supabase
    if (!client) return
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { id: session.user.id } : null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const createBoard = useCallback(async (name: string): Promise<Board> => {
    if (!supabase) throw new Error('Supabase not configured')
    setError(null)
    const { data, error: e } = await supabase.rpc('create_board', { p_name: name })
    if (e) {
      setError(e.message)
      throw e
    }
    const board = data as Board
    setBoards((prev) => (prev.some((b) => b.id === board.id) ? prev : [...prev, board]))
    return board
  }, [])

  const joinBoard = useCallback(async (inviteCode: string): Promise<string> => {
    if (!supabase) throw new Error('Supabase not configured')
    setError(null)
    const { data, error: e } = await supabase.rpc('join_board', {
      p_invite_code: inviteCode.trim().toUpperCase(),
    })
    if (e) {
      setError(e.message)
      throw e
    }
    const boardId = data as string
    await fetchBoards()
    return boardId
  }, [fetchBoards])

  const leaveBoard = useCallback(async (boardId: string): Promise<void> => {
    if (!supabase) throw new Error('Supabase not configured')
    setError(null)
    const { error: e } = await supabase
      .from('board_members')
      .delete()
      .eq('board_id', boardId)
    if (e) {
      setError(e.message)
      throw e
    }
    await fetchBoards()
  }, [fetchBoards])

  const refetchBoards = useCallback(async () => {
    await fetchBoards()
  }, [fetchBoards])

  return {
    user,
    boards,
    loading,
    error,
    createBoard,
    joinBoard,
    leaveBoard,
    refetchBoards,
  }
}
