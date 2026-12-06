import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Round glassy floating button used over the 3D scene. */
export function IconButton({
  label,
  active,
  className,
  children,
  ...props
}: ComponentProps<'button'> & { label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        'glass grid size-11 shrink-0 place-items-center rounded-full border shadow-lg transition active:scale-95 [&_svg]:size-5',
        active && 'border-primary/50 bg-primary/20 text-primary',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
