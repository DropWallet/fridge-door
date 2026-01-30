import type { Card, TextCardContent } from '../lib/types'

interface CardEditorProps {
  card: Card
  onSave: (content: TextCardContent) => void
  onClose: () => void
}

/** Modal for editing card content. MVP: text only. */
export function CardEditor({ card, onSave, onClose }: CardEditorProps) {
  const text = card.type === 'text' ? (card.content as TextCardContent).text : ''

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const form = e.target as HTMLFormElement
    const input = form.querySelector('textarea') as HTMLTextAreaElement
    if (input?.value != null) {
      onSave({ text: input.value })
    }
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-modal flex items-center justify-center bg-black/40"
      onClick={onClose}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-card text-card-foreground rounded-lg shadow-xl p-4 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <label htmlFor="card-text" className="block text-sm font-medium text-foreground mb-1">
            Edit note
          </label>
          <textarea
            id="card-text"
            defaultValue={text}
            rows={4}
            className="w-full border border-input rounded-md p-2 text-foreground focus:ring-2 focus:ring-offset-0 focus:ring-ring"
            autoFocus
          />
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-muted-foreground hover:bg-muted rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 bg-primary text-primary-foreground rounded hover:bg-primary-hover"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
