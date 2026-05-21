import { cn } from '@/lib/utils'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'custom'
  className?: string
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  const variants = {
    default: 'bg-gray-800 text-gray-300 border-gray-700',
    success: 'bg-green-900/50 text-green-300 border-green-800',
    warning: 'bg-yellow-900/50 text-yellow-300 border-yellow-800',
    danger: 'bg-red-900/50 text-red-300 border-red-800',
    info: 'bg-brand-900/50 text-brand-300 border-brand-800',
    custom: '',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  )
}
