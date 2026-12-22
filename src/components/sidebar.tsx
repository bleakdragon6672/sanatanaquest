'use client'

import { Search, Menu, X, Download } from 'lucide-react'
import { useNav } from '@/components/nav-context'
import { PILLARS, getPillarForView } from '@/lib/navigation-pillars'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { OmSymbol } from '@/components/spiritual-icons'
import { useStore } from '@/lib/store'
import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const { view, navigate } = useNav()
  const activePillar = getPillarForView(view)

  return (
    <nav className="flex flex-col gap-3 px-3 py-2" aria-label="Primary navigation">
      {/* Quick Search Pill */}
      <button
        type="button"
        onClick={() => {
          navigate('search')
          onNavigate?.()
        }}
        className={cn(
          'flex items-center justify-between gap-2 w-full rounded-2xl px-3.5 py-2.5 text-xs border transition-all duration-200 cursor-pointer',
          view === 'search'
            ? 'bg-primary/10 border-primary/40 text-primary font-medium'
            : 'bg-muted/40 border-border/50 text-muted-foreground hover:text-foreground hover:bg-muted/70 hover:border-border',
        )}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Search scriptures…</span>
        </span>
        <kbd className="hidden xl:inline-flex items-center rounded-md border border-border/60 bg-background/70 px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground/80">
          ⌘K
        </kbd>
      </button>

      <div className="px-2 pt-1 text-[10px] uppercase font-medium tracking-widest text-muted-foreground/70 select-none">
        Sanctuary Pillars
      </div>

      {/* 5 Calm Pillars */}
      <div className="space-y-1">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon
          const isActive = activePillar?.id === pillar.id
          return (
            <button
              key={pillar.id}
              type="button"
              onClick={() => {
                navigate(pillar.defaultView)
                onNavigate?.()
              }}
              data-active={isActive}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'group relative flex items-center gap-3.5 w-full rounded-2xl px-3.5 py-3 text-left transition-all duration-300 cursor-pointer',
                isActive
                  ? 'bg-primary/10 text-primary shadow-xs font-medium'
                  : 'text-foreground/75 hover:text-foreground hover:bg-muted/50 active:scale-[0.99]',
              )}
            >
              {isActive && (
                <span className="absolute left-1 top-1/2 -translate-y-1/2 w-1 h-6 rounded-full bg-primary transition-all duration-300" />
              )}

              <span
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-300',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm scale-105'
                    : 'bg-muted/60 text-muted-foreground group-hover:text-primary group-hover:bg-primary/10 group-hover:scale-105',
                )}
              >
                <Icon className="h-4 w-4" />
              </span>

              <span className="flex flex-col min-w-0 flex-1">
                <span
                  className={cn(
                    'text-sm leading-snug tracking-tight transition-colors',
                    isActive ? 'text-foreground font-semibold' : 'text-foreground/85 font-medium',
                  )}
                >
                  {pillar.label}
                </span>
                <span className="text-[11px] text-muted-foreground/80 truncate leading-tight mt-0.5">
                  {pillar.description}
                </span>
              </span>

              <span
                className={cn(
                  'ml-auto pr-1 text-[11px] hidden xl:block shrink-0 transition-opacity',
                  isActive
                    ? 'text-primary/90 opacity-90 font-medium'
                    : 'text-muted-foreground/50 opacity-60 group-hover:opacity-80',
                )}
                style={{ fontFamily: 'var(--font-serif-display), serif' }}
              >
                {pillar.sanskritLabel}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

function Brand() {
  const { navigate } = useNav()
  const level = useStore((s) => s.totalXp)
  return (
    <button
      onClick={() => navigate('home')}
      className="flex items-center gap-3.5 px-4 py-4 w-full text-left group transition-all cursor-pointer"
    >
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary via-saffron to-gold shadow-sm overflow-hidden animate-breathe">
        <OmSymbol size={22} className="!text-white drop-shadow-xs" />
        <span className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </span>
      <span className="flex flex-col">
        <span
          className="text-sm font-semibold tracking-wider text-foreground leading-tight group-hover:text-primary transition-colors"
          style={{ fontFamily: 'var(--font-cinzel), serif' }}
        >
          VEDIC QUEST
        </span>
        <span className="text-[11px] text-muted-foreground/80 leading-tight mt-0.5 flex items-center gap-1.5 font-sans">
          <span className="w-1.5 h-1.5 rounded-full bg-primary/70 inline-block" />
          {level > 0 ? `${level.toLocaleString()} Dharma XP` : 'Sacred Sanctuary'}
        </span>
      </span>
    </button>
  )
}

function InstallAppButton({ className }: { className?: string }) {
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const isStand =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    const timer = setTimeout(() => setIsStandalone(isStand), 0)
    return () => clearTimeout(timer)
  }, [])

  if (isStandalone) return null

  return (
    <button
      onClick={() => {
        window.dispatchEvent(new CustomEvent('pwa-install-prompt'))
      }}
      className={cn(
        'mx-3 mb-2 flex items-center justify-between px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs font-medium transition-all group cursor-pointer shadow-xs',
        className,
      )}
      title="Install Vedic Quest for offline Gita reading and 3D Japa Mala"
    >
      <span className="flex items-center gap-2">
        <Download className="w-3.5 h-3.5 text-amber-500 group-hover:scale-110 transition-transform" />
        <span className="font-semibold">Install App</span>
      </span>
      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
        Offline
      </span>
    </button>
  )
}

export function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-72 shrink-0 border-r border-border/60 bg-sidebar/95 backdrop-blur-md h-screen sticky top-0 transition-colors">
      <Brand />
      <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent mx-4 mb-2 opacity-60" />
      <div className="flex-1 overflow-y-auto overscroll-contain pr-1 scrollbar-thin">
        <NavItems />
      </div>
      <InstallAppButton />
      <div className="px-4 py-3 text-[11px] text-muted-foreground/70 border-t border-border/50 flex items-center justify-between bg-sidebar/50">
        <span className="italic tracking-wide" style={{ fontFamily: 'var(--font-serif-display), serif' }}>
          ॐ शान्तिः शान्तिः शान्तिः
        </span>
        <span className="text-[9px] uppercase tracking-widest text-primary/70 font-semibold">
          Sanctuary
        </span>
      </div>
    </aside>
  )
}

// ── Mobile nav context ──────────────────────────────────────────────

const MobileNavCtx = createContext<{ open: boolean; setOpen: (v: boolean) => void } | null>(null)

export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <MobileNavCtx.Provider value={{ open, setOpen }}>
      {children}
    </MobileNavCtx.Provider>
  )
}

function useMobileNav() {
  const ctx = useContext(MobileNavCtx)
  if (!ctx) throw new Error('useMobileNav must be used inside MobileNavProvider')
  return ctx
}

/** Hamburger button — place inside the TopBar (visible on mobile only). */
export function MobileNavTrigger() {
  const { setOpen } = useMobileNav()
  return (
    <Button
      variant="ghost"
      size="icon"
      className="lg:hidden rounded-full"
      onClick={() => setOpen(true)}
    >
      <Menu className="h-5 w-5" />
      <span className="sr-only">Open menu</span>
    </Button>
  )
}

/** Slide-over drawer — place at the root layout level (outside sticky headers). */
export function MobileNavDrawer() {
  const { open, setOpen } = useMobileNav()
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <div className="absolute left-0 top-0 h-full w-80 max-w-[85vw] bg-sidebar/98 backdrop-blur-xl border-r border-border/60 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between pr-3">
          <Brand />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-full hover:bg-muted/60"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent mx-4 mb-2 opacity-60" />
        <div className="flex-1 overflow-y-auto overscroll-contain pr-1 scrollbar-thin">
          <NavItems onNavigate={() => setOpen(false)} />
        </div>
        <div className="p-2 border-t border-border/40">
          <InstallAppButton className="mx-0 mb-0 w-full" />
        </div>
      </div>
    </div>
  )
}

/** Legacy combined component (kept for backward compatibility). */
export function MobileNav() {
  return (
    <MobileNavProvider>
      <MobileNavTrigger />
      <MobileNavDrawer />
    </MobileNavProvider>
  )
}
