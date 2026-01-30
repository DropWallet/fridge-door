import type { Card } from '../lib/types'
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../config/constants'
import { Card as CardComponent } from './Card'

interface CanvasProps {
  cards: Card[]
  onCardMove?: (id: string, x: number, y: number) => void
  onDragStart?: (id: string) => void
  onMoveEnd?: (id: string, x: number, y: number) => void
  onCardClick?: (id: string) => void
  onDoubleClickCanvas?: (x: number, y: number) => void
}

/** The draggable board area — one board = one canvas */
export function Canvas({
  cards,
  onCardMove,
  onDragStart,
  onMoveEnd,
  onCardClick,
  onDoubleClickCanvas,
}: CanvasProps) {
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
      onDoubleClick={handleCanvasDoubleClick}
    >
      {cards.map((card) => (
        <CardComponent
          key={card.id}
          card={card}
          onPositionChange={onCardMove}
          onDragStart={onDragStart}
          onMoveEnd={onMoveEnd}
          onCardClick={onCardClick}
        />
      ))}
    </div>
  )
}
