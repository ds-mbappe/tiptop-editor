import { cn } from '@heroui/react'
import type { icons } from 'lucide-react'
import { DynamicIcon } from 'lucide-react/dynamic'
import { memo } from 'react'
import { builtInIcons } from './builtInIcons'
import { toIconFileName } from './iconFileName'

export type IconProps = {
  name: keyof typeof icons
  className?: string
  strokeWidth?: number
}

export const Icon = memo(({ name, className, strokeWidth }: IconProps) => {
  const classes = cn('w-4 h-4', className)
  const stroke = strokeWidth || 2.5
  const BuiltIn = builtInIcons[name]
  if (BuiltIn) return <BuiltIn className={classes} strokeWidth={stroke} />
  // Any other lucide icon loads on demand, so the whole icon set never ships with the editor.
  const fileName = toIconFileName(name)
  return fileName ? <DynamicIcon name={fileName} className={classes} strokeWidth={stroke} /> : null
})

Icon.displayName = 'Icon'

export default Icon
