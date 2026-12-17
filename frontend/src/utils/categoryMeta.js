import {
  Headphones, Smartphone, Laptop, Shirt, Sparkles, Footprints, Watch, BookOpen, CookingPot, Armchair,
  Lamp, Droplet, Dumbbell, Trophy, Puzzle, Baby, Coffee, PawPrint, Car, PenTool, Music, Sprout, Package,
} from 'lucide-react'

// Hue per category family: soft background, deeper foreground. Ordered by most specific match first.
const RULES = [
  [/mobile|phone/i, Smartphone, ['#e3ecf4', '#3d5a78']],
  [/computer|laptop/i, Laptop, ['#e4e6f2', '#434a7a']],
  [/electronic/i, Headphones, ['#e6ebf0', '#384b5e']],
  [/women/i, Sparkles, ['#f6e3e6', '#8a3d4e']],
  [/cloth|fashion|apparel/i, Shirt, ['#efe6dc', '#6e4f33']],
  [/foot|shoe/i, Footprints, ['#f1e7dc', '#7a5232']],
  [/watch|jewel/i, Watch, ['#f3ecdc', '#7d6326']],
  [/book/i, BookOpen, ['#ece4d8', '#5e4630']],
  [/kitchen|home &/i, CookingPot, ['#f4e4da', '#8e4a2a']],
  [/furniture/i, Armchair, ['#ebe3d9', '#5f4a37']],
  [/decor/i, Lamp, ['#f5ead8', '#8a6424']],
  [/beauty|personal/i, Droplet, ['#f7e4e9', '#8e3f5c']],
  [/health|fitness/i, Dumbbell, ['#e2eee6', '#3e6a4c']],
  [/sport|outdoor/i, Trophy, ['#e4eddc', '#4c6a30']],
  [/toy|game/i, Puzzle, ['#f6e8d6', '#8f5a1f']],
  [/baby/i, Baby, ['#e5eef2', '#3f6475']],
  [/grocery|gourmet|food/i, Coffee, ['#eee5d6', '#6b5028']],
  [/pet/i, PawPrint, ['#ede6dd', '#6a5440']],
  [/auto|car/i, Car, ['#e4e6e9', '#40474f']],
  [/station|office/i, PenTool, ['#e8e6f0', '#4e4878']],
  [/music|instrument/i, Music, ['#efe2ec', '#6e3a63']],
  [/garden/i, Sprout, ['#e1ecdf', '#3d6438']],
]

const cache = new Map()

/** Icon and colours for a category name; unknown categories get a stable neutral tint. */
export function categoryMeta(name = '') {
  if (cache.has(name)) return cache.get(name)
  const rule = RULES.find(([re]) => re.test(name))
  const meta = rule
    ? { icon: rule[1], bg: rule[2][0], fg: rule[2][1] }
    : { icon: Package, bg: '#ece7e1', fg: '#5c524a' }
  cache.set(name, meta)
  return meta
}
