import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export function Tabs({
  value,
  onValueChange,
  items,
  children,
}: {
  value: string
  onValueChange: (v: string) => void
  items: { value: string; label: string }[]
  children: ReactNode
}) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2 border-b pb-2">
        {items.map((i) => (
          <button
            key={i.value}
            type="button"
            onClick={() => onValueChange(i.value)}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              value === i.value
                ? 'bg-[var(--brand)] text-[var(--brand-contrast)]'
                : 'text-muted-foreground hover:bg-accent'
            )}
          >
            {i.label}
          </button>
        ))}
      </div>
      {children}
    </div>
  )
}
