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
  toolMode?: 'select' | 'pen'
  onCardMove?: (id: string, x: number, y: number) => void
  onDragStart?: (id: string) => void
  onMoveEnd?: (id: string, x: number, y: number) => void
  onCardClick?: (id: string) => void
  onCardDoubleClick?: (id: string) => void
  onCanvasClick?: () => void
  onDoubleClickCanvas?: (x: number, y: number) => void
  onStrokeComplete?: (points: Array<{ x: number; y: number }>) => void
  onResize?: (id: string, width: number, height: number) => void
  onSaveTextCard?: (id: string, content: TextCardContent) => void
  onCancelEdit?: () => void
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
  onStrokeComplete,
  onResize,
  onSaveTextCard,
  onCancelEdit,
}: CanvasProps) {
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentPoints, setCurrentPoints] = useState<Array<{ x: number; y: number }>>([])
  const canvasRef = useRef<HTMLDivElement>(null)
  const strokeSubmittedRef = useRef(false)
  const onStrokeCompleteRef = useRef(onStrokeComplete)
  onStrokeCompleteRef.current = onStrokeComplete

  const getCanvasPoint = useCallback((clientX: number, clientY: number) => {
    const el = canvasRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    return { x: clientX - rect.left, y: clientY - rect.top }
  }, [])

  const handlePenMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (toolMode !== 'pen' || e.target !== e.currentTarget) return
    const point = getCanvasPoint(e.clientX, e.clientY)
    if (point) {
      strokeSubmittedRef.current = false
      setCurrentPoints([point])
      setIsDrawing(true)
    }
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

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onCanvasClick?.()
  }

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      onDoubleClickCanvas?.(x, y)
    }
  }

  return (
    <div
      ref={canvasRef}
      className={`relative bg-surface-mid rounded-lg overflow-hidden ${toolMode === 'pen' ? 'cursor-crosshair' : ''}`}
      style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
      onClick={handleCanvasClick}
      onDoubleClick={handleCanvasDoubleClick}
      onMouseDown={handlePenMouseDown}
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
  )
}
