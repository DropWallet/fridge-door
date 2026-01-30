import { useState, useEffect, useCallback, useRef } from 'react'
import { Canvas } from './components/Canvas'
import { Toolbar } from './components/Toolbar'
import { ThemeToggle } from './components/theme-toggle'
import { CardEditor } from './components/CardEditor'
import { BoardGate } from './components/BoardGate'
import { BoardControls } from './components/BoardControls'
import { supabase } from './lib/supabase'
import { MOCK_CARDS } from './lib/mockData'
import type { Card } from './lib/types'
import type { TextCardContent } from './lib/types'
import { DEFAULT_CARD_WIDTH, DEFAULT_CARD_HEIGHT } from './config/constants'
import { useAuth } from './hooks/useAuth'
import { useCards } from './hooks/useCards'
import { useRealtime } from './hooks/useRealtime'

const CURRENT_BOARD_KEY = 'fridge-door-current-board-id'

function App() {
  const [cards, setCards] = useState<Card[]>(MOCK_CARDS)
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const draggingCardIdRef = useRef<string | null>(null)

  const auth = useAuth()
  const cardsApi = useCards()

  const currentBoardId =
    auth.boards.length > 0
      ? auth.boards.find(
          (b) =>
            b.id ===
            (typeof window !== 'undefined'
              ? localStorage.getItem(CURRENT_BOARD_KEY)
              : null)
        )?.id ??
        auth.boards[0]?.id ??
        null
      : null

  useRealtime(
    supabase && currentBoardId ? currentBoardId : null,
    setCards,
    draggingCardIdRef
  )

  useEffect(() => {
    if (typeof window !== 'undefined' && currentBoardId) {
      localStorage.setItem(CURRENT_BOARD_KEY, currentBoardId)
    }
  }, [currentBoardId])

  // When current board is no longer in boards (e.g. after leave), switch to first remaining or clear
  const boards = auth.boards
  useEffect(() => {
    if (typeof window === 'undefined' || !currentBoardId) return
    if (boards.length === 0) {
      localStorage.removeItem(CURRENT_BOARD_KEY)
      return
    }
    if (!boards.some((b) => b.id === currentBoardId)) {
      localStorage.setItem(CURRENT_BOARD_KEY, boards[0].id)
    }
  }, [boards, currentBoardId])

  useEffect(() => {
    if (!supabase || !currentBoardId) return
    let mounted = true
    cardsApi.fetchCards(currentBoardId).then((list) => {
      if (mounted) setCards(list)
    }).catch((err) => {
      if (mounted) setCards([])
      console.error('[Fridge Door] fetchCards failed:', err)
    })
    return () => {
      mounted = false
    }
  }, [currentBoardId, supabase])

  const handleCardMove = useCallback((id: string, x: number, y: number) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, x_pos: x, y_pos: y } : c))
    )
  }, [])

  const handleDragStart = useCallback((id: string) => {
    draggingCardIdRef.current = id
  }, [])

  const handleMoveEnd = useCallback(
    (id: string, x: number, y: number) => {
      draggingCardIdRef.current = null
      setCards((prev) =>
        prev.map((c) => (c.id === id ? { ...c, x_pos: x, y_pos: y } : c))
      )
      if (supabase && currentBoardId) {
        cardsApi.updateCard(id, { x_pos: x, y_pos: y }).catch((err) => {
          console.error('[Fridge Door] updateCard (position) failed:', err)
        })
      }
    },
    [currentBoardId, cardsApi]
  )

  const handleAddTextCard = useCallback(() => {
    if (supabase && currentBoardId) {
      cardsApi
        .createCard(currentBoardId, {
          type: 'text',
          content: { text: 'New note' },
          x_pos: 100,
          y_pos: 100,
          width: DEFAULT_CARD_WIDTH,
          height: DEFAULT_CARD_HEIGHT,
          z_index: 0,
        })
        .then((newCard) => setCards((prev) => [...prev, newCard]))
        .catch((err) => console.error('[Fridge Door] createCard (toolbar) failed:', err))
    } else {
      const newCard: Card = {
        id: `new-${Date.now()}`,
        type: 'text',
        content: { text: 'New note' },
        x_pos: 100,
        y_pos: 100,
        width: DEFAULT_CARD_WIDTH,
        height: DEFAULT_CARD_HEIGHT,
        z_index: 0,
      }
      setCards((prev) => [...prev, newCard])
    }
  }, [currentBoardId, cardsApi])

  const handleAddTextCardAt = useCallback(
    (x: number, y: number) => {
      if (supabase && currentBoardId) {
        cardsApi
          .createCard(currentBoardId, {
            type: 'text',
            content: { text: 'New note' },
            x_pos: x,
            y_pos: y,
            width: DEFAULT_CARD_WIDTH,
            height: DEFAULT_CARD_HEIGHT,
            z_index: 0,
          })
          .then((newCard) => setCards((prev) => [...prev, newCard]))
          .catch((err) => console.error('[Fridge Door] createCard (double-click) failed:', err))
      } else {
        const newCard: Card = {
          id: `new-${Date.now()}`,
          type: 'text',
          content: { text: 'New note' },
          x_pos: x,
          y_pos: y,
          width: DEFAULT_CARD_WIDTH,
          height: DEFAULT_CARD_HEIGHT,
          z_index: 0,
        }
        setCards((prev) => [...prev, newCard])
      }
    },
    [currentBoardId, cardsApi]
  )

  const handleCardClick = useCallback((id: string) => {
    setEditingCardId(id)
  }, [])

  const handleSaveCard = useCallback(
    (id: string, content: TextCardContent) => {
      setCards((prev) =>
        prev.map((c) => (c.id === id ? { ...c, content } : c))
      )
      setEditingCardId(null)
      if (supabase) {
        cardsApi.updateCard(id, { content }).catch((err) => {
          console.error('[Fridge Door] updateCard (content) failed:', err)
        })
      }
    },
    [cardsApi]
  )

  const handleCreateBoard = useCallback(
    async (name: string) => {
      const board = await auth.createBoard(name)
      if (typeof window !== 'undefined') {
        localStorage.setItem(CURRENT_BOARD_KEY, board.id)
      }
      return board
    },
    [auth]
  )

  const handleJoinBoard = useCallback(
    async (inviteCode: string) => {
      const boardId = await auth.joinBoard(inviteCode)
      if (typeof window !== 'undefined') {
        localStorage.setItem(CURRENT_BOARD_KEY, boardId)
      }
      return boardId
    },
    [auth]
  )

  const handleLeaveBoard = useCallback(
    async (boardId: string) => {
      await auth.leaveBoard(boardId)
    },
    [auth]
  )

  const currentBoard =
    currentBoardId != null
      ? auth.boards.find((b) => b.id === currentBoardId) ?? null
      : null

  const editingCard =
    editingCardId != null ? cards.find((c) => c.id === editingCardId) : null

  if (supabase) {
    if (auth.loading) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <p className="text-muted-foreground">Loading…</p>
        </div>
      )
    }
    if (auth.boards.length === 0) {
      return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
          <ThemeToggle />
          <BoardGate
            onCreateBoard={handleCreateBoard}
            onJoinBoard={handleJoinBoard}
            error={auth.error}
          />
        </div>
      )
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Canvas
        cards={cards}
        onCardMove={handleCardMove}
        onDragStart={supabase ? handleDragStart : undefined}
        onMoveEnd={supabase && currentBoardId ? handleMoveEnd : undefined}
        onCardClick={handleCardClick}
        onDoubleClickCanvas={handleAddTextCardAt}
      />
      <ThemeToggle />
      <Toolbar onAddTextCard={handleAddTextCard} />
      {supabase && currentBoard && (
        <BoardControls
          currentBoard={currentBoard}
          onCopyInviteCode={() => {}}
          onLeaveBoard={handleLeaveBoard}
          onJoinAnother={handleJoinBoard}
        />
      )}
      {editingCard && editingCard.type === 'text' && (
        <CardEditor
          card={editingCard}
          onSave={(content) => handleSaveCard(editingCard.id, content)}
          onClose={() => setEditingCardId(null)}
        />
      )}
    </div>
  )
}

export default App
