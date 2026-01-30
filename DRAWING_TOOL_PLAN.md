# Drawing Tool Implementation Plan

## Overview
Add a pen tool that lets users draw strokes on the canvas. Each stroke becomes a card with `type: 'path'`, making it selectable, movable, and resizable like other cards. Transparent background so strokes appear directly on the canvas.

---

## Data Model

**New type in `types.ts`:**
```ts
export type PathCardContent = {
  points: Array<{ x: number; y: number }>  // relative to card position
  strokeColor?: string                      // optional, default to foreground
  strokeWidth?: number                      // optional, default 2
}

export type CardContent = TextCardContent | LinkCardContent | ImageCardContent | PathCardContent
export type CardType = 'text' | 'link' | 'image' | 'path'
```

**Storage:** Points stored relative to bounding box origin. Card's `x_pos`, `y_pos` = bbox min; `width`, `height` = bbox size.

---

## Implementation Steps

### 1. Types (`src/lib/types.ts`)
- Add `PathCardContent` type
- Add `'path'` to `CardType` union
- Add to `CardContent` union

### 2. PathCard Component (`src/components/cards/PathCard.tsx`)
```tsx
interface PathCardProps {
  card: Card
  fillParent?: boolean  // for ResizableBox compatibility
}

export function PathCard({ card, fillParent = false }: PathCardProps) {
  const content = card.content as PathCardContent
  const pathData = pointsToSvgPath(content.points)

  // Original bbox dimensions (stored in content or card)
  const originalWidth = card.width ?? 100
  const originalHeight = card.height ?? 100

  return (
    <div className={fillParent ? 'w-full h-full' : ''} style={{ width: originalWidth, height: originalHeight }}>
      <svg
        viewBox={`0 0 ${originalWidth} ${originalHeight}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        className="pointer-events-none"
      >
        <path
          d={pathData}
          stroke="currentColor"
          strokeWidth={content.strokeWidth ?? 2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    </div>
  )
}

function pointsToSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y} L ${points[0].x} ${points[0].y}`

  // Smooth bezier curves through points
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length - 1; i++) {
    const xc = (points[i].x + points[i + 1].x) / 2
    const yc = (points[i].y + points[i + 1].y) / 2
    d += ` Q ${points[i].x} ${points[i].y}, ${xc} ${yc}`
  }
  d += ` L ${points[points.length - 1].x} ${points[points.length - 1].y}`
  return d
}
```

### 3. Update Card.tsx
Add path card rendering (transparent, no shadow):
```tsx
{card.type === 'path' && (
  card.width && card.height ? (
    <ResizableBox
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
```

**Note:** Path cards should NOT have the card background styles (no `bg-card`, `shadow-md`, `rounded-lg`). May need conditional styling in Card.tsx wrapper.

### 4. Tool Mode State (`App.tsx`)
```tsx
type ToolMode = 'select' | 'pen'
const [toolMode, setToolMode] = useState<ToolMode>('select')
```

### 5. Toolbar Update (`Toolbar.tsx`)
Add pen toggle button:
```tsx
interface ToolbarProps {
  // ... existing props
  toolMode: 'select' | 'pen'
  onToolModeChange: (mode: 'select' | 'pen') => void
}

// In render:
<Button
  variant={toolMode === 'pen' ? 'default' : 'outline'}
  size="sm"
  onClick={() => onToolModeChange(toolMode === 'pen' ? 'select' : 'pen')}
  className="h-7 min-h-[28px] rounded-full shadow-lg"
>
  {toolMode === 'pen' ? '✓ Pen' : 'Pen'}
</Button>
```

### 6. Canvas Drawing Logic (`Canvas.tsx`)
Add drawing state machine:
```tsx
interface CanvasProps {
  // ... existing props
  toolMode: 'select' | 'pen'
  onStrokeComplete?: (points: Array<{ x: number; y: number }>) => void
}

// In component:
const [isDrawing, setIsDrawing] = useState(false)
const [currentPoints, setCurrentPoints] = useState<Array<{ x: number; y: number }>>([])
const MIN_DISTANCE = 3  // Point sampling threshold

const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
  if (toolMode !== 'pen') return
  if (e.target !== e.currentTarget) return  // Only on canvas background

  const rect = e.currentTarget.getBoundingClientRect()
  const point = { x: e.clientX - rect.left, y: e.clientY - rect.top }
  setCurrentPoints([point])
  setIsDrawing(true)
}

const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
  if (!isDrawing || toolMode !== 'pen') return

  const rect = e.currentTarget.getBoundingClientRect()
  const point = { x: e.clientX - rect.left, y: e.clientY - rect.top }

  // Sample: only add if far enough from last point
  const last = currentPoints[currentPoints.length - 1]
  const dist = Math.hypot(point.x - last.x, point.y - last.y)
  if (dist >= MIN_DISTANCE) {
    setCurrentPoints(prev => [...prev, point])
  }
}

const handleMouseUp = () => {
  if (!isDrawing) return
  setIsDrawing(false)

  if (currentPoints.length >= 2) {
    onStrokeComplete?.(currentPoints)
  }
  setCurrentPoints([])
}

// Render in-progress stroke:
{isDrawing && currentPoints.length > 0 && (
  <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 9999 }}>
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
```

### 7. App.tsx - Handle Stroke Complete
```tsx
const handleStrokeComplete = useCallback((points: Array<{ x: number; y: number }>) => {
  if (points.length < 2) return

  // Calculate bounding box
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const maxX = Math.max(...xs)
  const maxY = Math.max(...ys)

  // Add padding
  const padding = 4
  const x_pos = Math.round(minX - padding)
  const y_pos = Math.round(minY - padding)
  const width = Math.round(maxX - minX + padding * 2)
  const height = Math.round(maxY - minY + padding * 2)

  // Convert points to relative coordinates
  const relativePoints = points.map(p => ({
    x: p.x - x_pos,
    y: p.y - y_pos
  }))

  const content: PathCardContent = { points: relativePoints }

  if (supabase && currentBoardId) {
    cardsApi.createCard(currentBoardId, {
      type: 'path',
      content,
      x_pos,
      y_pos,
      width,
      height,
      z_index: 0,
    }).then(newCard => {
      setCards(prev => [...prev, newCard])
      setSelectedCardId(newCard.id)
      setToolMode('select')  // Switch back to select after drawing
    })
  }
}, [currentBoardId, cardsApi])
```

---

## Files to Modify/Create

| File | Action |
|------|--------|
| `src/lib/types.ts` | Add PathCardContent, update CardType/CardContent |
| `src/components/cards/PathCard.tsx` | **Create** - SVG stroke renderer |
| `src/components/Card.tsx` | Add path rendering, conditional transparent styling |
| `src/components/Canvas.tsx` | Add drawing state machine, tool mode prop |
| `src/components/Toolbar.tsx` | Add pen toggle button |
| `src/App.tsx` | Add toolMode state, handleStrokeComplete, pass props |

---

## Styling Notes

- Path cards: transparent background, no shadow, no border-radius
- Selection ring still appears on the bounding box when selected
- Cursor changes to crosshair when in pen mode
- Consider adding `.cursor-crosshair` class to canvas when `toolMode === 'pen'`

---

## Verification

1. Click Pen button → cursor changes, button shows active state
2. Draw on canvas → see stroke appear in real-time
3. Release mouse → stroke becomes a card, switches to select mode
4. Click the stroke → selection ring appears around bounding box
5. Drag the stroke → moves like other cards
6. Resize the stroke → scales proportionally
7. Press Delete → stroke is removed
8. Open second browser → stroke appears via realtime sync
