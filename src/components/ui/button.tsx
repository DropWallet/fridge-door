import * as React from 'react'

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive'
  size?: 'default' | 'sm' | 'lg'
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'default', size = 'default', ...props }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50'
    const variants = {
      default: 'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active',
      secondary:
        'bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-active',
      outline:
        'border border-border bg-background hover:bg-muted hover:text-foreground',
      ghost: 'hover:bg-muted hover:text-foreground',
      destructive: 'bg-error text-error-foreground hover:opacity-90',
    }
    const sizes = {
      default: 'h-9 px-4 text-sm',
      sm: 'h-7 px-3 text-xs',
      lg: 'h-10 px-6 text-base',
    }
    return (
      <button
        ref={ref}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'

export { Button }
