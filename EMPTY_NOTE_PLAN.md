# Note Editing UX Improvements

## Goals
1. **New notes**: Start with empty text + placeholder (not "New note")
2. **Existing notes**: All text highlighted when entering edit mode, so typing replaces it

---

## Part 1: Empty New Notes

### Changes (4 lines in App.tsx)

**handleAddTextCard (lines 207 & 224):**
```diff
- content: { text: 'New note' },
+ content: { text: '' },
```

**handleAddTextCardAt (lines 379 & 396):**
```diff
- content: { text: 'New note' },
+ content: { text: '' },
```

---

## Part 2: Select All Text When Editing Existing Notes

### Current Code (TextCard.tsx)
```tsx
useEffect(() => {
  if (isEditing && textareaRef.current) {
    textareaRef.current.focus()
    textareaRef.current.select()  // May have timing issue with controlled input
  }
}, [isEditing])
```

### Fix - Use requestAnimationFrame for timing
```tsx
useEffect(() => {
  if (isEditing && textareaRef.current) {
    const textarea = textareaRef.current
    textarea.focus()
    // Use rAF to ensure value is rendered before selecting
    requestAnimationFrame(() => {
      textarea.select()
    })
  }
}, [isEditing])
```

---

## Files to Modify
- `src/App.tsx` - 4 changes (empty text for new cards)
- `src/components/cards/TextCard.tsx` - Fix select timing

## Verification
1. Click "+ Note" → Empty card with placeholder, cursor ready
2. Type → Placeholder disappears, text appears
3. Double-click existing note with text → All text highlighted
4. Type → Replaces all text
5. Click away → Saves new text
