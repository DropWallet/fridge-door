import { useState, useCallback } from 'react'
import type { Board } from '../lib/types'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { JoinBoardDialog } from './JoinBoardDialog'

interface BoardMenuProps {
  currentBoard: Board | null
  onCopyInviteCode: (code: string) => void
  onLeaveBoard: (boardId: string) => Promise<void>
  onJoinAnother: (inviteCode: string) => Promise<string>
}

const iconButtonClass =
  'flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-sm hover:bg-surface-elevated focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background'

export function BoardMenu({
  currentBoard,
  onCopyInviteCode,
  onLeaveBoard,
  onJoinAnother,
}: BoardMenuProps) {
  const [showJoinDialog, setShowJoinDialog] = useState(false)
  const [copyFeedback, setCopyFeedback] = useState(false)
  const [leaving, setLeaving] = useState(false)

  const handleCopy = useCallback(() => {
    if (!currentBoard?.invite_code) return
    navigator.clipboard.writeText(currentBoard.invite_code).then(() => {
      onCopyInviteCode(currentBoard.invite_code)
      setCopyFeedback(true)
      setTimeout(() => setCopyFeedback(false), 1500)
    })
  }, [currentBoard, onCopyInviteCode])

  const handleLeave = useCallback(async () => {
    if (!currentBoard || leaving) return
    if (!window.confirm('Leave this board? You can rejoin later with the invite code.')) return
    setLeaving(true)
    try {
      await onLeaveBoard(currentBoard.id)
    } finally {
      setLeaving(false)
    }
  }, [currentBoard, leaving, onLeaveBoard])

  if (!currentBoard) return null

  return (
    <>
      <div className="fixed top-4 left-4 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={iconButtonClass}
              aria-label="Board menu"
            >
              <HamburgerIcon className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="bottom" sideOffset={8}>
            <DropdownMenuItem onClick={handleCopy}>
              {copyFeedback ? 'Copied!' : 'Copy invite code'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleLeave} disabled={leaving}>
              {leaving ? 'Leaving…' : 'Leave board'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setShowJoinDialog(true)}>
              Join another board
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {showJoinDialog && (
        <JoinBoardDialog
          open={showJoinDialog}
          onClose={() => setShowJoinDialog(false)}
          onSubmit={onJoinAnother}
        />
      )}
    </>
  )
}

function HamburgerIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}
