import { afterEach, describe, expect, it } from 'vitest'
import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { applyTargetedUpdate, applyTargetedUpdates, formatMegabytes, getDocumentMap, getValueAtPath } from './helpers'

let editor: Editor | null = null

const createEditor = (content: string) => {
  editor = new Editor({ extensions: [StarterKit], content })
  return editor
}

afterEach(() => {
  editor?.destroy()
  editor = null
})

describe('getDocumentMap', () => {
  it('lists every top-level block with its text and words', () => {
    const map = getDocumentMap(createEditor('<h1>Hello world</h1><p>Second  block here</p>'))

    expect(map.nodes).toHaveLength(2)
    expect(map.nodes[0]).toMatchObject({ index: 0, type: 'heading', text: 'Hello world' })
    expect(map.nodes[1].words.map((w) => w.text)).toEqual(['Second', 'block', 'here'])
  })

  it('returns word positions that point at the word in the document', () => {
    const ed = createEditor('<p>Hello <strong>bold</strong> world</p>')
    const { nodes } = getDocumentMap(ed)

    for (const word of nodes[0].words) {
      expect(ed.state.doc.textBetween(word.absFrom, word.absTo)).toBe(word.text)
    }
  })

  it('matches the example documented in the README', () => {
    const [node] = getDocumentMap(createEditor('<p>Hello world</p>')).nodes

    expect(node).toMatchObject({
      index: 0,
      type: 'paragraph',
      text: 'Hello world',
      absFrom: 0,
      absTo: 13,
      words: [
        { index: 0, text: 'Hello', absFrom: 1, absTo: 6 },
        { index: 1, text: 'world', absFrom: 7, absTo: 12 },
      ],
    })
    expect(node.charMap.slice(0, 3)).toEqual([1, 2, 3])
  })

  it('maps each character to an absolute position', () => {
    const ed = createEditor('<p>abc</p>')
    const [node] = getDocumentMap(ed).nodes

    expect(node.charMap).toHaveLength(3)
    expect(ed.state.doc.textBetween(node.charMap[1], node.charMap[1] + 1)).toBe('b')
  })
})

describe('applyTargetedUpdate', () => {
  it('replaces a single word', () => {
    const ed = createEditor('<p>Hello world</p>')

    expect(applyTargetedUpdate(ed, { nodeIndex: 0, wordIndex: 0, replacement: 'Bonjour' })).toBe(true)
    expect(ed.getText()).toBe('Bonjour world')
  })

  it('preserves marks on plain-text replacements', () => {
    const ed = createEditor('<p>Hello <strong>bold</strong> world</p>')

    applyTargetedUpdate(ed, { nodeIndex: 0, wordIndex: 1, replacement: 'gras' })

    expect(ed.getHTML()).toBe('<p>Hello <strong>gras</strong> world</p>')
  })

  it('replaces a word range', () => {
    const ed = createEditor('<p>one two three four</p>')

    applyTargetedUpdate(ed, { nodeIndex: 0, wordRange: [1, 2], replacement: '2 3' })

    expect(ed.getText()).toBe('one 2 3 four')
  })

  it('replaces a character range', () => {
    const ed = createEditor('<p>abcdef</p>')

    applyTargetedUpdate(ed, { nodeIndex: 0, charFrom: 2, charTo: 4, replacement: 'XY' })

    expect(ed.getText()).toBe('abXYef')
  })

  it('replaces the whole block text when no sub-selection is given', () => {
    const ed = createEditor('<p>first</p><p>second</p>')

    applyTargetedUpdate(ed, { nodeIndex: 1, replacement: 'replaced' })

    expect(ed.getHTML()).toBe('<p>first</p><p>replaced</p>')
  })

  it('accepts rich JSON content', () => {
    const ed = createEditor('<p>Hello world</p>')

    applyTargetedUpdate(ed, {
      nodeIndex: 0,
      wordIndex: 1,
      replacement: [{ type: 'text', text: 'there', marks: [{ type: 'italic' }] }],
    })

    expect(ed.getHTML()).toBe('<p>Hello <em>there</em></p>')
  })

  it('deletes the target when the replacement is empty', () => {
    const ed = createEditor('<p>keep remove</p>')

    applyTargetedUpdate(ed, { nodeIndex: 0, wordIndex: 1, replacement: '' })

    expect(ed.getText()).toBe('keep ')
  })

  it('returns false and leaves the document untouched for an unknown target', () => {
    const ed = createEditor('<p>Hello</p>')

    expect(applyTargetedUpdate(ed, { nodeIndex: 5, replacement: 'x' })).toBe(false)
    expect(applyTargetedUpdate(ed, { nodeIndex: 0, wordIndex: 3, replacement: 'x' })).toBe(false)
    expect(ed.getText()).toBe('Hello')
  })
})

describe('applyTargetedUpdates', () => {
  it('applies several updates against the original positions in one transaction', () => {
    const ed = createEditor('<p>a b c</p><p>d e f</p>')
    let transactions = 0
    ed.on('transaction', () => transactions++)

    const ok = applyTargetedUpdates(ed, [
      { nodeIndex: 0, wordIndex: 0, replacement: 'AAAA' },
      { nodeIndex: 0, wordIndex: 2, replacement: 'CCCC' },
      { nodeIndex: 1, wordIndex: 1, replacement: 'EEEE' },
    ])

    expect(ok).toBe(true)
    expect(transactions).toBe(1)
    expect(ed.getHTML()).toBe('<p>AAAA b CCCC</p><p>d EEEE f</p>')
  })

  it('returns true for an empty list and false when nothing resolves', () => {
    const ed = createEditor('<p>Hello</p>')

    expect(applyTargetedUpdates(ed, [])).toBe(true)
    expect(applyTargetedUpdates(ed, [
      { nodeIndex: 9, replacement: 'x' },
      { nodeIndex: 8, replacement: 'y' },
    ])).toBe(false)
  })
})

describe('getValueAtPath', () => {
  const source = { data: { file: { url: 'https://cdn/x.png' } }, list: ['a'] }

  it('reads nested values from a dotted path or an array path', () => {
    expect(getValueAtPath(source, 'data.file.url')).toBe('https://cdn/x.png')
    expect(getValueAtPath(source, ['data', 'file', 'url'])).toBe('https://cdn/x.png')
  })

  it('returns undefined for missing segments', () => {
    expect(getValueAtPath(source, 'data.missing.url')).toBeUndefined()
    expect(getValueAtPath(source, 'list.0.nope')).toBeUndefined()
  })
})

describe('formatMegabytes', () => {
  it('drops trailing zeros and keeps the requested decimals', () => {
    expect(formatMegabytes(5 * 1024 * 1024)).toBe('5MB')
    expect(formatMegabytes(512 * 1024)).toBe('0.5MB')
    expect(formatMegabytes(5.04 * 1024 * 1024, 2)).toBe('5.04MB')
  })
})
