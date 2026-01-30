import type { Card } from '../lib/types'
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../config/constants'
import { Card as CardComponent } from './Card'

interface CanvasProps {
  cards: Card[]
  selectedCardId?: string | null
  onCardMove?: (id: string, x: number, y: number) => void
  onDragStart?: (id: string) => void
  onMoveEnd?: (id: string, x: number, y: number) => void
  onCardClick?: (id: string) => void
  onCardDoubleClick?: (id: string) => void
  onCanvasClick?: () => void
  onDoubleClickCanvas?: (x: number, y: number) => void
  onResize?: (id: string, width: number, height: number) => void
}

/** The draggable board area — one board = one canvas */
export function Canvas({
  cards,
  selectedCardId,
  onCardMove,
  onDragStart,
  onMoveEnd,
  onCardClick,
  onCardDoubleClick,
  onCanvasClick,
  onDoubleClickCanvas,
  onResize,
}: CanvasProps) {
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
      className="relative bg-surface-mid rounded-lg overflow-hidden"
      style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
      onClick={handleCanvasClick}
      onDoubleClick={handleCanvasDoubleClick}
    >
      {cards.map((card) => (
        <CardComponent
          key={card.id}
          card={card}
          isSelected={card.id === selectedCardId}
          onPositionChange={onCardMove}
          onDragStart={onDragStart}
          onMoveEnd={onMoveEnd}
          onCardClick={onCardClick}
          onCardDoubleClick={onCardDoubleClick}
          onResize={onResize}
        />
      ))}
    </div>
  )
}
