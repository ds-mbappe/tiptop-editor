import type { Editor } from '@tiptap/react'
import { colorSections, commandGroups } from '../../constants'
import { defaultLabels } from '../../labels'
import type { SlashCommandGroup, TiptopLabels } from '../../types'

/**
 * Feature checks shared by every menu, so that a disabled (or replaced) extension
 * never leaves a button or command behind that would do nothing.
 * They look at the editor's actual extensions and schema, so they also work when
 * a built-in extension is replaced by a custom one with the same name.
 */

export const hasExtension = (editor: Editor, name: string) =>
  editor.extensionManager.extensions.some(extension => extension.name === name)

const hasNode = (editor: Editor, name: string) => Boolean(editor.schema.nodes[name])

const headingLevels = (editor: Editor): number[] => {
  const heading = editor.extensionManager.extensions.find(extension => extension.name === 'heading')
  return (heading?.options as { levels?: number[] } | undefined)?.levels ?? []
}

/** Whether a built-in slash / "Transform into" command can run in this editor. */
export const isBuiltInCommandAvailable = (editor: Editor, key: string): boolean => {
  const heading = /^heading(\d)$/.exec(key)
  if (heading) return hasNode(editor, 'heading') && headingLevels(editor).includes(Number(heading[1]))

  switch (key) {
    case 'paragraph': return true
    case 'bulletList':
    case 'orderedList':
    case 'taskList':
    case 'blockquote':
    case 'codeBlock':
    case 'horizontalRule':
    case 'imageUploader':
    case 'table':
      return hasNode(editor, key)
    default:
      return true
  }
}

type SlashLabels = TiptopLabels['slash']

/** The built-in command groups in the given labels, limited to the enabled extensions (empty groups removed). */
export const getAvailableCommandGroups = (editor: Editor, labels: TiptopLabels = defaultLabels): SlashCommandGroup[] =>
  commandGroups
    .map(group => ({
      ...group,
      title: labels.slash.groups[group.key as keyof SlashLabels['groups']] ?? group.title,
      commands: group.commands
        .filter(command => isBuiltInCommandAvailable(editor, command.key))
        .map(command => ({ ...command, ...labels.slash.commands[command.key as keyof SlashLabels['commands']] })),
    }))
    .filter(group => group.commands.length > 0)

/** Text color / highlight palettes in the given labels, limited to the enabled extensions. */
export const getAvailableColorSections = (editor: Editor, labels: TiptopLabels = defaultLabels) =>
  colorSections
    .filter(section => hasExtension(editor, section.buttonType === 'text' ? 'color' : 'highlight'))
    .map(section => {
      const names = labels.colors[section.key as keyof TiptopLabels['colors']]
      return {
        ...section,
        title: names.title,
        colors: section.colors.map(color => ({ ...color, tooltipText: names[color.key as keyof typeof names] })),
      }
    })
