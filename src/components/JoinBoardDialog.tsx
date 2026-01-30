import { useRef, useEffect, useState } from 'react'
import { Button } from './ui/button'

interface JoinBoardDialogProps {
  open: boolean
  onClose: () => void
  onSubmit: (inviteCode: string) => Promise<string>
}

/** Dialog for entering an invite code to join another board. */
export function JoinBoardDialog({ open, onClose, onSubmit }: JoinBoardDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [joining, setJoining] = useState(false)

  useEffect(() => {
    if (open) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = inputRef.current?.value?.trim()
    if (!code || joining) return
    setJoining(true)
    try {
      await onSubmit(code)
      onClose()
    } finally {
      setJoining(false)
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
      aria-labelledby="join-board-title"
    >
      <div
        className="bg-card text-card-foreground rounded-lg shadow-xl p-4 w-full max-w-md border border-border"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="join-board-title" className="text-lg font-semibold text-foreground mb-1">
          Join another board
        </h2>
        <p className="text-sm text-muted-foreground mb-3">
          Enter the invite code from the board you want to join.
        </p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="join-board-code" className="sr-only">
            Invite code
          </label>
          <input
            ref={inputRef}
            id="join-board-code"
            type="text"
            placeholder="e.g. JAZZ-42"
            className="w-full border border-input rounded-md px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 bg-background mb-4"
            autoComplete="off"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="default" disabled={joining}>
              {joining ? 'Joining…' : 'Join'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
