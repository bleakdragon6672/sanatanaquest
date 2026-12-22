'use client'

// UserMenu — top-bar account trigger beside the XP & streak pill.
//   - When signed out: shows a refined Account / Sign In button that lets visitors
//     open Sign In or Create Account in the redesigned AuthModal.
//   - When signed in: shows the seeker's avatar chip with profile, treasury,
//     PWA install, and sign-out actions.

import { useState } from 'react'
import {
  LogOut,
  LogIn,
  UserPlus,
  User as UserIcon,
  UserCircle2,
  Bookmark,
  Sparkles,
  Download,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AuthModal, type AuthMode } from '@/components/auth/AuthScreen'
import { useAuth } from '@/lib/auth-context'
import { useStore } from '@/lib/store'
import { useNav } from '@/components/nav-context'
import { toast } from 'sonner'

export function UserMenu() {
  const { user, signOut } = useAuth()
  const { navigate } = useNav()
  const store = useStore()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [authInstance, setAuthInstance] = useState(0)

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode)
    setAuthInstance((n) => n + 1)
    setAuthModalOpen(true)
  }

  if (!user) {
    return (
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex items-center gap-1.5 rounded-full p-1.5 sm:px-3 sm:py-1.5 border border-primary/25 bg-primary/10 hover:bg-primary/15 text-primary transition-all focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
              title="Sign In or Create Account"
              aria-label="Account sign in or sign up"
            >
              <UserCircle2 className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline text-xs font-semibold">Sign In</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 p-1.5 shadow-lg border-border/60 rounded-2xl">
            <DropdownMenuLabel className="font-normal py-1.5 px-2">
              <p className="text-xs font-semibold text-foreground">Cloud Sanctuary</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Sync progress, journal &amp; leaderboard
              </p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer gap-2 rounded-xl"
              onClick={() => openAuth('login')}
            >
              <LogIn className="h-4 w-4 text-primary" />
              <span>Sign In</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer gap-2 rounded-xl"
              onClick={() => openAuth('signup')}
            >
              <UserPlus className="h-4 w-4 text-amber-500" />
              <span>Create Account</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer gap-2 rounded-xl"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('pwa-install-prompt'))
              }}
            >
              <Download className="h-4 w-4 text-muted-foreground" />
              <span>Install App (PWA)</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <AuthModal
          key={`${authMode}-${authInstance}`}
          open={authModalOpen}
          onOpenChange={setAuthModalOpen}
          defaultMode={authMode}
        />
      </>
    )
  }

  const email = user.email ?? ''
  const displayName = user.user_metadata?.name || email.split('@')[0]
  const initial = (user.user_metadata?.name || email)[0]?.toUpperCase() ?? 'S'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-2 rounded-full p-1 sm:px-3 sm:py-1.5 bg-saffron-gradient-soft hover:opacity-90 transition-all focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
          title={`Signed in as ${displayName}`}
          aria-label="User account menu"
        >
          <div className="h-7 w-7 sm:h-6 sm:w-6 rounded-full bg-saffron-gradient flex items-center justify-center text-xs font-bold text-white shadow-xs shrink-0">
            {initial}
          </div>
          <span className="hidden sm:inline text-xs text-muted-foreground truncate max-w-[120px] font-medium">
            {displayName}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 p-1.5 shadow-lg border-border/60 rounded-2xl">
        <DropdownMenuLabel className="font-normal py-1 px-2">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-semibold leading-none">{displayName}</p>
            <p className="text-xs leading-none text-muted-foreground truncate max-w-[200px]">
              {email}
            </p>
            <div className="flex items-center gap-1.5 pt-1 text-[11px] text-primary font-medium">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>{store.totalXp.toLocaleString()} XP · 🔥 {store.currentStreak}d</span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer gap-2 rounded-xl"
          onClick={() => navigate('profile')}
        >
          <UserIcon className="h-4 w-4 text-muted-foreground" />
          <span>My Profile &amp; Stats</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer gap-2 rounded-xl"
          onClick={() => navigate('treasury')}
        >
          <Bookmark className="h-4 w-4 text-muted-foreground" />
          <span>Personal Treasury</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer gap-2 rounded-xl"
          onClick={() => {
            window.dispatchEvent(new CustomEvent('pwa-install-prompt'))
          }}
        >
          <Download className="h-4 w-4 text-amber-500" />
          <span>Install App (PWA)</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="cursor-pointer gap-2 text-destructive focus:text-destructive rounded-xl"
          onClick={() => {
            signOut()
            toast.success('Signed out. Your data is saved in the cloud.')
          }}
        >
          <LogOut className="h-4 w-4 text-destructive" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
