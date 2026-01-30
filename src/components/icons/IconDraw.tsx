interface IconDrawProps {
  className?: string
}

/** Draw / pencil icon. */
export function IconDraw({ className }: IconDrawProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M15 6.66699V20H5V6.66699L10 0L15 6.66699ZM6 19H8V8H6V19ZM12 19H14V8H12V19ZM9 19H11V8H9V19ZM6 6.99902L14 7L11.751 4H8.24902L6 6.99902Z"
        fill="currentColor"
      />
    </svg>
  )
}
