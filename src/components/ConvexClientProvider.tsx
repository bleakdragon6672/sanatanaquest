'use client'

import { createContext, useContext, ReactNode, useMemo } from 'react'
import { ConvexReactClient } from 'convex/react'
import { ConvexAuthProvider } from '@convex-dev/auth/react'

const OptionalConvexContext = createContext<ConvexReactClient | null>(null)

export function useOptionalConvex(): ConvexReactClient | null {
  return useContext(OptionalConvexContext)
}

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL

  const client = useMemo(() => {
    if (!convexUrl) return null
    try {
      return new ConvexReactClient(convexUrl)
    } catch {
      return null
    }
  }, [convexUrl])

  if (!client) {
    return (
      <OptionalConvexContext.Provider value={null}>
        {children}
      </OptionalConvexContext.Provider>
    )
  }

  return (
    <OptionalConvexContext.Provider value={client}>
      <ConvexAuthProvider client={client}>{children}</ConvexAuthProvider>
    </OptionalConvexContext.Provider>
  )
}
