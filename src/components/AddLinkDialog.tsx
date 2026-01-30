import { useRef, useEffect } from 'react'
import { Button } from './ui/button'

interface AddLinkDialogProps {
  open: boolean
  onClose: () => void
  onSubmit: (url: string) => void
}

/** Dialog for pasting a link URL to add a link card. Uses theme and Button. */
export function AddLinkDialog({ open, onClose, onSubmit }: AddLinkDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [open])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = inputRef.current?.value?.trim()
    if (trimmed) {
      onSubmit(trimmed)
      onClose()
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-modal flex items-center justify-center bg-black/40"
      onClick={onClose}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-link-title"
    >
      <div
        className="bg-card text-card-foreground rounded-lg shadow-xl p-4 w-full max-w-md border border-border"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="add-link-title" className="text-lg font-semibold text-foreground mb-1">
          Add link
        </h2>
        <p className="text-sm text-muted-foreground mb-3">
          Paste the URL of the page you want to pin.
        </p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="add-link-url" className="sr-only">
            Link URL
          </label>
          <input
            ref={inputRef}
            id="add-link-url"
            type="url"
            placeholder="https://..."
            className="w-full border border-input rounded-md px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 bg-background"
            autoComplete="url"
          />
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="default">
              Add link
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
