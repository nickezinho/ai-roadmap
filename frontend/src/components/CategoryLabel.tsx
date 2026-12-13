import type { Category } from '@/api/types'
import { CATEGORIES } from '@/lib/labels'
import { cn } from '@/lib/utils'

const COLORS: Record<Category, string> = {
  foundations: 'text-cat-foundations',
  data: 'text-cat-data',
  ml: 'text-cat-ml',
  'deep-learning': 'text-cat-deep-learning',
  language: 'text-cat-language',
  systems: 'text-cat-systems',
  production: 'text-cat-production',
  specialization: 'text-cat-specialization',
}

export function CategoryLabel({ category, compact, className }: { category: Category; compact?: boolean; className?: string }) {
  return (
    <span className={cn('mono inline-flex items-center gap-1.5', COLORS[category], className)}>
      <span aria-hidden="true" className="size-2 rounded-[1px] bg-current" />
      {CATEGORIES[category][compact ? 'code' : 'name']}
    </span>
  )
}
