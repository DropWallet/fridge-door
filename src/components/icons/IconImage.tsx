interface IconImageProps {
  className?: string
}

/** Image / picture icon. */
export function IconImage({ className }: IconImageProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect x="1.5" y="1.5" width="17" height="17" stroke="currentColor" />
      <path d="M1.5 14.5L8 8L18 18" stroke="currentColor" />
      <path d="M11.5 11.5L14 9L18.5 13.5" stroke="currentColor" />
    </svg>
  )
}
