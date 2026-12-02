import { describe, expect, it } from 'vitest'
import { fromHTML } from '../index'
import type { DocNode } from '../types'

/** The highlight of each text of a document, as [text, colour or null]. A span always adds a textStyle mark too. */
function highlights(doc: DocNode): [string, string | null][] {
  const out: [string, string | null][] = []
  const walk = (node: DocNode) => {
    if (node.type === 'text') out.push([node.text ?? '', ((node.marks ?? []).find((mark) => mark.type === 'highlight')?.attrs?.color as string | undefined) ?? null])
    node.content?.forEach(walk)
  }
  walk(doc)
  return out
}

describe('a background colour is a highlight', () => {
  it('reads a coloured span as a highlight, with the colour as the browser writes it', () => {
    expect(highlights(fromHTML('<p><span style="background-color: #fbeeb8">hi</span></p>'))).toEqual([['hi', 'rgb(251, 238, 184)']])
  })

  it('keeps a text colour and a background together', () => {
    const doc = fromHTML('<p><span style="color: red; background-color: yellow">both</span></p>')
    const text = doc.content?.[0]?.content?.[0]
    expect(text?.marks?.map((mark) => mark.type).sort()).toEqual(['highlight', 'textStyle'])
    expect(text?.marks?.find((mark) => mark.type === 'textStyle')?.attrs?.color).toBeTruthy()
  })

  it('ignores transparent, white and fully transparent backgrounds, as pasted text is full of them', () => {
    for (const background of ['transparent', '#ffffff', 'white', 'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)', 'initial']) {
      expect(highlights(fromHTML(`<p><span style="background-color: ${background}">x</span></p>`)), background).toEqual([['x', null]])
    }
  })

  it('reads a word processor paste with a background as a highlight', () => {
    const paste = '<p dir="ltr"><span style="font-size:11pt;font-family:Arial;color:#000000;background-color:#ffff00;font-weight:400">Important</span></p>'
    expect(highlights(fromHTML(paste))).toEqual([['Important', 'rgb(255, 255, 0)']])
  })
})
