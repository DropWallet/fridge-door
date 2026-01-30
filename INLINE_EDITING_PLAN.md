# Inline Text Card Editing Plan

**Status: Implemented.** Text cards now use inline editing; the CardEditor modal is no longer rendered. Adaptations: FigJam-style white background when editing (`bg-white dark:bg-card`), cursor-text on card when editing, and auto-resize textarea. `CardEditor.tsx` kept for reference.

## Overview
Replace the modal-based text card editing with FigJam-style inline editing. When a text card is in edit mode, the card itself becomes editable directly on the canvas.

---

## Current Behavior

| Action | Result |
|--------|--------|
| Toolbar "+ Note" | Creates card at (100, 100), selects it. No editing. |
| Double-click canvas | Creates card at click position, selects it. No editing. |
| Double-click text card | Opens `CardEditor` modal with textarea |
| `TextCard` | Display only - `<p>` inside styled div |

**Existing infrastructure:**
- `editingCardId` state in App.tsx
- `handleSaveCard(id, content)` for persisting changes
- `handleCardDoubleClick` sets `editingCardId`

---

## Desired Behavior

| Action | Result |
|--------|--------|
| Toolbar "+ Note" | Creates card, **immediately enters edit mode** (cursor in textarea) |
| Double-click canvas | Creates card at position, **immediately enters edit mode** |
| Double-click text card | Card switches to inline edit mode (textarea replaces `<p>`) |
| Click away / blur | Saves and exits edit mode |
| Escape key | Cancels edit, reverts to original text |

---

## Implementation Steps

### 1. Update TextCard to Support Edit Mode

**File:** `src/components/cards/TextCard.tsx`

```tsx
import { useRef, useEffect, useState } from 'react'
import type { Card, TextCardContent } from '../../lib/types'

interface TextCardProps {
  card: Card
  isEditing?: boolean
  onSave?: (content: TextCardContent) => void
  onCancel?: () => void
}

export function TextCard({ card, isEditing = false, onSave, onCancel }: TextCardProps) {
  const text = card.type === 'text' ? (card.content as TextCardContent).text : ''
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [editValue, setEditValue] = useState(text)

  // Reset edit value when card text changes (e.g., from another user)
  useEffect(() => {
    setEditValue(text)
  }, [text])

  // Auto-focus when entering edit mode
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.select()
    }
  }, [isEditing])

  const handleBlur = () => {
    // Save on blur (clicking away)
    if (editValue !== text) {
      onSave?.({ text: editValue })
    } else {
      onCancel?.()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      setEditValue(text)  // Revert
      onCancel?.()
    }
    // Optional: Cmd/Ctrl+Enter to save
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      onSave?.({ text: editValue })
    }
  }

  // Prevent card drag when editing
  const stopPropagation = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation()
  }

  if (isEditing) {
    return (
      <div
        className="bg-card text-card-foreground rounded-lg shadow-md p-3 min-w-[120px] min-h-[60px]"
        onMouseDown={stopPropagation}
        onPointerDown={stopPropagation}
      >
        <textarea
          ref={textareaRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="w-full h-full min-h-[40px] bg-transparent text-sm resize-none outline-none"
          placeholder="Type something..."
        />
      </div>
    )
  }

  return (
    <div className="bg-card text-card-foreground rounded-lg shadow-md p-3 min-w-[120px] min-h-[60px] break-words">
      <p className="text-sm whitespace-pre-wrap">{text || 'New note'}</p>
    </div>
  )
}
```

### 2. Update Card.tsx to Pass Edit State

**File:** `src/components/Card.tsx`

Add props:
```tsx
interface CardProps {
  card: CardType
  isSelected?: boolean
  isEditing?: boolean  // NEW
  onPositionChange?: (id: string, x: number, y: number) => void
  onDragStart?: (id: string) => void
  onMoveEnd?: (id: string, x: number, y: number) => void
  onCardClick?: (id: string) => void
  onCardDoubleClick?: (id: string) => void
  onResize?: (id: string, width: number, height: number) => void
  onSaveTextCard?: (id: string, content: TextCardContent) => void  // NEW
  onCancelEdit?: () => void  // NEW
}
```

Pass to TextCard:
```tsx
{card.type === 'text' && (
  <TextCard
    card={card}
    isEditing={isEditing}
    onSave={(content) => onSaveTextCard?.(card.id, content)}
    onCancel={onCancelEdit}
  />
)}
```

**Important:** Disable drag when editing:
```tsx
<Draggable
  position={position}
  disabled={isEditing}  // Prevent drag while editing
  cancel=".react-resizable-handle"
  // ...
>
```

### 3. Update Canvas.tsx to Thread Props

**File:** `src/components/Canvas.tsx`

Add to interface:
```tsx
interface CanvasProps {
  // ... existing props
  editingCardId?: string | null
  onSaveTextCard?: (id: string, content: TextCardContent) => void
  onCancelEdit?: () => void
}
```

Pass to CardComponent:
```tsx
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
```

### 4. Update App.tsx

**File:** `src/App.tsx`

#### 4.1 Add cancel handler:
```tsx
const handleCancelEdit = useCallback(() => {
  setEditingCardId(null)
}, [])
```

#### 4.2 Modify handleSaveCard to clear editing state:
```tsx
const handleSaveCard = useCallback(
  (id: string, content: TextCardContent) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, content } : c))
    )
    setEditingCardId(null)  // Clear edit state after save
    if (supabase) {
      cardsApi.updateCard(id, { content }).catch((err) => {
        console.error('[Fridge Door] updateCard (content) failed:', err)
      })
    }
  },
  [cardsApi]
)
```

#### 4.3 Enter edit mode on new card creation:

In `handleAddTextCard`:
```tsx
.then((newCard) => {
  setCards((prev) => [...prev, newCard])
  setSelectedCardId(newCard.id)
  setEditingCardId(newCard.id)  // ADD: Enter edit mode
})
```

In `handleAddTextCardAt` (double-click canvas):
```tsx
.then((newCard) => {
  setCards((prev) => [...prev, newCard])
  setSelectedCardId(newCard.id)
  setEditingCardId(newCard.id)  // ADD: Enter edit mode
})
```

Same for local/mock mode branches.

#### 4.4 Pass props to Canvas:
```tsx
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
  onCanvasClick={() => {
    setSelectedCardId(null)
    // Note: Don't clear editingCardId here - blur handles that
  }}
  onDoubleClickCanvas={toolMode === 'select' ? handleAddTextCardAt : undefined}
  onStrokeComplete={handleStrokeComplete}
  onResize={supabase && currentBoardId ? handleResize : undefined}
  onSaveTextCard={handleSaveCard}
  onCancelEdit={handleCancelEdit}
/>
```

#### 4.5 Remove CardEditor modal:
Delete or comment out:
```tsx
{/* Remove this - we're using inline editing now
{editingCard && editingCard.type === 'text' && (
  <CardEditor
    card={editingCard}
    onSave={(content) => handleSaveCard(editingCard.id, content)}
    onClose={() => setEditingCardId(null)}
  />
)}
*/}
```

### 5. Prevent Click-to-Select When Clicking Inside Edit Mode

In `Card.tsx`, modify `handleClick`:
```tsx
const handleClick = () => {
  // Don't trigger selection if we're editing (clicking in textarea)
  if (isEditing) return
  if (!hasDraggedRef.current) {
    onCardClick?.(card.id)
  }
}
```

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/components/cards/TextCard.tsx` | Add edit mode with textarea, blur/escape handling |
| `src/components/Card.tsx` | Add `isEditing`, `onSaveTextCard`, `onCancelEdit` props; disable drag when editing |
| `src/components/Canvas.tsx` | Thread `editingCardId` and save/cancel callbacks |
| `src/App.tsx` | Enter edit mode on create, pass props to Canvas, remove modal |
| `src/components/CardEditor.tsx` | Can be deleted (optional, keep for reference) |

---

## Edge Cases & Polish

### Auto-resize Textarea
For a better UX, make the textarea auto-grow:
```tsx
const adjustHeight = () => {
  const textarea = textareaRef.current
  if (textarea) {
    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }
}

useEffect(() => {
  if (isEditing) adjustHeight()
}, [isEditing, editValue])

<textarea
  // ...
  onChange={(e) => {
    setEditValue(e.target.value)
    adjustHeight()
  }}
/>
```

### Click Outside to Save
The blur handler already covers this. When user clicks another card or the canvas, the textarea blurs and saves.

### Realtime Sync Conflict
If another user edits the same card while you're editing:
- Current: Your local `editValue` won't update mid-edit (good - prevents losing your work)
- On save: Your version overwrites theirs (last write wins)
- Could add: Warning if card changed while editing (future enhancement)

### Empty Note Handling
Option A: Save empty notes (current behavior)
Option B: Delete card if text is empty on blur
```tsx
const handleBlur = () => {
  if (editValue.trim() === '') {
    // Optional: delete the card instead of saving empty
    onDelete?.(card.id)
  } else if (editValue !== text) {
    onSave?.({ text: editValue })
  } else {
    onCancel?.()
  }
}
```

---

## Verification

1. Click "+ Note" → Card appears with cursor in textarea
2. Type text → Text appears in textarea
3. Click away → Text saves, card shows display mode
4. Double-click text card → Enters edit mode, text selected
5. Press Escape → Reverts to original text, exits edit mode
6. Press Cmd/Ctrl+Enter → Saves and exits edit mode
7. Drag card while NOT editing → Works normally
8. Try to drag card while editing → Drag is disabled
9. Open in two browsers → Create card in one, see it appear in other (not in edit mode there)

---

## Complexity: Low

- **Already exists:** `editingCardId` state, save handler, double-click to edit
- **New:** Thread state through Canvas → Card → TextCard, add textarea UI
- **Estimated time:** 1-2 hours for basic implementation, +1 hour for polish (auto-resize, etc.)
