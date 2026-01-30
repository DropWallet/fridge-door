import { useRef } from 'react'
import Draggable from 'react-draggable'
import { ResizableBox, type ResizeCallbackData } from 'react-resizable'
import type { Card as CardType, TextCardContent } from '../lib/types'
import { TextCard } from './cards/TextCard'
import { LinkCard } from './cards/LinkCard'
import { ImageCard } from './cards/ImageCard'
import { PathCard } from './cards/PathCard'
import 'react-resizable/css/styles.css'

interface CardProps {
  card: CardType
  isSelected?: boolean
  isEditing?: boolean
  onPositionChange?: (id: string, x: number, y: number) => void
  onDragStart?: (id: string) => void
  onMoveEnd?: (id: string, x: number, y: number) => void
  onCardClick?: (id: string) => void
  onCardDoubleClick?: (id: string) => void
  onResize?: (id: string, width: number, height: number) => void
  onSaveTextCard?: (id: string, content: TextCardContent) => void
  onCancelEdit?: () => void
}

/** Wrapper that positions a card, supports drag, and renders the correct card type. */
export function Card({ card, isSelected, isEditing = false, onPositionChange, onDragStart, onMoveEnd, onCardClick, onCardDoubleClick, onResize, onSaveTextCard, onCancelEdit }: CardProps) {
  const position = { x: card.x_pos, y: card.y_pos }
  const hasDraggedRef = useRef(false)

  // Default size for image cards
  const imageWidth = card.width ?? 200
  const imageHeight = card.height ?? 150

  const handleResizeStop = (_e: React.SyntheticEvent, data: ResizeCallbackData) => {
    onResize?.(card.id, data.size.width, data.size.height)
    // Select card after resize
    onCardClick?.(card.id)
  }

  const handleClick = () => {
    if (isEditing) return
    if (!hasDraggedRef.current) {
      onCardClick?.(card.id)
    }
  }

  const handleDoubleClick = () => {
    if (!hasDraggedRef.current) {
      onCardDoubleClick?.(card.id)
    }
  }

  return (
    <Draggable
      position={position}
      disabled={isEditing}
      cancel=".react-resizable-handle"
      onStart={() => onDragStart?.(card.id)}
      onDrag={(_e, data) => {
        hasDraggedRef.current = true
        onPositionChange?.(card.id, data.x, data.y)
      }}
      onStop={(_e, data) => {
        onPositionChange?.(card.id, data.x, data.y)
        onMoveEnd?.(card.id, data.x, data.y)
        // Select card after drag ends
        if (hasDraggedRef.current) {
          onCardClick?.(card.id)
        }
        hasDraggedRef.current = false
      }}
    >
      <div
        className={`absolute w-fit ${isEditing ? 'cursor-text' : 'cursor-grab active:cursor-grabbing'} ${card.type === 'path' ? '' : 'rounded-lg'} ${isSelected ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface-mid' : ''}`}
        style={{ zIndex: card.z_index }}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      >
        {card.type === 'text' && (
          <TextCard
            card={card}
            isEditing={isEditing}
            onSave={(content) => onSaveTextCard?.(card.id, content)}
            onCancel={onCancelEdit}
          />
        )}
        {card.type === 'link' && <LinkCard card={card} />}
        {card.type === 'path' && (
          card.width != null && card.height != null ? (
            <ResizableBox
              key={`path-${card.id}-${card.width}-${card.height}`}
              width={card.width}
              height={card.height}
              minConstraints={[20, 20]}
              lockAspectRatio={true}
              resizeHandles={isSelected ? ['se', 'sw', 'ne', 'nw'] : []}
              onResizeStop={handleResizeStop}
            >
              <PathCard card={card} fillParent />
            </ResizableBox>
          ) : (
            <PathCard card={card} />
          )
        )}
        {card.type === 'image' && (
          // Only use ResizableBox if user has set custom dimensions, otherwise show natural size
          card.width && card.height ? (
            <ResizableBox
              width={imageWidth}
              height={imageHeight}
              minConstraints={[80, 80]}
              lockAspectRatio={true}
              resizeHandles={isSelected ? ['se', 'sw', 'ne', 'nw'] : []}
              onResizeStop={handleResizeStop}
            >
              <ImageCard card={card} fillParent />
            </ResizableBox>
          ) : (
            <ImageCard card={card} />
          )
        )}
      </div>
    </Draggable>
  )
}
