import { cn } from '@heroui/react'
import { icons } from 'lucide-react'
import { memo } from 'react'

export type IconProps = {
  name: keyof typeof icons
  className?: string
  strokeWidth?: number
}

export const Icon = memo(({ name, className, strokeWidth }: IconProps) => {
  const IconComponent = icons[name]

  if (!IconComponent) {
    return null
  }

  return <IconComponent className={cn('tt:w-4 tt:h-4', className)} strokeWidth={strokeWidth || 2.5} />
})

Icon.displayName = 'Icon'

export default Icon