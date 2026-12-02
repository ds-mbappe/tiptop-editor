import type { TiptopIcon } from '../../types'
import Icon from './Icon'

/** Renders a command icon given as a lucide icon name or as a React element. */
const CommandIcon = ({ icon }: { icon: TiptopIcon }) =>
  typeof icon === 'string' ? <Icon name={icon} /> : <span className='flex w-4 h-4 items-center justify-center'>{icon}</span>

export default CommandIcon
