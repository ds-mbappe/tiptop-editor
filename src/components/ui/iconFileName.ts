import { iconNames, type IconName } from 'lucide-react/dynamic'

const pascal = (fileName: string) => fileName.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('')
let fileNames: Map<string, IconName> | undefined

/** lucide's file name for a component name (`Heading1` → `heading-1`), read from lucide's own list. */
export const toIconFileName = (name: string): IconName | undefined => {
  fileNames ??= new Map(iconNames.map((fileName) => [pascal(fileName), fileName]))
  return fileNames.get(name)
}
