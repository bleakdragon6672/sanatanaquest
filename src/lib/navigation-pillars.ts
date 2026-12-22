import type { ViewKey } from '@/components/nav-context'
import {
  Home,
  BookOpen,
  Disc,
  Sparkles,
  User,
  Bookmark,
  Network,
  Headphones,
  GraduationCap,
  CalendarCheck,
  Compass,
  NotebookPen,
  BarChart3,
  Trophy,
  Award,
  GitBranch,
  Crown,
  ScrollText,
  Flame,
  type LucideIcon,
} from 'lucide-react'

export type PillarId = 'home' | 'scriptures' | 'practice' | 'guide' | 'journey'

export interface PillarSubItem {
  view: ViewKey
  label: string
  shortLabel?: string
  icon: LucideIcon
}

export interface PillarConfig {
  id: PillarId
  label: string
  mobileLabel: string
  sanskritLabel: string
  description: string
  defaultView: ViewKey
  icon: LucideIcon
  views: PillarSubItem[]
}

export const PILLARS: PillarConfig[] = [
  {
    id: 'home',
    label: 'Home',
    mobileLabel: 'Home',
    sanskritLabel: 'गृहम्',
    description: 'Sanctuary, daily verse & reading pace',
    defaultView: 'home',
    icon: Home,
    views: [{ view: 'home', label: 'Dashboard', icon: Home }],
  },
  {
    id: 'scriptures',
    label: 'Scriptures',
    mobileLabel: 'Scriptures',
    sanskritLabel: 'शास्त्राणि',
    description: 'Gita, Upanishads, Stotrams & Treasury',
    defaultView: 'gita',
    icon: BookOpen,
    views: [
      { view: 'gita', label: 'Bhagavad Gita', shortLabel: 'Gita', icon: BookOpen },
      { view: 'upanishad', label: 'Upanishads', icon: ScrollText },
      { view: 'yogasutras', label: 'Yoga Sutras', icon: ScrollText },
      { view: 'ashtavakragita', label: 'Ashtavakra Gita', shortLabel: 'Ashtavakra', icon: ScrollText },
      { view: 'chalisa', label: 'Hanuman Chalisa', shortLabel: 'Chalisa', icon: Flame },
      { view: 'baan', label: 'Bajrang Baan', icon: Flame },
      { view: 'tandav', label: 'Shiv Tandav', icon: Flame },
      { view: 'treasury', label: 'Treasury', icon: Bookmark },
      { view: 'mindmap', label: 'Mind Map', icon: Network },
    ],
  },
  {
    id: 'practice',
    label: 'Practice',
    mobileLabel: 'Practice',
    sanskritLabel: 'साधनम्',
    description: '3D Japa Mala, Soundscapes & Tracker',
    defaultView: 'japa',
    icon: Disc,
    views: [
      { view: 'japa', label: '3D Japa Mala', shortLabel: 'Japa Mala', icon: Disc },
      { view: 'soundscapes', label: 'Soundscapes', icon: Headphones },
      { view: 'memorizer', label: 'Shloka Memorizer', shortLabel: 'Memorizer', icon: GraduationCap },
      { view: 'tracker', label: 'Daily Sadhana', shortLabel: 'Tracker', icon: CalendarCheck },
    ],
  },
  {
    id: 'guide',
    label: 'AI Guide',
    mobileLabel: 'AI Guide',
    sanskritLabel: 'गुरुः',
    description: 'Eternal Guru & Dharma Dilemmas',
    defaultView: 'guide',
    icon: Sparkles,
    views: [
      { view: 'guide', label: 'AI Spiritual Guide', shortLabel: 'Ask Guru', icon: Sparkles },
      { view: 'dilemma', label: 'Dharma Dilemmas', shortLabel: 'Dilemmas', icon: Compass },
    ],
  },
  {
    id: 'journey',
    label: 'Journey',
    mobileLabel: 'Journey',
    sanskritLabel: 'यात्रा',
    description: 'Journal, Analytics, Skills & Profile',
    defaultView: 'profile',
    icon: User,
    views: [
      { view: 'profile', label: 'Profile', icon: User },
      { view: 'journal', label: 'Journal', icon: NotebookPen },
      { view: 'analytics', label: 'Analytics', icon: BarChart3 },
      { view: 'challenges', label: 'Challenges', icon: Trophy },
      { view: 'achievements', label: 'Achievements', icon: Award },
      { view: 'skilltree', label: 'Skill Tree', icon: GitBranch },
      { view: 'leaderboard', label: 'Leaderboard', icon: Crown },
    ],
  },
]

export function getPillarForView(view: ViewKey): PillarConfig | null {
  if (view === 'search') return null
  return PILLARS.find((p) => p.views.some((v) => v.view === view)) ?? PILLARS[0]
}
