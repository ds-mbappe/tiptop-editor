import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Editor } from '@tiptap/react'
import TiptopEditor from './TiptopEditor'
import { getAvailableColorSections } from './availability'
import { defaultLabels, mergeLabels } from '../../labels'
import { showToast } from '../../helpers'
import type { SlashCommandGroup, TiptopEditorHandle, TiptopEditorOptions } from '../../types'

vi.mock('../../helpers', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../helpers')>(),
  showToast: vi.fn(),
}))

// jsdom has no layout: the slash menu positions itself from the caret's rectangle
const emptyRect = () => new DOMRect()
Range.prototype.getBoundingClientRect ??= emptyRect
Range.prototype.getClientRects ??= () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList

afterEach(() => {
  cleanup()
  vi.mocked(showToast).mockClear()
})

const renderEditor = async (editorOptions: TiptopEditorOptions = {}) => {
  const ref: { current: TiptopEditorHandle | null } = { current: null }
  const utils = render(<TiptopEditor ref={ref} editorOptions={{ immediatelyRender: true, ...editorOptions }} />)
  await waitFor(() => expect(ref.current?.getEditor()).toBeTruthy())
  return { ...utils, ref, editor: ref.current!.getEditor()! }
}

const slashGroups = (editor: Editor, query = ''): SlashCommandGroup[] => {
  const slash = editor.extensionManager.extensions.find(extension => extension.name === 'slash-commands')!
  const { items } = (slash.options as { suggestion: { items: (props: { query: string; editor: Editor }) => SlashCommandGroup[] } }).suggestion
  return items({ query, editor })
}

const placeholderOf = (container: HTMLElement) =>
  container.querySelector('.is-editor-empty')?.getAttribute('data-placeholder')

/** Types `/query` so the slash menu opens, and returns its element. */
const openSlashMenu = async (editor: Editor, query: string) => {
  act(() => { editor.chain().focus().insertContent(`/${query}`).run() })
  let menu: Element | null = null
  await waitFor(() => {
    menu = document.querySelector('[data-react-aria-top-layer="true"]')
    expect(menu).toBeTruthy()
  })
  return menu as unknown as HTMLElement
}

const FRENCH = {
  placeholder: 'Écrivez quelque chose…',
  link: { placeholder: 'Saisissez un lien…' },
  table: { menu: 'Options du tableau' },
  slash: {
    noResults: 'Aucun résultat',
    groups: { typography: 'Typographie' },
    commands: { heading1: { title: 'Titre 1' } },
  },
  colors: { text: { red: 'Texte rouge' } },
  toast: { error: 'Erreur' },
  upload: {
    unsupportedType: (type: string) => `Type de fichier non pris en charge : ${type}`,
    tooLarge: (sizeMb: string, maxMb: number) => `Fichier trop lourd : ${sizeMb} Mo (max. ${maxMb} Mo).`,
  },
}

describe('labels', () => {
  it('shows the English texts by default', async () => {
    const { container, editor } = await renderEditor()

    expect(placeholderOf(container)).toBe("Write something, or type '/' for commands.")
    const groups = slashGroups(editor)
    expect(groups.map(group => group.title)).toEqual(['Typography', 'Format', 'Insert'])
    expect(groups[0].commands.map(command => command.title)).toEqual(['Paragraph', 'Heading 1', 'Heading 2', 'Heading 3'])
    expect(getAvailableColorSections(editor)[0].colors.at(-1)?.tooltipText).toBe('Red text')

    const menu = await openSlashMenu(editor, 'zzz')
    expect(menu.textContent).toContain('No results')
  })

  it('uses the labels passed in editorOptions', async () => {
    const { container, editor } = await renderEditor({ labels: FRENCH })

    expect(placeholderOf(container)).toBe('Écrivez quelque chose…')
    const groups = slashGroups(editor)
    expect(groups[0].title).toBe('Typographie')
    expect(groups[0].commands[1].title).toBe('Titre 1')
    expect(slashGroups(editor, 'tit').flatMap(group => group.commands.map(command => command.key))).toEqual(['heading1'])

    const menu = await openSlashMenu(editor, 'zzz')
    expect(menu.textContent).toContain('Aucun résultat')
  })

  it('shows a translated tooltip in the menus', async () => {
    await renderEditor({ content: '<table><tr><td><p>A</p></td></tr></table>', labels: FRENCH })

    await waitFor(() => expect(document.querySelector('[aria-label="Options du tableau"]')).toBeTruthy())
    expect(document.querySelector('[aria-label="Table controls"]')).toBeNull()
  })

  it('keeps the defaults it does not override', () => {
    const labels = mergeLabels(FRENCH)

    expect(labels.colors.text.red).toBe('Texte rouge')
    expect(labels.colors.text.blue).toBe('Blue text')
    expect(labels.colors.text.title).toBe('Text color')
    expect(labels.slash.commands.heading1).toEqual({ title: 'Titre 1', description: '' })
    expect(labels.slash.commands.heading2).toEqual(defaultLabels.slash.commands.heading2)
    expect(labels.slash.groups.insert).toBe('Insert')
    expect(labels.selection).toEqual(defaultLabels.selection)
    expect(defaultLabels.placeholder).toBe("Write something, or type '/' for commands.")
  })

  it('lets explicit slashCommands customizations win', async () => {
    const { editor } = await renderEditor({
      labels: FRENCH,
      slashCommands: groups => groups.map(group => ({ ...group, title: `${group.title}!` })),
    })

    expect(slashGroups(editor)[0].title).toBe('Typographie!')
  })

  it('formats upload errors with the label functions', async () => {
    const { editor } = await renderEditor({ labels: FRENCH })
    const upload = editor.storage.imageUploaderExtension.uploadImageFromFile

    upload(editor, new File(['x'], 'a.gif', { type: 'image/gif' }), 'one', false)
    expect(showToast).toHaveBeenLastCalledWith('Erreur', 'danger', 'Type de fichier non pris en charge : image/gif')

    const big = new File(['x'], 'b.png', { type: 'image/png' })
    Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 })
    upload(editor, big, 'two', false)
    expect(showToast).toHaveBeenLastCalledWith('Erreur', 'danger', 'Fichier trop lourd : 6.00 Mo (max. 5 Mo).')
  })

  it('formats upload errors in English by default', async () => {
    const { editor } = await renderEditor()

    editor.storage.imageUploaderExtension.uploadImageFromFile(editor, new File(['x'], 'a.gif', { type: 'image/gif' }), 'one', false)
    expect(showToast).toHaveBeenLastCalledWith('Error', 'danger', 'Unsupported file type: image/gif')
  })
})
