import type { TiptopIcon } from '../../types'
import Icon from './Icon'

/** Renders a command icon given as a lucide icon name or as a React element. */
const CommandIcon = ({ icon }: { icon: TiptopIcon }) =>
  typeof icon === 'string' ? <Icon name={icon} /> : <span className='tt:flex tt:w-4 tt:h-4 tt:items-center tt:justify-center'>{icon}</span>

export default CommandIcon
