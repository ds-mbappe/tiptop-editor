// fromHTML(): the document the web editor builds from stored HTML, without a
// DOM. Same steps as Tiptap's createDocument(): parse the HTML as a <body>,
// drop the newline-only text nodes between tags, then run ProseMirror's
// DOMParser with the web's parse rules (rules.ts).

import { DOMParser } from 'prosemirror-model'
import type { DocNode } from '../types'
import { DomElement, DomText, parseHTMLFragment } from './dom'
import type { HtmlOptions } from './flavour'
import { webSchema } from './rules'

/** Tiptap's elementFromString removeWhitespaces. */
function removeWhitespaces(el: DomElement): void {
  for (let i = el.childNodes.length - 1; i >= 0; i--) {
    const child = el.childNodes[i]
    if (child instanceof DomText && child.nodeValue && /^(\n\s\s|\n)$/.test(child.nodeValue)) el.removeChild(child)
    else if (child instanceof DomElement) removeWhitespaces(child)
  }
}

export type FromHTMLOptions = HtmlOptions

/** The JSON the web editor's getJSON() gives right after loading `html` (before any plugin runs). */
export function fromHTML(html: string, options: FromHTMLOptions = {}): DocNode {
  const body = parseHTMLFragment(html)
  removeWhitespaces(body)
  const doc = DOMParser.fromSchema(webSchema(options)).parse(body as unknown as Node)
  return doc.toJSON() as DocNode
}
