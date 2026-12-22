'use client'

// AuthGate — wraps the app without blocking anonymous/guest browsing:
//   - Visitors enter the Sanctuary immediately without a login wall.
//   - When a user is authenticated (via the TopBar Sign-In / Sign-Up modal or an
//     existing session), cloud progress is silently restored in the background
//     without unmounting or interrupting the active view.

import { useEffect, type ReactNode } from 'react'
import { useOptionalConvex } from '@/components/ConvexClientProvider'
import { useAuth } from '@/lib/auth-context'
import { loadCloudProgress, formatDisplayNameFromEmail } from '@/lib/cloud-sync'
import { useStore } from '@/lib/store'
import { toast } from 'sonner'

export function AuthGate({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const convex = useOptionalConvex()

  // Depend on user?.id (stable string) so token refreshes don't re-trigger restoration.
  useEffect(() => {
    if (!user) return

    let cancelled = false

    ;(async () => {
      const cloudData = await loadCloudProgress(user, convex)
      if (cancelled) return

      const currentStoreName = useStore.getState().userName
      const cloudNameValid =
        cloudData?.userName && cloudData.userName !== 'Seeker' ? cloudData.userName : null
      const metaName = user.user_metadata?.name?.trim() || null
      const emailFallback = user.email ? formatDisplayNameFromEmail(user.email) : null

      const bestName =
        cloudNameValid ||
        (currentStoreName && currentStoreName !== 'Seeker' ? currentStoreName : null) ||
        metaName ||
        emailFallback ||
        'Seeker'

      if (cloudData && (cloudData.totalXp ?? 0) > 0) {
        useStore.getState().loadFromCloud({
          ...cloudData,
          userName: bestName,
        })
        toast.success('Your progress has been restored from the cloud')
      } else if (!currentStoreName || currentStoreName === 'Seeker') {
        useStore.getState().setUserName(bestName)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [user?.id, convex])

  return <>{children}</>
}
