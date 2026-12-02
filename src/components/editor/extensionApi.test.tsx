import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Node } from '@tiptap/core'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import type { Editor } from '@tiptap/react'
import TiptopEditor from './TiptopEditor'
import { lowlight } from '../../extensions/CodeBlock'
import { getAvailableColorSections, hasExtension } from './availability'
import type { SlashCommandGroup, SlashCommandItem, TiptopEditorHandle, TiptopEditorOptions } from '../../types'

afterEach(cleanup)

const renderEditor = async (editorOptions: TiptopEditorOptions = {}) => {
  const ref: { current: TiptopEditorHandle | null } = { current: null }
  const utils = render(<TiptopEditor ref={ref} editorOptions={{ immediatelyRender: true, ...editorOptions }} />)
  await waitFor(() => expect(ref.current?.getEditor()).toBeTruthy())
  return { ...utils, ref, editor: ref.current!.getEditor()! }
}

/** What the slash menu would show for `/query`. */
const slashItems = (editor: Editor, query = ''): SlashCommandGroup[] => {
  const slash = editor.extensionManager.extensions.find(extension => extension.name === 'slash-commands')!
  const { items } = (slash.options as { suggestion: { items: (props: { query: string; editor: Editor }) => SlashCommandGroup[] } }).suggestion
  return items({ query, editor })
}
const slashKeys = (editor: Editor, query = '') => slashItems(editor, query).flatMap(group => group.commands.map(command => command.key))

const ALL_BUILT_IN_COMMANDS = [
  'paragraph', 'heading1', 'heading2', 'heading3', 'bulletList', 'orderedList', 'taskList',
  'blockquote', 'codeBlock', 'horizontalRule', 'imageUploader', 'table',
]

describe('builtInExtensions', () => {
  it('keeps every built-in by default', async () => {
    const { editor } = await renderEditor()

    expect(slashKeys(editor)).toEqual(ALL_BUILT_IN_COMMANDS)
    for (const name of ['table', 'imageUploader', 'codeBlock', 'horizontalRule', 'taskList']) {
      expect(editor.schema.nodes[name], name).toBeDefined()
    }
    expect(hasExtension(editor, 'emoji')).toBe(true)
    expect(getAvailableColorSections(editor).map(section => section.key)).toEqual(['text', 'highlight'])
  })

  it('removes a disabled extension and its slash commands', async () => {
    const { editor } = await renderEditor({ builtInExtensions: { table: false, image: false, emoji: false, lists: false } })

    expect(editor.schema.nodes.table).toBeUndefined()
    expect(editor.schema.nodes.imageUploader).toBeUndefined()
    expect(hasExtension(editor, 'emoji')).toBe(false)
    expect(slashKeys(editor)).toEqual(['paragraph', 'heading1', 'heading2', 'heading3', 'blockquote', 'codeBlock', 'horizontalRule'])
  })

  it('passes StarterKit options and keeps the editor defaults it does not override', async () => {
    const { editor } = await renderEditor({
      builtInExtensions: { starterKit: { heading: { levels: [1, 2] }, link: { openOnClick: true }, bold: false } },
    })

    expect(slashKeys(editor)).not.toContain('heading3')
    expect(slashKeys(editor)).toContain('heading2')
    expect(hasExtension(editor, 'bold')).toBe(false)
    expect(hasExtension(editor, 'italic')).toBe(true)
    const link = editor.extensionManager.extensions.find(extension => extension.name === 'link')!
    expect(link.options).toMatchObject({ openOnClick: true, defaultProtocol: 'https' })
  })

  it('hides the matching color palette', async () => {
    const { editor } = await renderEditor({ builtInExtensions: { color: false } })

    expect(getAvailableColorSections(editor).map(section => section.key)).toEqual(['highlight'])
  })

  it('configures the placeholder', async () => {
    const { container } = await renderEditor({ builtInExtensions: { placeholder: { placeholder: 'Start typing…' } } })

    expect(container.querySelector('.is-editor-empty')?.getAttribute('data-placeholder')).toBe('Start typing…')
  })

  it('lets a disabled built-in be replaced without a duplicate warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const MyCodeBlock = CodeBlockLowlight.configure({ lowlight, HTMLAttributes: { class: 'my-code' } })

    const { editor } = await renderEditor({ builtInExtensions: { codeBlock: false }, extraExtensions: [MyCodeBlock] })

    expect(warn).not.toHaveBeenCalled()
    expect(slashKeys(editor)).toContain('codeBlock')
    editor.commands.setContent('<pre><code>x</code></pre>')
    expect(editor.getHTML()).toContain('class="my-code"')
    warn.mockRestore()
  })

  it('still warns about a duplicate that was not disabled', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await renderEditor({ extraExtensions: [CodeBlockLowlight.configure({ lowlight })] })

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('builtInExtensions'))
    warn.mockRestore()
  })
})

describe('slashCommands', () => {
  const Callout = Node.create({
    name: 'callout',
    group: 'block',
    content: 'inline*',
    parseHTML: () => [{ tag: 'div[data-callout]' }],
    renderHTML: () => ['div', { 'data-callout': '' }, 0],
  })

  const calloutCommand: SlashCommandItem = {
    key: 'callout',
    title: 'Callout',
    icon: <svg data-testid="callout-icon" />,
    keywords: ['note', 'tip'],
    command: ({ editor, range }) => { editor.chain().focus().deleteRange(range).setNode('callout').run() },
  }

  it('adds a custom group that can be found by title or keyword and runs', async () => {
    const { editor } = await renderEditor({
      extraExtensions: [Callout],
      slashCommands: groups => [...groups, { key: 'custom', title: 'Custom', commands: [calloutCommand] }],
    })

    expect(slashKeys(editor)).toEqual([...ALL_BUILT_IN_COMMANDS, 'callout'])
    expect(slashKeys(editor, 'call')).toEqual(['callout'])
    expect(slashKeys(editor, 'tip')).toEqual(['callout'])

    editor.commands.setContent('<p>/</p>')
    calloutCommand.command({ editor, range: { from: 1, to: 2 } })
    expect(editor.getHTML()).toMatch(/^<div data-callout=""><\/div>/)
  })

  it('can remove and reorder built-in commands', async () => {
    const { editor } = await renderEditor({
      slashCommands: groups => groups
        .map(group => ({ ...group, commands: group.commands.filter(command => command.key !== 'table') }))
        .reverse(),
    })

    expect(slashItems(editor).map(group => group.key)).toEqual(['insert', 'format', 'typography'])
    expect(slashKeys(editor)).not.toContain('table')
  })

  it('receives only the enabled built-ins', async () => {
    const received: string[] = []
    const { editor } = await renderEditor({
      builtInExtensions: { table: false },
      slashCommands: groups => { received.push(...groups.flatMap(group => group.commands.map(command => command.key))); return groups },
    })

    slashItems(editor)
    expect(received).not.toContain('table')
  })
})

describe('editor lifecycle', () => {
  it('keeps the same editor when re-rendered with inline options and functions', async () => {
    const options = (): TiptopEditorOptions => ({
      immediatelyRender: true,
      imgUploadUrl: '/upload',
      imgUploadHeaders: { Authorization: 'Bearer x' },
      imgUploadResponseKey: response => response.url as string,
      builtInExtensions: { table: false, starterKit: { heading: { levels: [1, 2] } } },
      slashCommands: groups => groups,
    })
    const ref: { current: TiptopEditorHandle | null } = { current: null }
    const { rerender } = render(<TiptopEditor ref={ref} editorOptions={options()} />)
    await waitFor(() => expect(ref.current?.getEditor()).toBeTruthy())
    const first = ref.current!.getEditor()

    rerender(<TiptopEditor ref={ref} editorOptions={options()} />)
    rerender(<TiptopEditor ref={ref} editorOptions={options()} />)

    expect(ref.current!.getEditor()).toBe(first)
  })

  it('applies a new slashCommands function without recreating the editor', async () => {
    const ref: { current: TiptopEditorHandle | null } = { current: null }
    const { rerender } = render(<TiptopEditor ref={ref} editorOptions={{ immediatelyRender: true }} />)
    await waitFor(() => expect(ref.current?.getEditor()).toBeTruthy())
    const first = ref.current!.getEditor()!

    rerender(<TiptopEditor ref={ref} editorOptions={{ immediatelyRender: true, slashCommands: () => [] }} />)

    expect(ref.current!.getEditor()).toBe(first)
    expect(slashItems(first)).toEqual([])
  })

  it('recreates the editor when the built-in configuration changes', async () => {
    const ref: { current: TiptopEditorHandle | null } = { current: null }
    const { rerender } = render(<TiptopEditor ref={ref} editorOptions={{ immediatelyRender: true }} />)
    await waitFor(() => expect(ref.current?.getEditor()).toBeTruthy())
    const first = ref.current!.getEditor()

    rerender(<TiptopEditor ref={ref} editorOptions={{ immediatelyRender: true, builtInExtensions: { table: false } }} />)

    await waitFor(() => expect(ref.current!.getEditor()).not.toBe(first))
    expect(ref.current!.getEditor()!.schema.nodes.table).toBeUndefined()
  })
})
