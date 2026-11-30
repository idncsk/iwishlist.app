import { BookOpen, Plane, Shirt, Smartphone, Sparkles, Gift, type LucideIcon } from 'lucide-react'

export type ItemType = 'BOOK' | 'TRIP' | 'CLOTHING' | 'ELECTRONICS' | 'EXPERIENCE' | 'OTHER'

interface ItemTypeConfig {
  value: ItemType
  icon: LucideIcon
  labelKey: 'book' | 'trip' | 'clothing' | 'electronics' | 'experience' | 'other'
}

export const ITEM_TYPES: ItemTypeConfig[] = [
  { value: 'BOOK', icon: BookOpen, labelKey: 'book' },
  { value: 'TRIP', icon: Plane, labelKey: 'trip' },
  { value: 'CLOTHING', icon: Shirt, labelKey: 'clothing' },
  { value: 'ELECTRONICS', icon: Smartphone, labelKey: 'electronics' },
  { value: 'EXPERIENCE', icon: Sparkles, labelKey: 'experience' },
  { value: 'OTHER', icon: Gift, labelKey: 'other' },
]

export const getItemTypeConfig = (type?: string | null) =>
  ITEM_TYPES.find((t) => t.value === type)
