import {
  BookOpen,
  Drama,
  Flame,
  Moon,
  Podcast,
  Repeat,
  Sparkles,
  Sun,
} from 'lucide-react'

// The first VISIBLE_RECIPE_COUNT show on the home sidebar; the rest live in the Filters sheet.
export const VISIBLE_RECIPE_COUNT = 3

export const DIRECTORY_RECIPES = [
  { Icon: Moon, label: 'Dark but not taboo', taste: { edge: 3, profanity: 1 } },
  { Icon: Flame, label: 'Unhinged energy', mood: 'unhinged' },
  { Icon: BookOpen, label: 'Raw & confessional', mood: 'raw', tag: 'confessional' },
  { Icon: Podcast, label: 'Podcast-first', category: 'podcast' },
  { Icon: Drama, label: 'Absurdists', mood: 'absurd' },
  { Icon: Sun, label: 'Feel-good & light', mood: 'lighthearted' },
  { Icon: Repeat, label: 'Rewatchable specials', mood: 'rewatchable', category: 'standup' },
  { Icon: Flame, label: 'No limits (taboo)', taste: { edge: 4, profanity: 3 } },
  { Icon: Sparkles, label: 'Sketch & TV', category: 'sketch' },
]
