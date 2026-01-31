import { useState, useEffect, useCallback, useRef } from 'react'
import { Canvas } from './components/Canvas'
import { Toolbar } from './components/Toolbar'
import { ThemeToggle } from './components/theme-toggle'
import { AddLinkDialog } from './components/AddLinkDialog'
import { BoardGate } from './components/BoardGate'
import { BoardMenu } from './components/BoardMenu'
import { supabase } from './lib/supabase'
import { MOCK_CARDS } from './lib/mockData'
import type { Card } from './lib/types'
import type { TextCardContent, LinkCardContent, PathCardContent } from './lib/types'
import { fetchLinkMetadata } from './lib/fetchLinkMetadata'
import {
  DEFAULT_CARD_WIDTH,
  DEFAULT_CARD_HEIGHT,
  DEFAULT_LINK_CARD_WIDTH,
  DEFAULT_LINK_CARD_HEIGHT,
} from './config/constants'
import { useAuth } from './hooks/useAuth'
import { useCards } from './hooks/useCards'
import { useRealtime } from './hooks/useRealtime'

const CURRENT_BOARD_KEY = 'fridge-door-current-board-id'

function App() {
  const [cards, setCards] = useState<Card[]>(MOCK_CARDS)
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [showAddLinkDialog, setShowAddLinkDialog] = useState(false)
  const [toolMode, setToolMode] = useState<'select' | 'pen' | 'addNote'>('select')
  const draggingCardIdRef = useRef<string | null>(null)
  const viewportCenterRef = useRef<{ x: number; y: number } | null>(null)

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

  useEffect(() => {
    if (!imageError) return
    const t = setTimeout(() => setImageError(null), 6000)
    return () => clearTimeout(t)
  }, [imageError])

  useEffect(() => {
    if (selectedCardId && !cards.some((c) => c.id === selectedCardId)) {
      setSelectedCardId(null)
      if (editingCardId === selectedCardId) setEditingCardId(null)
    }
  }, [selectedCardId, editingCardId, cards])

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

  const handleResize = useCallback(
    (id: string, width: number, height: number) => {
      const w = Math.round(width)
      const h = Math.round(height)
      setCards((prev) =>
        prev.map((c) => (c.id === id ? { ...c, width: w, height: h } : c))
      )
      if (supabase && currentBoardId) {
        cardsApi.updateCard(id, { width: w, height: h }).catch((err) => {
          console.error('[Fridge Door] updateCard (resize) failed:', err)
        })
      }
    },
    [currentBoardId, cardsApi]
  )

  const handleStrokeComplete = useCallback(
    (points: Array<{ x: number; y: number }>) => {
      if (points.length < 2) return

      const xs = points.map((p) => p.x)
      const ys = points.map((p) => p.y)
      const minX = Math.min(...xs)
      const minY = Math.min(...ys)
      const maxX = Math.max(...xs)
      const maxY = Math.max(...ys)
      const padding = 4
      const x_pos = Math.round(minX - padding)
      const y_pos = Math.round(minY - padding)
      const width = Math.round(maxX - minX + padding * 2)
      const height = Math.round(maxY - minY + padding * 2)
      const relativePoints = points.map((p) => ({
        x: p.x - x_pos,
        y: p.y - y_pos,
      }))
      const content: PathCardContent = {
        points: relativePoints,
        originalWidth: width,
        originalHeight: height,
      }

      if (supabase && currentBoardId) {
        cardsApi
          .createCard(currentBoardId, {
            type: 'path',
            content,
            x_pos,
            y_pos,
            width,
            height,
            z_index: 0,
          })
          .then((newCard) => {
            setCards((prev) => [...prev, newCard])
            setSelectedCardId(newCard.id)
          })
          .catch((err) => console.error('[Fridge Door] createCard (path) failed:', err))
      } else {
        const newCard: Card = {
          id: `new-${Date.now()}`,
          type: 'path',
          content,
          x_pos,
          y_pos,
          width,
          height,
          z_index: 0,
        }
        setCards((prev) => [...prev, newCard])
        setSelectedCardId(newCard.id)
      }
    },
    [currentBoardId, cardsApi]
  )

  const handleOpenAddLinkDialog = useCallback(() => {
    setShowAddLinkDialog(true)
  }, [])

  const handleAddLinkSubmit = useCallback(
    (trimmed: string) => {
      const content: LinkCardContent = { url: trimmed }
      if (supabase && currentBoardId) {
        cardsApi
          .createCard(currentBoardId, {
            type: 'link',
            content,
            x_pos: 100,
            y_pos: 100,
            width: DEFAULT_LINK_CARD_WIDTH,
            height: DEFAULT_LINK_CARD_HEIGHT,
            z_index: 0,
          })
          .then((newCard) => {
            setCards((prev) => [...prev, newCard])
            setSelectedCardId(newCard.id)
            fetchLinkMetadata(trimmed).then((meta) => {
              if (meta.title || meta.description || meta.image) {
                const updatedContent: LinkCardContent = {
                  url: trimmed,
                  title: meta.title,
                  description: meta.description,
                  image: meta.image,
                }
                setCards((prev) =>
                  prev.map((c) =>
                    c.id === newCard.id ? { ...c, content: updatedContent } : c
                  )
                )
                cardsApi.updateCard(newCard.id, { content: updatedContent }).catch((err) => {
                  console.error('[Fridge Door] updateCard (link metadata) failed:', err)
                })
              }
            })
          })
          .catch((err) => console.error('[Fridge Door] createCard (link) failed:', err))
      } else {
        const newCard: Card = {
          id: `new-${Date.now()}`,
          type: 'link',
          content,
          x_pos: 100,
          y_pos: 100,
          width: DEFAULT_LINK_CARD_WIDTH,
          height: DEFAULT_LINK_CARD_HEIGHT,
          z_index: 0,
        }
        setCards((prev) => [...prev, newCard])
        setSelectedCardId(newCard.id)
        fetchLinkMetadata(trimmed).then((meta) => {
          if (meta.title || meta.description || meta.image) {
            const updatedContent: LinkCardContent = {
              url: trimmed,
              title: meta.title,
              description: meta.description,
              image: meta.image,
            }
            setCards((prev) =>
              prev.map((c) =>
                c.id === newCard.id ? { ...c, content: updatedContent } : c
              )
            )
          }
        })
      }
    },
    [currentBoardId, cardsApi]
  )

  const handleAddImageCard = useCallback(
    (file: File) => {
      setImageError(null)
      if (!supabase || !currentBoardId) {
        setImageError('Not connected to a board. Sign in and join or create a board first.')
        return
      }

      // Get natural image dimensions first to preserve aspect ratio
      const img = new Image()
      const objectUrl = URL.createObjectURL(file)
      img.onload = () => {
        URL.revokeObjectURL(objectUrl)
        const naturalWidth = img.naturalWidth
        const naturalHeight = img.naturalHeight

        // Scale to fit max-width of 384px (max-w-sm) while preserving aspect ratio
        const maxWidth = 384
        let width = naturalWidth
        let height = naturalHeight
        if (width > maxWidth) {
          const scale = maxWidth / width
          width = maxWidth
          height = Math.round(height * scale)
        }

        // Place at viewport center (card center = viewport center)
        const center = viewportCenterRef.current
        const x = center ? Math.round(center.x - width / 2) : 100
        const y = center ? Math.round(center.y - height / 2) : 100

        cardsApi
          .uploadImage(currentBoardId, file)
          .then((storagePath) =>
            cardsApi.createCard(currentBoardId, {
              type: 'image',
              content: { storage_path: storagePath },
              x_pos: x,
              y_pos: y,
              width,
              height,
              z_index: 0,
            })
          )
          .then((newCard) => {
            setCards((prev) => [...prev, newCard])
            setSelectedCardId(newCard.id)
          })
          .catch((err) => {
            console.error('[Fridge Door] add image failed:', err)
            const msg = err?.message ?? ''
            setImageError(
              /bucket.*not found|not found|404/i.test(msg)
                ? "Bucket not found. Create a public bucket named 'card-images' in Supabase: Dashboard → Storage → New bucket. See supabase/README.md step 7."
                : msg || 'Failed to add image. Check supabase/README.md step 7 (card-images bucket and policy).'
            )
          })
      }
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl)
        setImageError('Failed to read image file.')
      }
      img.src = objectUrl
    },
    [currentBoardId, cardsApi]
  )

  // Paste image from clipboard (Cmd/Ctrl+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const el = document.activeElement
      if (el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || (el as HTMLElement)?.isContentEditable) return
      const dt = e.clipboardData
      if (!dt) return
      let file: File | null = null
      for (let i = 0; i < dt.items.length; i++) {
        const item = dt.items[i]
        if (item.type.startsWith('image/')) {
          file = item.getAsFile()
          break
        }
      }
      if (!file && dt.files.length > 0) {
        const f = dt.files[0]
        if (f.type.startsWith('image/')) file = f
      }
      if (file) {
        e.preventDefault()
        handleAddImageCard(file)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [handleAddImageCard])

  const handleAddTextCardAt = useCallback(
    (x: number, y: number) => {
      if (supabase && currentBoardId) {
        cardsApi
          .createCard(currentBoardId, {
            type: 'text',
            content: { text: '' },
            x_pos: x,
            y_pos: y,
            width: DEFAULT_CARD_WIDTH,
            height: DEFAULT_CARD_HEIGHT,
            z_index: 0,
          })
          .then((newCard) => {
            setCards((prev) => [...prev, newCard])
            setSelectedCardId(newCard.id)
            setEditingCardId(newCard.id)
          })
          .catch((err) => console.error('[Fridge Door] createCard (double-click) failed:', err))
      } else {
        const newCard: Card = {
          id: `new-${Date.now()}`,
          type: 'text',
          content: { text: '' },
          x_pos: x,
          y_pos: y,
          width: DEFAULT_CARD_WIDTH,
          height: DEFAULT_CARD_HEIGHT,
          z_index: 0,
        }
        setCards((prev) => [...prev, newCard])
        setSelectedCardId(newCard.id)
        setEditingCardId(newCard.id)
      }
    },
    [currentBoardId, cardsApi]
  )

  const handleCardClick = useCallback((id: string) => {
    setSelectedCardId(id)
  }, [])

  const handleCardDoubleClick = useCallback((id: string) => {
    const card = cards.find((c) => c.id === id)
    if (card?.type === 'text') setEditingCardId(id)
  }, [cards])

  const handleCancelEdit = useCallback(() => {
    setEditingCardId(null)
  }, [])

  const handleDeleteSelected = useCallback(() => {
    if (!selectedCardId) return
    setCards((prev) => prev.filter((c) => c.id !== selectedCardId))
    if (editingCardId === selectedCardId) setEditingCardId(null)
    setSelectedCardId(null)
    if (supabase) {
      cardsApi.deleteCard(selectedCardId).catch((err) => {
        console.error('[Fridge Door] deleteCard failed:', err)
      })
    }
  }, [selectedCardId, editingCardId, cardsApi])

  const handleBringForward = useCallback(() => {
    if (!selectedCardId || cards.length === 0) return
    const selected = cards.find((c) => c.id === selectedCardId)
    if (!selected) return
    const currentZ = selected.z_index ?? 0
    const higher = cards
      .filter((c) => (c.z_index ?? 0) > currentZ)
      .map((c) => c.z_index ?? 0)
    const newZ = higher.length > 0 ? Math.min(...higher) : currentZ + 1
    if (newZ === currentZ) return
    setCards((prev) =>
      prev.map((c) => (c.id === selectedCardId ? { ...c, z_index: newZ } : c))
    )
    if (supabase) {
      cardsApi.updateCard(selectedCardId, { z_index: newZ }).catch((err) => {
        console.error('[Fridge Door] updateCard (z_index) failed:', err)
      })
    }
  }, [selectedCardId, cards, cardsApi])

  const handleSendBackward = useCallback(() => {
    if (!selectedCardId || cards.length === 0) return
    const selected = cards.find((c) => c.id === selectedCardId)
    if (!selected) return
    const currentZ = selected.z_index ?? 0
    const lower = cards
      .filter((c) => (c.z_index ?? 0) < currentZ)
      .map((c) => c.z_index ?? 0)
    const newZ = lower.length > 0 ? Math.max(...lower) : Math.max(0, currentZ - 1)
    if (newZ === currentZ) return
    setCards((prev) =>
      prev.map((c) => (c.id === selectedCardId ? { ...c, z_index: newZ } : c))
    )
    if (supabase) {
      cardsApi.updateCard(selectedCardId, { z_index: newZ }).catch((err) => {
        console.error('[Fridge Door] updateCard (z_index) failed:', err)
      })
    }
  }, [selectedCardId, cards, cardsApi])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (toolMode === 'addNote') {
          setToolMode('select')
          e.preventDefault()
        }
        return
      }
      const el = document.activeElement
      const inInput = el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA'
      if (e.key === ']' && (e.metaKey || e.ctrlKey)) {
        if (!inInput && selectedCardId) {
          e.preventDefault()
          handleBringForward()
        }
        return
      }
      if (e.key === '[' && (e.metaKey || e.ctrlKey)) {
        if (!inInput && selectedCardId) {
          e.preventDefault()
          handleSendBackward()
        }
        return
      }
      if (e.key !== 'Delete' && e.key !== 'Backspace') return
      if (inInput) return
      e.preventDefault()
      handleDeleteSelected()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleDeleteSelected, handleBringForward, handleSendBackward, toolMode, selectedCardId])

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
    <div className="fixed inset-0 bg-background">
      <Canvas
        cards={cards}
        selectedCardId={selectedCardId}
        editingCardId={editingCardId}
        toolMode={toolMode}
        onCardMove={handleCardMove}
        onDragStart={supabase ? handleDragStart : undefined}
        onMoveEnd={supabase && currentBoardId ? handleMoveEnd : undefined}
        onCardClick={handleCardClick}
        onCardDoubleClick={handleCardDoubleClick}
        onCanvasClick={() => setSelectedCardId(null)}
        onDoubleClickCanvas={toolMode === 'select' ? handleAddTextCardAt : undefined}
        onAddNoteAtPosition={
          toolMode === 'addNote'
            ? (x, y) => {
                handleAddTextCardAt(x, y)
                setToolMode('select')
              }
            : undefined
        }
        onStrokeComplete={handleStrokeComplete}
        onResize={supabase && currentBoardId ? handleResize : undefined}
        onSaveTextCard={handleSaveCard}
        onCancelEdit={handleCancelEdit}
        viewportCenterRef={viewportCenterRef}
      />
      <ThemeToggle />
      <Toolbar
        toolMode={toolMode}
        onToolModeChange={setToolMode}
        onAddTextCard={() => setToolMode('addNote')}
        onAddLinkCard={handleOpenAddLinkDialog}
        onAddImageCard={handleAddImageCard}
      />
      {imageError && (
        <div
          className="fixed bottom-16 left-1/2 -translate-x-1/2 z-20 max-w-md px-4 py-2 rounded-lg bg-error/90 text-error-foreground text-sm shadow-lg"
          role="alert"
        >
          {imageError}
          <button
            type="button"
            onClick={() => setImageError(null)}
            className="ml-2 underline focus:outline-none"
            aria-label="Dismiss"
          >
            Dismiss
          </button>
        </div>
      )}
      {supabase && currentBoard && (
        <BoardMenu
          currentBoard={currentBoard}
          onCopyInviteCode={() => {}}
          onLeaveBoard={handleLeaveBoard}
          onJoinAnother={handleJoinBoard}
        />
      )}
      {showAddLinkDialog && (
        <AddLinkDialog
          open={showAddLinkDialog}
          onClose={() => setShowAddLinkDialog(false)}
          onSubmit={handleAddLinkSubmit}
        />
      )}
    </div>
  )
}

export default App
