import { useRef } from 'react'
import { Button } from './ui/button'

export type ToolMode = 'select' | 'pen'

interface ToolbarProps {
  toolMode: ToolMode
  onToolModeChange: (mode: ToolMode) => void
  onAddTextCard: () => void
  onAddLinkCard: () => void
  onAddImageCard: (file: File) => void
}

/** Floating add controls: tool mode (select/pen), note, link, image. */
export function Toolbar({ toolMode, onToolModeChange, onAddTextCard, onAddLinkCard, onAddImageCard }: ToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      e.target.value = ''
      return
    }
    // Some pickers/OS don't set file.type; allow by extension as fallback
    const isImage =
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(file.name)
    if (isImage) {
      onAddImageCard(file)
    }
    e.target.value = ''
  }

  return (
    <div className="fixed bottom-6 right-6 z-10 flex items-center gap-2">
      <Button
        type="button"
        variant={toolMode === 'pen' ? 'default' : 'outline'}
        size="sm"
        onClick={() => onToolModeChange(toolMode === 'pen' ? 'select' : 'pen')}
        className="h-7 min-h-[28px] rounded-full shadow-lg"
      >
        {toolMode === 'pen' ? '✓ Pen' : 'Pen'}
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
      <Button
        type="button"
        variant="default"
        size="sm"
        onClick={onAddTextCard}
        className="h-7 min-h-[28px] rounded-full shadow-lg"
      >
        + Note
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={onAddLinkCard}
        className="h-7 min-h-[28px] rounded-full shadow-lg"
      >
        + Link
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={handleImageClick}
        className="h-7 min-h-[28px] rounded-full shadow-lg"
      >
        + Image
      </Button>
    </div>
  )
}
