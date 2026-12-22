'use client'

import { useEffect, useState, useCallback, type CSSProperties } from 'react'
import { motion } from 'framer-motion'

const OPENING_SEEN_KEY = 'vedicquest_opening_seen'

const SACRED_MOTES = [
  { left: '14%', top: '76%', size: 3, duration: '4.2s', delay: '0.1s' },
  { left: '24%', top: '64%', size: 4, duration: '3.8s', delay: '0.5s' },
  { left: '33%', top: '82%', size: 2.5, duration: '4.6s', delay: '0.3s' },
  { left: '42%', top: '70%', size: 3.5, duration: '3.9s', delay: '0.8s' },
  { left: '50%', top: '85%', size: 4, duration: '4.4s', delay: '0.2s' },
  { left: '59%', top: '72%', size: 3, duration: '3.7s', delay: '0.6s' },
  { left: '68%', top: '80%', size: 3.5, duration: '4.5s', delay: '0.4s' },
  { left: '78%', top: '68%', size: 2.5, duration: '4.1s', delay: '0.9s' },
  { left: '86%', top: '77%', size: 3, duration: '3.8s', delay: '0.3s' },
  { left: '20%', top: '34%', size: 2.5, duration: '4.3s', delay: '0.7s' },
  { left: '74%', top: '32%', size: 3, duration: '4.0s', delay: '0.5s' },
  { left: '48%', top: '22%', size: 2.5, duration: '4.7s', delay: '0.2s' },
]

export function SacredOpeningSplash() {
  // Start visible on initial mount so first-time visitors see the sanctuary reveal
  // immediately without a flash of the underlying dashboard.
  const [visible, setVisible] = useState(true)
  const [exiting, setExiting] = useState(false)

  const dismiss = useCallback(() => {
    setExiting((prev) => {
      if (prev) return prev
      try {
        sessionStorage.setItem(OPENING_SEEN_KEY, '1')
      } catch {
        // ignore storage errors
      }
      setTimeout(() => {
        setVisible(false)
      }, 650)
      return true
    })
  }, [])

  useEffect(() => {
    let seen = false
    try {
      seen = sessionStorage.getItem(OPENING_SEEN_KEY) === '1'
    } catch {
      seen = false
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (seen) {
      const immediateTimer = setTimeout(() => setVisible(false), 0)
      return () => clearTimeout(immediateTimer)
    }

    const autoDismissMs = prefersReducedMotion ? 1100 : 3200
    const timer = setTimeout(() => {
      dismiss()
    }, autoDismissMs)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        dismiss()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [dismiss])

  if (!visible) return null

  return (
      <motion.div
        key="sacred-opening"
        role="dialog"
        aria-label="Sanatan Dharma Opening Invocation"
        onClick={dismiss}
        initial={{ opacity: 1 }}
        animate={exiting ? { opacity: 0, scale: 1.03 } : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden select-none cursor-pointer bg-[#0b0704] text-[#f8efe0]"
      >
        {/* Warm sanctum radial aura */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(245, 158, 11, 0.22) 0%, rgba(180, 83, 9, 0.10) 28%, rgba(15, 9, 5, 0.96) 68%, #090503 100%)',
          }}
        />

        {/* Subtle golden diaphragm ring */}
        <motion.div
          initial={{ scale: 0.72, opacity: 0 }}
          animate={exiting ? { scale: 1.35, opacity: 0 } : { scale: 1, opacity: 0.5 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute h-[420px] w-[420px] sm:h-[540px] sm:w-[540px] rounded-full border border-amber-400/15"
        />

        {/* Rising golden diya motes */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {SACRED_MOTES.map((m, idx) => (
            <span
              key={idx}
              className="animate-sacred-mote absolute rounded-full bg-amber-300/80 blur-[0.5px]"
              style={
                {
                  left: m.left,
                  top: m.top,
                  width: `${m.size}px`,
                  height: `${m.size}px`,
                  boxShadow: '0 0 10px rgba(251, 191, 36, 0.65)',
                  '--mote-duration': m.duration,
                  '--mote-delay': m.delay,
                } as CSSProperties
              }
            />
          ))}
        </div>

        {/* Center Sri-Mandala + Blooming Padma + Illuminated Om */}
        <div className="relative z-10 flex flex-col items-center px-6 text-center max-w-xl">
          <div className="relative flex items-center justify-center w-56 h-56 sm:w-64 sm:h-64 mb-6">
            {/* Diya inner warm glow */}
            <motion.div
              initial={{ scale: 0.35, opacity: 0 }}
              animate={{ scale: [0.5, 1.08, 1], opacity: [0, 0.9, 0.72] }}
              transition={{ duration: 1.8, ease: 'easeOut' }}
              className="absolute w-32 h-32 rounded-full bg-amber-500/25 blur-2xl"
            />

            {/* Outer rotating sacred geometry */}
            <svg
              viewBox="0 0 240 240"
              className="absolute inset-0 w-full h-full animate-sacred-spin text-amber-400/60"
              fill="none"
              aria-hidden
            >
              <motion.circle
                cx="120"
                cy="120"
                r="108"
                stroke="currentColor"
                strokeWidth="0.75"
                strokeDasharray="4 6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.65 }}
                transition={{ duration: 1.1 }}
              />
              <motion.circle
                cx="120"
                cy="120"
                r="94"
                stroke="url(#sacredGoldGrad)"
                strokeWidth="1.2"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.9 }}
                transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* 16 outer lotus petals */}
              {Array.from({ length: 16 }).map((_, i) => (
                <motion.path
                  key={`outer-${i}`}
                  d="M120 26 C127 46 127 64 120 78 C113 64 113 46 120 26 Z"
                  transform={`rotate(${(i * 360) / 16} 120 120)`}
                  stroke="url(#sacredGoldGrad)"
                  strokeWidth="0.85"
                  fill="rgba(245, 158, 11, 0.06)"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 0.85, scale: 1 }}
                  transition={{
                    duration: 0.8,
                    delay: 0.25 + i * 0.03,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              ))}

              <defs>
                <linearGradient id="sacredGoldGrad" x1="0" y1="0" x2="240" y2="240">
                  <stop offset="0%" stopColor="#fde68a" />
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
            </svg>

            {/* Counter-rotating inner 8-petal Padma & Sri-Chakra triangles */}
            <svg
              viewBox="0 0 240 240"
              className="absolute inset-0 w-full h-full animate-sacred-reverse-spin text-amber-300/70"
              fill="none"
              aria-hidden
            >
              <motion.polygon
                points="120,54 176,154 64,154"
                stroke="currentColor"
                strokeWidth="0.7"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.32 }}
                transition={{ duration: 1.2, delay: 0.2 }}
              />
              <motion.polygon
                points="120,186 176,86 64,86"
                stroke="currentColor"
                strokeWidth="0.7"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.32 }}
                transition={{ duration: 1.2, delay: 0.3 }}
              />
              {Array.from({ length: 8 }).map((_, i) => (
                <motion.path
                  key={`inner-${i}`}
                  d="M120 48 C129 66 128 82 120 92 C112 82 111 66 120 48 Z"
                  transform={`rotate(${(i * 360) / 8} 120 120)`}
                  stroke="#fcd34d"
                  strokeWidth="0.9"
                  fill="rgba(251, 191, 36, 0.08)"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.9 }}
                  transition={{ duration: 0.7, delay: 0.45 + i * 0.04 }}
                />
              ))}
              <motion.circle
                cx="120"
                cy="120"
                r="42"
                stroke="#fde68a"
                strokeWidth="0.9"
                fill="rgba(16, 10, 5, 0.85)"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.15 }}
              />
            </svg>

            {/* Sacred Pranava Om */}
            <motion.span
              initial={{ scale: 0.55, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.95, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 text-5xl sm:text-6xl leading-none font-normal"
              style={{
                fontFamily: 'var(--font-noto-devanagari), var(--font-serif-display), serif',
                background: 'linear-gradient(160deg, #fef3c7 0%, #fbbf24 50%, #ea580c 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                filter: 'drop-shadow(0 0 20px rgba(245, 158, 11, 0.55))',
              }}
            >
              ॐ
            </motion.span>
          </div>

          {/* Vedic Invocation */}
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.65 }}
            className="text-base sm:text-xl text-amber-100/95 tracking-wide leading-relaxed"
            style={{ fontFamily: 'var(--font-noto-devanagari), var(--font-serif-display), serif' }}
          >
            ॐ असतो मा सद्गमय । तमसो मा ज्योतिर्गमय ॥
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.9 }}
            className="mt-2 text-xs sm:text-sm italic text-amber-200/70 tracking-wide"
            style={{ fontFamily: 'var(--font-cormorant-garamond), var(--font-serif-display), serif' }}
          >
            Lead us from darkness to eternal Light
          </motion.p>

          {/* Expanding golden line + Sanctuary title */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.05 }}
            className="my-4 h-px w-36 bg-gradient-to-r from-transparent via-amber-400/70 to-transparent"
          />

          <motion.p
            initial={{ opacity: 0, letterSpacing: '0.18em' }}
            animate={{ opacity: 1, letterSpacing: '0.28em' }}
            transition={{ duration: 0.85, delay: 1.15 }}
            className="text-xs sm:text-sm font-semibold uppercase text-amber-300/90"
            style={{ fontFamily: 'var(--font-cinzel-classic), var(--font-serif-display), serif' }}
          >
            Vedic Quest
          </motion.p>
        </div>

        {/* Subtle skip hint */}
        <motion.button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            dismiss()
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.6 }}
          whileHover={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 1.2 }}
          className="absolute bottom-7 text-[11px] tracking-widest uppercase text-amber-200/70 hover:text-amber-100 transition-colors px-4 py-1.5 rounded-full border border-amber-400/20 bg-amber-950/30"
        >
          Enter Sanctuary →
        </motion.button>
      </motion.div>
  )
}
