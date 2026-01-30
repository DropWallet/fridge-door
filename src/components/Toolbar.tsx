import { useRef } from 'react'
import { IconText, IconDraw, IconImage, IconLink } from './icons'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip'

export type ToolMode = 'select' | 'pen' | 'addNote'

interface ToolbarProps {
  toolMode: ToolMode
  onToolModeChange: (mode: ToolMode) => void
  onAddTextCard: () => void
  onAddLinkCard: () => void
  onAddImageCard: (file: File) => void
}

const buttonBase =
  'flex h-9 w-9 flex-shrink-0 items-center justify-center border border-border-strong bg-card text-card-foreground transition-colors hover:bg-primary active:bg-primary-active active:shadow-[var(--shadow-inner)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

/** Floating toolbar: note, pen, image, link. Segmented bar with theme shadow. */
export function Toolbar({
  toolMode,
  onToolModeChange,
  onAddTextCard,
  onAddLinkCard,
  onAddImageCard,
}: ToolbarProps) {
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
    const isImage =
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(file.name)
    if (isImage) {
      onAddImageCard(file)
    }
    e.target.value = ''
  }

  const isPenActive = toolMode === 'pen'

  return (
    <TooltipProvider delayDuration={300}>
      <div
        className="fixed bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center -space-x-px rounded-md border border-border-strong bg-card p-2 shadow-[0_2px_0_hsl(var(--color-slate-800))]"
        role="toolbar"
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onAddTextCard}
              className={`${buttonBase} rounded-l-sm`}
              aria-label="Add note"
            >
              <IconText className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>Text</p>
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => onToolModeChange(isPenActive ? 'select' : 'pen')}
              className={`${buttonBase} rounded-none ${isPenActive ? 'bg-primary-active shadow-[var(--shadow-inner)]' : ''}`}
              aria-label={isPenActive ? 'Exit draw mode' : 'Draw'}
              aria-pressed={isPenActive}
            >
              <IconDraw className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>Draw</p>
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleImageClick}
              className={`${buttonBase} rounded-none`}
              aria-label="Add image"
            >
              <IconImage className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>Add image</p>
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onAddLinkCard}
              className={`${buttonBase} rounded-r-sm`}
              aria-label="Add link"
            >
              <IconLink className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>Add link</p>
          </TooltipContent>
        </Tooltip>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </TooltipProvider>
  )
}
