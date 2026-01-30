# Canvas Pan Implementation Plan

## Goal
Expand the canvas from 2000×2000 to 4000×3000 and add drag-to-pan on canvas background. No zoom, no Space key, no infinite canvas.

---

## Current State
- Canvas: fixed 2000×2000px div with `overflow-hidden`
- Cards positioned via react-draggable in canvas coords
- `getCanvasPoint()` converts mouse→canvas coords (no pan offset)
- Pen and double-click use canvas coords directly

---

## Implementation

### 1. Constants (`src/config/constants.ts`)
```ts
export const CANVAS_WIDTH = 4000   // was 2000
export const CANVAS_HEIGHT = 3000  // was 2000
```

### 2. Canvas Structure (`src/components/Canvas.tsx`)

**Add state:**
```tsx
const [panX, setPanX] = useState(0)
const [panY, setPanY] = useState(0)
const [isPanning, setIsPanning] = useState(false)
const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 })
const viewportRef = useRef<HTMLDivElement>(null)
```

**Viewport wrapper:** Wrap existing content in a viewport div. Pan, click, and double-click handlers go on the **inner** div so `e.target === e.currentTarget` when clicking empty canvas (not on a card).
```tsx
// Outer: viewport (visible area, overflow hidden)
<div
  ref={viewportRef}
  className="relative bg-surface-mid rounded-lg overflow-hidden"
  style={{ width: '100%', height: 'calc(100vh - 8rem)', maxWidth: CANVAS_WIDTH, maxHeight: CANVAS_HEIGHT }}
>
  {/* Inner: board (full canvas size, transformed by pan); handlers here */}
  <div
    ref={canvasRef}
    className="absolute top-0 left-0"
    style={{
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      transform: `translate(${panX}px, ${panY}px)`,
    }}
    onMouseDown={handleCanvasMouseDown}
    onClick={handleCanvasClick}
    onDoubleClick={handleCanvasDoubleClick}
  >
    {/* cards and drawing SVG here */}
  </div>
</div>
```

### 3. Pan Handlers

Single mousedown handler: start pan (when on background and not pen) or start pen drawing.
```tsx
const handleCanvasMouseDown = (e: React.MouseEvent) => {
  if (e.target !== e.currentTarget) return  // clicked a card
  if (toolMode === 'pen') {
    // pen: handled by existing handlePenMouseDown (or call it here)
    return
  }
  setIsPanning(true)
  panStartRef.current = { x: e.clientX, y: e.clientY, panX, panY }
}
```

useEffect(() => {
  if (!isPanning) return

  const handlePanMove = (e: MouseEvent) => {
    const dx = e.clientX - panStartRef.current.x
    const dy = e.clientY - panStartRef.current.y

    // Get viewport dimensions
    const viewport = viewportRef.current
    const viewportWidth = viewport?.clientWidth ?? CANVAS_WIDTH
    const viewportHeight = viewport?.clientHeight ?? CANVAS_HEIGHT

    // Clamp pan so canvas doesn't pan beyond edges
    const newPanX = Math.min(0, Math.max(-(CANVAS_WIDTH - viewportWidth), panStartRef.current.panX + dx))
    const newPanY = Math.min(0, Math.max(-(CANVAS_HEIGHT - viewportHeight), panStartRef.current.panY + dy))
    setPanX(newPanX)
    setPanY(newPanY)
  }

  const handlePanEnd = () => {
    setIsPanning(false)
  }

  window.addEventListener('mousemove', handlePanMove)
  window.addEventListener('mouseup', handlePanEnd)
  return () => {
    window.removeEventListener('mousemove', handlePanMove)
    window.removeEventListener('mouseup', handlePanEnd)
  }
}, [isPanning])
```

### 4. Update Coordinate Conversion

Account for pan offset in `getCanvasPoint`:
```tsx
const getCanvasPoint = useCallback((clientX: number, clientY: number) => {
  const el = viewportRef.current
  if (!el) return null
  const rect = el.getBoundingClientRect()
  // Viewport coords, then subtract pan to get canvas/world coords
  return {
    x: clientX - rect.left - panX,
    y: clientY - rect.top - panY,
  }
}, [panX, panY])
```

### 5. Update Double-Click Handler

Use `getCanvasPoint` instead of inline calculation:
```tsx
const handleCanvasDoubleClick = (e: React.MouseEvent) => {
  if (e.target !== e.currentTarget) return
  const point = getCanvasPoint(e.clientX, e.clientY)
  if (point) onDoubleClickCanvas?.(point.x, point.y)
}
```

### 6. Prevent Click-to-Deselect After Pan

Track if we actually panned:
```tsx
const hasPannedRef = useRef(false)

// In pan move handler:
hasPannedRef.current = true

// In pan end:
setTimeout(() => { hasPannedRef.current = false }, 0)

// In handleCanvasClick:
const handleCanvasClick = (e: React.MouseEvent) => {
  if (e.target !== e.currentTarget) return
  if (hasPannedRef.current) return
  onCanvasClick?.()
}
```

### 7. Cursor Styling

Use `cursor-grab` when not panning (so users discover drag-to-pan); `cursor-grabbing` while panning. Apply to the inner div (canvas).
```tsx
className={`... ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
```
(When toolMode === 'pen', pen cursor takes precedence on the inner div.)

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/config/constants.ts` | Bump CANVAS_WIDTH to 4000, CANVAS_HEIGHT to 3000 |
| `src/components/Canvas.tsx` | Viewport wrapper, pan state, pan handlers, update getCanvasPoint |

---

## Verification

1. Canvas is larger (can place cards beyond old 2000×2000 bounds)
2. Drag on empty canvas background → pans the view
3. Pan stops at edges (can't pan past content)
4. Click card → still selects (not blocked by pan)
5. Drag card → still moves card (not confused with pan)
6. Double-click canvas → creates note at correct world position
7. Pen tool → draws at correct world position
8. Realtime sync still works (card positions unchanged in DB)

---

## Not Included (Future)

- Zoom (wheel to scale)
- Space+drag to pan
- Infinite canvas (allow any x/y)
- Minimap
- Pan persistence (save last view position)
