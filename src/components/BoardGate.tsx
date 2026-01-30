import { useState } from 'react'
import type { Board } from '../lib/types'

interface BoardGateProps {
  onCreateBoard: (name: string) => Promise<Board>
  onJoinBoard: (inviteCode: string) => Promise<string>
  error: string | null
}

export function BoardGate({
  onCreateBoard,
  onJoinBoard,
  error,
}: BoardGateProps) {
  const [createName, setCreateName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = createName.trim() || 'Our Fridge'
    setLoading(true)
    setLocalError(null)
    try {
      await onCreateBoard(name)
      setCreateName('')
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to create board')
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = joinCode.trim()
    if (!code) return
    setLoading(true)
    setLocalError(null)
    try {
      await onJoinBoard(code)
      setJoinCode('')
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Invalid or expired code')
    } finally {
      setLoading(false)
    }
  }

  const err = localError ?? error

  return (
    <div className="flex flex-col items-center justify-center gap-8 p-6 max-w-md w-full">
      <h1 className="text-2xl font-semibold text-foreground">Fridge Door</h1>
      <p className="text-muted-foreground text-center text-sm">
        Create a board to start, or join one with a friend’s invite code.
      </p>
      {err && (
        <p className="text-error text-sm text-center" role="alert">
          {err}
        </p>
      )}
      <form onSubmit={handleCreate} className="flex flex-col gap-2 w-full">
        <label htmlFor="board-name" className="text-sm font-medium text-foreground">
          New board name
        </label>
        <input
          id="board-name"
          type="text"
          value={createName}
          onChange={(e) => setCreateName(e.target.value)}
          placeholder="Our Fridge"
          className="w-full border border-input rounded-md px-3 py-2 text-foreground bg-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading}
          className="mt-1 px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium hover:bg-primary-hover disabled:opacity-50"
        >
          Create board
        </button>
      </form>
      <div className="text-muted-foreground text-sm">or</div>
      <form onSubmit={handleJoin} className="flex flex-col gap-2 w-full">
        <label htmlFor="invite-code" className="text-sm font-medium text-foreground">
          Invite code
        </label>
        <input
          id="invite-code"
          type="text"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          placeholder="ABC-12"
          className="w-full border border-input rounded-md px-3 py-2 text-foreground bg-background focus:ring-2 focus:ring-ring focus:ring-offset-2 uppercase"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !joinCode.trim()}
          className="mt-1 px-4 py-2 bg-secondary text-secondary-foreground rounded-md font-medium hover:bg-secondary-hover disabled:opacity-50"
        >
          Join board
        </button>
      </form>
    </div>
  )
}
