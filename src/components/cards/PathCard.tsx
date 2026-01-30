import type { Card, PathCardContent } from '../../lib/types'

function pointsToSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return ''
  if (points.length === 1)
    return `M ${points[0].x} ${points[0].y} L ${points[0].x} ${points[0].y}`

  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length - 1; i++) {
    const xc = (points[i].x + points[i + 1].x) / 2
    const yc = (points[i].y + points[i + 1].y) / 2
    d += ` Q ${points[i].x} ${points[i].y}, ${xc} ${yc}`
  }
  d += ` L ${points[points.length - 1].x} ${points[points.length - 1].y}`
  return d
}

interface PathCardProps {
  card: Card
  fillParent?: boolean
}

/** Path/drawing card — transparent stroke, no card background. */
export function PathCard({ card, fillParent = false }: PathCardProps) {
  const content = card.type === 'path' ? (card.content as PathCardContent) : null
  if (!content?.points?.length) return null

  const pathData = pointsToSvgPath(content.points)
  const viewBoxWidth = content.originalWidth ?? card.width ?? 100
  const viewBoxHeight = content.originalHeight ?? card.height ?? 100
  const currentWidth = card.width ?? viewBoxWidth
  const currentHeight = card.height ?? viewBoxHeight
  const strokeWidth = content.strokeWidth ?? 2

  return (
    <div
      className={fillParent ? 'w-full h-full' : ''}
      style={fillParent ? undefined : { width: currentWidth, height: currentHeight }}
    >
      <svg
        viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        className="pointer-events-none block"
      >
        <path
          d={pathData}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    </div>
  )
}
