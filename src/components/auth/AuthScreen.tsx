'use client'

import { useState } from 'react'
import { Loader2, Cloud, Shield, Sparkles, Eye, EyeOff, ArrowRight } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LotusIcon } from '@/components/spiritual-icons'
import { useAuth } from '@/lib/auth-context'
import { useStore } from '@/lib/store'
import { formatDisplayNameFromEmail } from '@/lib/cloud-sync'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

export type AuthMode = 'signup' | 'login'

interface AuthModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultMode?: AuthMode
}

export function AuthModal({ open, onOpenChange, defaultMode = 'login' }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(defaultMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const { signUp, signIn } = useAuth()

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setErrorMsg(null)
    }
    onOpenChange(nextOpen)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    if (!email.trim() || !password.trim()) return
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'signup') {
        const chosenName = name.trim() || formatDisplayNameFromEmail(email.trim())
        const { error } = await signUp(email.trim(), password, chosenName)
        if (error) {
          setErrorMsg(error)
        } else {
          useStore.getState().setUserName(chosenName)
          toast.success(`Welcome to Vedic Quest, ${chosenName}! 🙏`)
          onOpenChange(false)
        }
      } else {
        const { error } = await signIn(email.trim(), password)
        if (error) {
          setErrorMsg(error)
        } else {
          const currentName = useStore.getState().userName
          if (!currentName || currentName === 'Seeker') {
            const fallback = formatDisplayNameFromEmail(email.trim())
            useStore.getState().setUserName(fallback)
          }
          toast.success('Welcome back to your sanctuary 🙏')
          onOpenChange(false)
        }
      }
    } catch {
      setErrorMsg('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-[440px] p-0 overflow-hidden rounded-3xl border border-amber-500/25 bg-card/98 backdrop-blur-xl shadow-2xl">
        {/* Top Sanctum Aura Header */}
        <div className="relative px-6 pt-7 pb-5 border-b border-border/50 bg-gradient-to-b from-amber-500/12 via-amber-500/[0.04] to-transparent overflow-hidden">
          <div
            className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 h-40 w-72 rounded-full blur-3xl opacity-45"
            style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.5), transparent 70%)' }}
          />
          <div className="pointer-events-none absolute -right-6 -bottom-6 opacity-[0.07]">
            <LotusIcon size={120} className="text-amber-500" />
          </div>

          <DialogHeader className="relative z-10 text-center sm:text-center items-center space-y-2">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 shadow-lg shadow-amber-500/20 text-white">
              <span
                className="text-2xl leading-none"
                style={{ fontFamily: 'var(--font-noto-devanagari), var(--font-serif-display), serif' }}
              >
                ॐ
              </span>
            </div>
            <DialogTitle
              className="text-2xl font-bold tracking-tight text-foreground"
              style={{ fontFamily: 'var(--font-cinzel-classic), var(--font-serif-display), serif' }}
            >
              {mode === 'signup' ? 'Create Your Sanctuary' : 'Enter Your Sanctuary'}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground max-w-xs">
              {mode === 'signup'
                ? 'Preserve your verses, reflections, and daily sadhana across every device.'
                : 'Welcome back, seeker. Sign in to sync your spiritual journey.'}
            </DialogDescription>
          </DialogHeader>

          {/* Segmented Mode Switcher */}
          <div className="relative z-10 mt-5 grid grid-cols-2 gap-1 p-1 rounded-2xl bg-muted/70 border border-border/60">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setErrorMsg(null)
              }}
              className={cn(
                'py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer',
                mode === 'login'
                  ? 'bg-background text-foreground shadow-xs border border-border/50'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setErrorMsg(null)
              }}
              className={cn(
                'py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer',
                mode === 'signup'
                  ? 'bg-background text-foreground shadow-xs border border-border/50'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="text-xs font-medium text-foreground/90">
                Spiritual Display Name
              </label>
              <Input
                id="auth-name"
                type="text"
                placeholder="e.g. Arjun, Priya"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                className="h-10 rounded-xl bg-background/80 border-border/70"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="text-xs font-medium text-foreground/90">
              Email Address
            </label>
            <Input
              id="auth-email"
              type="email"
              placeholder="seeker@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="h-10 rounded-xl bg-background/80 border-border/70"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="text-xs font-medium text-foreground/90">
              Password
            </label>
            <div className="relative">
              <Input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                className="h-10 rounded-xl bg-background/80 border-border/70 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {errorMsg}
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:brightness-105 text-white font-semibold shadow-md shadow-amber-500/20 transition-all cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {mode === 'signup' ? 'Creating Sanctuary…' : 'Signing In…'}
              </>
            ) : (
              <>
                <span>{mode === 'signup' ? 'Create Account' : 'Sign In'}</span>
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>

          {/* Subtle reassurance strip */}
          <div className="pt-3 border-t border-border/40 grid grid-cols-3 gap-2 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Cloud className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span className="truncate">Cloud sync</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span className="truncate">Private journal</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span className="truncate">Leaderboard</span>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AuthScreen() {
  const [open, setOpen] = useState(true)
  return <AuthModal open={open} onOpenChange={setOpen} defaultMode="signup" />
}
