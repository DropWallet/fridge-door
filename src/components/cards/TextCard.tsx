import { useRef, useEffect, useState } from 'react'
import type { Card, TextCardContent } from '../../lib/types'

interface TextCardProps {
  card: Card
  isEditing?: boolean
  onSave?: (content: TextCardContent) => void
  onCancel?: () => void
}

/** Text note card — display or inline edit (FigJam-style). Same size in view and edit. */
export function TextCard({ card, isEditing = false, onSave, onCancel }: TextCardProps) {
  const text = card.type === 'text' ? (card.content as TextCardContent).text : ''
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [editValue, setEditValue] = useState(text)

  // Sync local edit value when card text changes (e.g. from another user)
  useEffect(() => {
    setEditValue(text)
  }, [text])

  // Auto-resize textarea to fit content
  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.min(textarea.scrollHeight, 384)}px` // max-h-sm = 384px
    }
  }

  // Focus and select when entering edit mode
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      const textarea = textareaRef.current
      textarea.focus()
      // Use rAF to ensure value is rendered before selecting
      requestAnimationFrame(() => {
        textarea.select()
        adjustTextareaHeight()
      })
    }
  }, [isEditing])

  const handleBlur = () => {
    if (editValue !== text) {
      onSave?.({ text: editValue })
    } else {
      onCancel?.()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      setEditValue(text)
      onCancel?.()
    }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      onSave?.({ text: editValue })
    }
  }

  const stopPropagation = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation()
  }

  const baseClass = 'bg-card text-card-foreground rounded-lg shadow-md p-3 min-w-[120px] max-w-3xs'

  if (isEditing) {
    return (
      <div
        className={baseClass}
        onMouseDown={stopPropagation}
        onPointerDown={stopPropagation}
      >
        <textarea
          ref={textareaRef}
          value={editValue}
          onChange={(e) => {
            setEditValue(e.target.value)
            adjustTextareaHeight()
          }}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="w-full min-h-[20px] max-h-96 bg-transparent text-sm resize-none outline-none block overflow-y-auto placeholder:text-weak"
          placeholder="Start typing"
          rows={1}
        />
      </div>
    )
  }

  return (
    <div className={`${baseClass} max-h-96 overflow-y-auto break-words`}>
      <p className="text-sm whitespace-pre-wrap">{text || 'New note'}</p>
    </div>
  )
}
