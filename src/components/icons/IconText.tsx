interface IconTextProps {
  className?: string
}

/** Text / note icon (T shape). */
export function IconText({ className }: IconTextProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect x="2" y="1" width="16" height="2" fill="currentColor" />
      <rect x="9" y="3" width="2" height="16" fill="currentColor" />
    </svg>
  )
}
