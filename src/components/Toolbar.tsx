interface ToolbarProps {
  onAddTextCard: () => void
}

/** Floating "+ Add" for adding a text card */
export function Toolbar({ onAddTextCard }: ToolbarProps) {
  return (
    <div className="fixed bottom-6 right-6 z-10">
      <button
        type="button"
        onClick={onAddTextCard}
        className="bg-card text-card-foreground rounded-full shadow-lg px-4 py-3 font-medium hover:bg-surface-elevated active:scale-95 transition"
      >
        + Add note
      </button>
    </div>
  )
}
