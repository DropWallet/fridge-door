import { useState, useRef, useCallback, useEffect } from 'react'
import type { Card, TextCardContent } from '../lib/types'
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../config/constants'
import { Card as CardComponent } from './Card'

const MIN_DISTANCE = 3

function pointsToSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y} L ${points[0].x} ${points[0].y}`
  return points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ')
}

interface CanvasProps {
  cards: Card[]
  selectedCardId?: string | null
  editingCardId?: string | null
  toolMode?: 'select' | 'pen' | 'addNote'
  onCardMove?: (id: string, x: number, y: number) => void
  onDragStart?: (id: string) => void
  onMoveEnd?: (id: string, x: number, y: number) => void
  onCardClick?: (id: string) => void
  onCardDoubleClick?: (id: string) => void
  onCanvasClick?: () => void
  onDoubleClickCanvas?: (x: number, y: number) => void
  onAddNoteAtPosition?: (x: number, y: number) => void
  onStrokeComplete?: (points: Array<{ x: number; y: number }>) => void
  onResize?: (id: string, width: number, height: number) => void
  onSaveTextCard?: (id: string, content: TextCardContent) => void
  onCancelEdit?: () => void
  /** Optional ref updated with viewport center in canvas coords (for placing new cards). */
  viewportCenterRef?: React.MutableRefObject<{ x: number; y: number } | null>
}

/** The draggable board area — one board = one canvas */
export function Canvas({
  cards,
  selectedCardId,
  editingCardId,
  toolMode = 'select',
  onCardMove,
  onDragStart,
  onMoveEnd,
  onCardClick,
  onCardDoubleClick,
  onCanvasClick,
  onDoubleClickCanvas,
  onAddNoteAtPosition,
  onStrokeComplete,
  onResize,
  onSaveTextCard,
  onCancelEdit,
  viewportCenterRef,
}: CanvasProps) {
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentPoints, setCurrentPoints] = useState<Array<{ x: number; y: number }>>([])
  const [panX, setPanX] = useState(0)
  const [panY, setPanY] = useState(0)
  const [isPanning, setIsPanning] = useState(false)
  const viewportRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 })
  const hasPannedRef = useRef(false)
  const addNoteJustHandledRef = useRef(false)
  const strokeSubmittedRef = useRef(false)
  const onStrokeCompleteRef = useRef(onStrokeComplete)
  onStrokeCompleteRef.current = onStrokeComplete

  const getCanvasPoint = useCallback((clientX: number, clientY: number) => {
    const el = viewportRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    const vx = clientX - rect.left
    const vy = clientY - rect.top
    return { x: vx - panX, y: vy - panY }
  }, [panX, panY])

  const handlePenMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (toolMode !== 'pen' || e.target !== e.currentTarget) return
    const point = getCanvasPoint(e.clientX, e.clientY)
    if (point) {
      strokeSubmittedRef.current = false
      setCurrentPoints([point])
      setIsDrawing(true)
    }
  }

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    if (toolMode === 'pen') {
      handlePenMouseDown(e)
      return
    }
    if (toolMode === 'addNote') return
    setIsPanning(true)
    panStartRef.current = { x: e.clientX, y: e.clientY, panX, panY }
  }

  useEffect(() => {
    if (!isPanning) return

    const handlePanMove = (e: MouseEvent) => {
      hasPannedRef.current = true
      const dx = e.clientX - panStartRef.current.x
      const dy = e.clientY - panStartRef.current.y
      const viewport = viewportRef.current
      const viewportWidth = viewport?.clientWidth ?? CANVAS_WIDTH
      const viewportHeight = viewport?.clientHeight ?? CANVAS_HEIGHT
      const maxPanX = Math.min(0, -(CANVAS_WIDTH - viewportWidth))
      const maxPanY = Math.min(0, -(CANVAS_HEIGHT - viewportHeight))
      const newPanX = Math.min(0, Math.max(maxPanX, panStartRef.current.panX + dx))
      const newPanY = Math.min(0, Math.max(maxPanY, panStartRef.current.panY + dy))
      setPanX(newPanX)
      setPanY(newPanY)
    }

    const handlePanEnd = () => {
      setIsPanning(false)
      setTimeout(() => { hasPannedRef.current = false }, 0)
    }

    window.addEventListener('mousemove', handlePanMove)
    window.addEventListener('mouseup', handlePanEnd)
    return () => {
      window.removeEventListener('mousemove', handlePanMove)
      window.removeEventListener('mouseup', handlePanEnd)
    }
  }, [isPanning])

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    if (hasPannedRef.current) return
    if (toolMode === 'addNote') {
      const point = getCanvasPoint(e.clientX, e.clientY)
      if (point) {
        addNoteJustHandledRef.current = true
        onAddNoteAtPosition?.(point.x, point.y)
      }
      return
    }
    onCanvasClick?.()
  }

  useEffect(() => {
    if (!isDrawing) return

    const handleMove = (e: MouseEvent) => {
      const point = getCanvasPoint(e.clientX, e.clientY)
      if (!point) return
      setCurrentPoints((prev) => {
        if (prev.length === 0) return [point]
        const last = prev[prev.length - 1]
        const dist = Math.hypot(point.x - last.x, point.y - last.y)
        if (dist < MIN_DISTANCE) return prev
        return [...prev, point]
      })
    }

    const handleUp = () => {
      setIsDrawing(false)
      setCurrentPoints((prev) => {
        if (!strokeSubmittedRef.current && prev.length >= 2) {
          strokeSubmittedRef.current = true
          onStrokeCompleteRef.current?.(prev)
        }
        return []
      })
    }

    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
    return () => {
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
    }
  }, [isDrawing, getCanvasPoint])

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    if (addNoteJustHandledRef.current) {
      addNoteJustHandledRef.current = false
      return
    }
    const point = getCanvasPoint(e.clientX, e.clientY)
    if (point) onDoubleClickCanvas?.(point.x, point.y)
  }

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const viewport = viewportRef.current
      if (!viewport) return
      const vw = viewport.clientWidth
      const vh = viewport.clientHeight
      const maxPanX = Math.min(0, -(CANVAS_WIDTH - vw))
      const maxPanY = Math.min(0, -(CANVAS_HEIGHT - vh))
      setPanX((p) => Math.min(0, Math.max(maxPanX, p - e.deltaX)))
      setPanY((p) => Math.min(0, Math.max(maxPanY, p - e.deltaY)))
      e.preventDefault()
    },
    []
  )

  // Keep viewport center (in canvas coords) in ref for placing new cards
  useEffect(() => {
    if (!viewportCenterRef || !viewportRef.current) return
    const update = () => {
      const el = viewportRef.current
      if (!el) return
      const w = el.clientWidth
      const h = el.clientHeight
      viewportCenterRef.current = { x: w / 2 - panX, y: h / 2 - panY }
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [panX, panY, viewportCenterRef])

  return (
    <div
      ref={viewportRef}
      className="relative bg-background overflow-hidden w-full h-full"
      onWheel={handleWheel}
      style={{ touchAction: 'none' }}
    >
      <div
        ref={canvasRef}
        className={`absolute top-0 left-0 ${isPanning ? 'cursor-grabbing' : toolMode === 'pen' || toolMode === 'addNote' ? 'cursor-crosshair' : 'cursor-grab'}`}
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `translate(${panX}px, ${panY}px)`,
        }}
        onClick={handleCanvasClick}
        onDoubleClick={handleCanvasDoubleClick}
        onMouseDown={handleCanvasMouseDown}
      >
      {cards.map((card) => (
        <CardComponent
          key={card.id}
          card={card}
          isSelected={card.id === selectedCardId}
          isEditing={card.id === editingCardId}
          onPositionChange={onCardMove}
          onDragStart={onDragStart}
          onMoveEnd={onMoveEnd}
          onCardClick={onCardClick}
          onCardDoubleClick={onCardDoubleClick}
          onResize={onResize}
          onSaveTextCard={onSaveTextCard}
          onCancelEdit={onCancelEdit}
        />
      ))}
      {isDrawing && currentPoints.length > 0 && (
        <svg
          className="absolute left-0 top-0 pointer-events-none text-foreground"
          style={{ zIndex: 9999, width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
          viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
          preserveAspectRatio="none"
        >
          <path
            d={pointsToSvgPath(currentPoints)}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      )}
      </div>
    </div>
  )
}
