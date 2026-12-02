import { cn } from '@heroui/react'
import type { icons } from 'lucide-react'
import { DynamicIcon, iconNames, type IconName } from 'lucide-react/dynamic'
import { memo } from 'react'
import { builtInIcons } from './builtInIcons'

export type IconProps = {
  name: keyof typeof icons
  className?: string
  strokeWidth?: number
}

const pascal = (fileName: string) => fileName.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('')
let fileNames: Map<string, IconName> | undefined

/** lucide's file name for a component name (`Heading1` → `heading-1`), read from lucide's own list. */
export const toIconFileName = (name: string): IconName | undefined => {
  fileNames ??= new Map(iconNames.map((fileName) => [pascal(fileName), fileName]))
  return fileNames.get(name)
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
