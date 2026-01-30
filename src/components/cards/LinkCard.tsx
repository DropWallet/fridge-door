import type { Card, LinkCardContent } from '../../lib/types'

interface LinkCardProps {
  card: Card
}

function displayTitle(content: LinkCardContent): string {
  if (content.title) return content.title
  try {
    return new URL(content.url).hostname
  } catch {
    return content.url
  }
}

/** Link/bookmark card — only the URL line opens the link; rest of card is drag-only. */
export function LinkCard({ card }: LinkCardProps) {
  const content = card.type === 'link' ? (card.content as LinkCardContent) : null
  if (!content?.url) return null

  const openLink = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    window.open(content.url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="block bg-card text-card-foreground rounded-lg shadow-md overflow-hidden min-w-[180px] max-w-64">
      {content.image && (
        <div className="w-full h-24 bg-muted overflow-hidden">
          <img
            src={content.image}
            alt=""
            className="w-full h-full object-cover pointer-events-none select-none"
            draggable={false}
          />
        </div>
      )}
      <div className="p-3">
        <p className="text-sm font-medium line-clamp-2" title={content.title ?? content.url}>
          {displayTitle(content)}
        </p>
        {content.description && (
          <p className="text-xs text-muted-foreground mt-0.5">
            {content.description}
          </p>
        )}
        <a
          href={content.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={openLink}
          className="text-xs text-primary hover:underline truncate block mt-1 cursor-pointer"
        >
          {content.url}
        </a>
      </div>
    </div>
  )
}
