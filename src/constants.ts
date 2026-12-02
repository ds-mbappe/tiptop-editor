import type { Editor, Range } from "@tiptap/react"
import type { SlashCommandGroup } from "./types"
import { defaultLabels } from "./labels"

export const colorSections = [
  {
    key: 'text',
    buttonType: 'text',
    title: defaultLabels.colors.text.title,
    colors: [
      { key: 'default', hsl: '', color: '--foreground', bgColor: '--background', tooltipText: defaultLabels.colors.text.default },
      { key: 'gray', hsl: 'hsl(0, 0%, 61%)', color: '--text-color-gray', bgColor: '', tooltipText: defaultLabels.colors.text.gray },
      { key: 'brown', hsl: 'hsl(18, 35%, 58%)', color: '--text-color-brown', bgColor: '', tooltipText: defaultLabels.colors.text.brown },
      { key: 'orange', hsl: 'hsl(25, 53%, 53%)', color: '--text-color-orange', bgColor: '', tooltipText: defaultLabels.colors.text.orange },
      { key: 'yellow', hsl: 'hsl(36, 54%, 55%)', color: '--text-color-yellow', bgColor: '', tooltipText: defaultLabels.colors.text.yellow },
      { key: 'green', hsl: 'hsl(145, 32%, 47%)', color: '--text-color-green', bgColor: '', tooltipText: defaultLabels.colors.text.green },
      { key: 'blue', hsl: 'hsl(202, 64%, 52%)', color: '--text-color-blue', bgColor: '', tooltipText: defaultLabels.colors.text.blue },
      { key: 'purple', hsl: 'hsl(270, 55%, 62%)', color: '--text-color-purple', bgColor: '', tooltipText: defaultLabels.colors.text.purple },
      { key: 'pink', hsl: 'hsl(329, 57%, 58%)', color: '--text-color-pink', bgColor: '', tooltipText: defaultLabels.colors.text.pink },
      { key: 'red', hsl: 'hsl(1, 69%, 60%)', color: '--text-color-red', bgColor: '', tooltipText: defaultLabels.colors.text.red },
    ]
  },
  {
    key: 'highlight',
    buttonType: 'highlight',
    title: defaultLabels.colors.highlight.title,
    colors: [
      { key: 'default', hsl: '', color: '--background', bgColor: '--background', tooltipText: defaultLabels.colors.highlight.default },
      { key: 'gray', hsl: 'hsl(0, 0%, 61%)', color: '--text-color-gray', bgColor: '--text-color-gray', tooltipText: defaultLabels.colors.highlight.gray },
      { key: 'brown', hsl: 'hsl(18, 35%, 58%)', color: '--text-color-brown', bgColor: '--text-color-brown', tooltipText: defaultLabels.colors.highlight.brown },
      { key: 'orange', hsl: 'hsl(25, 53%, 53%)', color: '--text-color-orange', bgColor: '--text-color-orange', tooltipText: defaultLabels.colors.highlight.orange },
      { key: 'yellow', hsl: 'hsl(36, 54%, 55%)', color: '--text-color-yellow', bgColor: '--text-color-yellow', tooltipText: defaultLabels.colors.highlight.yellow },
      { key: 'green', hsl: 'hsl(145, 32%, 47%)', color: '--text-color-green', bgColor: '--text-color-green', tooltipText: defaultLabels.colors.highlight.green },
      { key: 'blue', hsl: 'hsl(202, 64%, 52%)', color: '--text-color-blue', bgColor: '--text-color-blue', tooltipText: defaultLabels.colors.highlight.blue },
      { key: 'purple', hsl: 'hsl(270, 55%, 62%)', color: '--text-color-purple', bgColor: '--text-color-purple', tooltipText: defaultLabels.colors.highlight.purple },
      { key: 'pink', hsl: 'hsl(329, 57%, 58%)', color: '--text-color-pink', bgColor: '--text-color-pink', tooltipText: defaultLabels.colors.highlight.pink },
      { key: 'red', hsl: 'hsl(1, 69%, 60%)', color: '--text-color-red', bgColor: '--text-color-red', tooltipText: defaultLabels.colors.highlight.red },
    ]
  },
]

export const commandGroups: SlashCommandGroup[] = [
  {
    key: 'typography',
    title: defaultLabels.slash.groups.typography,
    commands: [
      {
        key: 'paragraph',
        title: defaultLabels.slash.commands.paragraph.title,
        icon: 'Type',
        description: defaultLabels.slash.commands.paragraph.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).setNode('paragraph').run()
        },
      },
      {
        key: 'heading1',
        title: defaultLabels.slash.commands.heading1.title,
        icon: 'Heading1',
        description: defaultLabels.slash.commands.heading1.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run()
        },
      },
      {
        key: 'heading2',
        title: defaultLabels.slash.commands.heading2.title,
        icon: 'Heading2',
        description: defaultLabels.slash.commands.heading2.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run()
        },
      },
      {
        key: 'heading3',
        title: defaultLabels.slash.commands.heading3.title,
        icon: 'Heading3',
        description: defaultLabels.slash.commands.heading3.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run()
        },
      },
    ]
  },
  {
    key: 'format',
    title: defaultLabels.slash.groups.format,
    commands: [
      {
        key: 'bulletList',
        title: defaultLabels.slash.commands.bulletList.title,
        icon: 'List',
        description: defaultLabels.slash.commands.bulletList.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).toggleList('bulletList', 'listItem').run()
        },
      },
      {
        key: 'orderedList',
        title: defaultLabels.slash.commands.orderedList.title,
        icon: 'ListOrdered',
        description: defaultLabels.slash.commands.orderedList.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).toggleList('orderedList', 'listItem').run()
        },
      },
      {
        key: 'taskList',
        title: defaultLabels.slash.commands.taskList.title,
        icon: 'ListTodo',
        description: defaultLabels.slash.commands.taskList.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).toggleList('taskList', 'taskItem').run()
        },
      },
      {
        key: 'blockquote',
        title: defaultLabels.slash.commands.blockquote.title,
        icon: 'Quote',
        description: defaultLabels.slash.commands.blockquote.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).toggleBlockquote().run()
        },
      },
      {
        key: 'codeBlock',
        title: defaultLabels.slash.commands.codeBlock.title,
        icon: 'SquareCode',
        description: defaultLabels.slash.commands.codeBlock.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).toggleCodeBlock().run()
        },
      },
    ]
  },
  {
    key: 'insert',
    title: defaultLabels.slash.groups.insert,
    commands: [
      {
        key: 'horizontalRule',
        title: defaultLabels.slash.commands.horizontalRule.title,
        icon: 'Minus',
        description: defaultLabels.slash.commands.horizontalRule.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).setHorizontalRule().run()
        },
      },
      {
        key: 'imageUploader',
        title: defaultLabels.slash.commands.imageUploader.title,
        icon: 'Image',
        description: defaultLabels.slash.commands.imageUploader.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).insertImageUploader().run()
        },
      },
      {
        key: 'table',
        title: defaultLabels.slash.commands.table.title,
        icon: 'Table2',
        description: defaultLabels.slash.commands.table.description,
        command: ({ editor, range }: { editor: Editor, range: Range }) => {
          editor.chain().focus().deleteRange(range).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
        },
      },
    ]
  }
]
