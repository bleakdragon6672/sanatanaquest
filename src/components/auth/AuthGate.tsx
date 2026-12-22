'use client'

// AuthGate — wraps the app and decides what to render:
//   - While auth is loading → "Loading your spiritual journey…" splash
//   - While cloud data is being restored (after login) → "Restoring your progress…" splash
//   - If user is authenticated and cloud data is loaded → render children (the app)
//   - If user is not authenticated → render <AuthScreen />
//
// Mirrors the live deployment's AuthGate (function `I$` in the bundle).

import { useEffect, useState, type ReactNode } from 'react'
import { useOptionalConvex } from '@/components/ConvexClientProvider'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { loadCloudProgress, formatDisplayNameFromEmail } from '@/lib/cloud-sync'
import { useStore } from '@/lib/store'
import { toast } from 'sonner'
import { OmSymbol } from '@/components/spiritual-icons'
import { AuthScreen } from '@/components/auth/AuthScreen'

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const convex = useOptionalConvex()
  const [cloudLoaded, setCloudLoaded] = useState(false)

  // IMPORTANT: Depend on user?.id (stable string), NOT user (unstable object ref).
  // Supabase fires onAuthStateChange on token refresh when the tab regains focus,
  // creating a new User object reference even for the same user. Dependending on
  // [user] would cause the effect to re-run, reset cloudLoaded=false, show the
  // "Restoring your progress..." splash, unmount/remount the entire app, and lose
  // all UI state (navigation, scroll, AI chat, etc.). The stable user?.id ensures
  // the effect only runs when the actual authenticated user changes.
  useEffect(() => {
    if (!user) {
      setCloudLoaded(false)
      return
    }

    let cancelled = false
    setCloudLoaded(false)

    ;(async () => {
      const cloudData = await loadCloudProgress(user, convex)
      if (cancelled) return

      // Determine best human name:
      const currentStoreName = useStore.getState().userName
      const cloudNameValid = cloudData?.userName && cloudData.userName !== 'Seeker' ? cloudData.userName : null
      const metaName = user.user_metadata?.name?.trim() || null
      const emailFallback = user.email ? formatDisplayNameFromEmail(user.email) : null

      const bestName = cloudNameValid || (currentStoreName && currentStoreName !== 'Seeker' ? currentStoreName : null) || metaName || emailFallback || 'Seeker'

      if (cloudData && (cloudData.totalXp ?? 0) > 0) {
        // Overwrite local data if cloud has meaningful progress, ensuring real name is used
        useStore.getState().loadFromCloud({
          ...cloudData,
          userName: bestName,
        })
        toast.success('Your progress has been restored from the cloud')
      } else {
        // If cloud data is empty or starting fresh, ensure real name is set
        if (!currentStoreName || currentStoreName === 'Seeker') {
          useStore.getState().setUserName(bestName)
        }
      }
      setCloudLoaded(true)
    })()

    return () => {
      cancelled = true
    }
  }, [user?.id, convex])

  // Show loading splash while auth is initializing OR cloud data is being restored.
  if (loading || (user && !cloudLoaded)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <OmSymbol size={64} className="animate-om-pulse" />
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">
              {loading
                ? 'Loading your spiritual journey…'
                : 'Restoring your progress from the cloud…'}
            </span>
          </div>
        </div>
      </div>
    )
  }

  // Authenticated + cloud data loaded → render the app.
  if (user) {
    return <>{children}</>
  }

  // Not authenticated → show the sign-up / sign-in screen.
  return <AuthScreen />
}
