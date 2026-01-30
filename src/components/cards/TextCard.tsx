import type { Card, TextCardContent } from '../../lib/types'

interface TextCardProps {
  card: Card
}

/** Text note card — displays card content only (position handled by Card wrapper) */
export function TextCard({ card }: TextCardProps) {
  const text = card.type === 'text' ? (card.content as TextCardContent).text : ''
  return (
    <div className="bg-card text-card-foreground rounded-lg shadow-md p-3 min-w-[120px] min-h-[60px] break-words">
      <p className="text-sm">{text}</p>
    </div>
  )
}
