'use client'

import { useNav } from '@/components/nav-context'
import { getPillarForView } from '@/lib/navigation-pillars'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export function PillarSubNav() {
  const { view, params, navigate } = useNav()
  const readingViewMode = useStore((s) => s.readingViewMode)
  const isZenMode = useStore((s) => s.isZenMode)
  const isBookReaderOpen = useStore((s) => s.isBookReaderOpen)

  const pillar = getPillarForView(view)

  // Only show sub-nav for multi-view pillars, and hide during chapter/book/zen reading
  if (
    !pillar ||
    pillar.views.length <= 1 ||
    isZenMode ||
    isBookReaderOpen ||
    readingViewMode === 'zen' ||
    readingViewMode === 'focus' ||
    (view === 'gita' && Boolean(params.chapter))
  ) {
    return null
  }

  return (
    <nav
      aria-label={`${pillar.label} sections`}
      className="mb-6 -mt-1"
    >
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-border/50 bg-card/65 backdrop-blur-xs p-1.5 shadow-2xs">
        {pillar.views.map((item) => {
          const Icon = item.icon
          const isActive = view === item.view
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => navigate(item.view)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition-all duration-200 shrink-0 cursor-pointer',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">{item.shortLabel ?? item.label}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
