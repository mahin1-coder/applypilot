import { cn, scoreBg } from '@/lib/utils'

interface MatchBadgeProps {
  score: number
  showLabel?: boolean
  size?: 'sm' | 'md'
}

export function MatchBadge({ score, showLabel = true, size = 'md' }: MatchBadgeProps) {
  if (score === undefined || score === null) return null

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 border rounded-md font-semibold',
        scoreBg(score),
        size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      )}
    >
      {score}
      {showLabel && <span className="font-normal opacity-70">/ 100</span>}
    </span>
  )
}
