'use client'

import { useNav } from '@/components/nav-context'
import { PILLARS, getPillarForView } from '@/lib/navigation-pillars'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export function MobileBottomNav() {
  const { view, navigate } = useNav()
  const activePillar = getPillarForView(view)
  const isBookReaderOpen = useStore((s) => s.isBookReaderOpen)
  const readingMode = useStore((s) => s.readingMode)
  const isZenMode = useStore((s) => s.isZenMode)

  if (isBookReaderOpen || readingMode === 'kindle' || isZenMode) {
    return null
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-card/85 backdrop-blur-xl border-t border-border/60 shadow-[0_-4px_24px_-4px_rgba(0,0,0,0.06)] safe-area-bottom transition-all"
    >
      <div className="flex items-center justify-around h-16 px-2 max-w-md mx-auto">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon
          const isActive = activePillar?.id === pillar.id

          return (
            <button
              key={pillar.id}
              type="button"
              onClick={() => navigate(pillar.defaultView)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 flex-1 max-w-[76px] h-12 rounded-2xl transition-all duration-300 cursor-pointer',
                isActive
                  ? 'bg-primary/10 text-primary font-semibold shadow-xs'
                  : 'text-muted-foreground/80 hover:text-foreground active:scale-95',
              )}
            >
              <Icon
                className={cn(
                  'h-5 w-5 transition-transform duration-300',
                  isActive ? 'scale-110 text-primary stroke-[2.2]' : 'stroke-[1.8]',
                )}
              />
              <span
                className={cn(
                  'text-[10px] tracking-tight leading-none transition-colors truncate max-w-full px-0.5',
                  isActive ? 'font-semibold text-primary' : 'font-medium',
                )}
              >
                {pillar.mobileLabel}
              </span>
              {isActive && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-primary animate-pulse-calm" />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
