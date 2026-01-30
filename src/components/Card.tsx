import { useRef } from 'react'
import Draggable from 'react-draggable'
import type { Card as CardType } from '../lib/types'
import { TextCard } from './cards/TextCard'

interface CardProps {
  card: CardType
  onPositionChange?: (id: string, x: number, y: number) => void
  onDragStart?: (id: string) => void
  onMoveEnd?: (id: string, x: number, y: number) => void
  onCardClick?: (id: string) => void
}

/** Wrapper that positions a card, supports drag, and renders the correct card type. */
export function Card({ card, onPositionChange, onDragStart, onMoveEnd, onCardClick }: CardProps) {
  const position = { x: card.x_pos, y: card.y_pos }
  const hasDraggedRef = useRef(false)

  const handleClick = () => {
    if (!hasDraggedRef.current) {
      onCardClick?.(card.id)
    }
    hasDraggedRef.current = false
  }

  return (
    <Draggable
      position={position}
      onStart={() => onDragStart?.(card.id)}
      onDrag={(_e, data) => {
        hasDraggedRef.current = true
        onPositionChange?.(card.id, data.x, data.y)
      }}
      onStop={(_e, data) => {
        onPositionChange?.(card.id, data.x, data.y)
        onMoveEnd?.(card.id, data.x, data.y)
      }}
    >
      <div
        className="absolute cursor-grab active:cursor-grabbing"
        style={{
          width: card.width,
          height: card.height,
          zIndex: card.z_index,
        }}
        onClick={handleClick}
      >
        {card.type === 'text' && <TextCard card={card} />}
      </div>
    </Draggable>
  )
}
