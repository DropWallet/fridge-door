import { useState, useCallback } from 'react'
import { Button } from './ui/button'
import type { Board } from '../lib/types'

interface BoardControlsProps {
  currentBoard: Board | null
  onCopyInviteCode: (code: string) => void
  onLeaveBoard: (boardId: string) => Promise<void>
  onJoinAnother: (inviteCode: string) => Promise<string>
}

export function BoardControls({
  currentBoard,
  onCopyInviteCode,
  onLeaveBoard,
  onJoinAnother,
}: BoardControlsProps) {
  const [showJoin, setShowJoin] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [copyFeedback, setCopyFeedback] = useState(false)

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

  const handleJoinSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      const code = joinCode.trim()
      if (!code || joining) return
      setJoining(true)
      try {
        await onJoinAnother(code)
        setJoinCode('')
        setShowJoin(false)
      } finally {
        setJoining(false)
      }
    },
    [joinCode, joining, onJoinAnother]
  )

  if (!currentBoard) return null

  return (
    <div className="fixed bottom-6 left-6 z-10 flex flex-col gap-2">
      <div className="flex items-center gap-2 flex-wrap">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="h-7 min-h-[28px]"
        >
          {copyFeedback ? 'Copied!' : 'Copy invite code'}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleLeave}
          disabled={leaving}
          className="h-7 min-h-[28px]"
        >
          {leaving ? 'Leaving…' : 'Leave board'}
        </Button>
        {!showJoin ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowJoin(true)}
            className="h-7 min-h-[28px]"
          >
            Join another board
          </Button>
        ) : (
          <form
            onSubmit={handleJoinSubmit}
            className="flex items-center gap-2 bg-card border border-border rounded-md px-2 py-1.5 shadow-md"
          >
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Invite code"
              className="h-7 w-24 rounded border border-input bg-background px-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              autoFocus
            />
            <Button type="submit" size="sm" disabled={joining} className="h-7 min-h-[28px]">
              {joining ? 'Joining…' : 'Join'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => { setShowJoin(false); setJoinCode('') }}
              className="h-7 min-h-[28px]"
            >
              Cancel
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
