// @vitest-environment jsdom
// Real stored documents (local only, SCHEMA_CORPUS_DIR; see support/corpus.ts).
import { describe, expect, it } from 'vitest'
import { fromHTML, toHTML } from '../index'
import { parseHTMLFragment, serializeChildren } from '../html/dom'
import { corpus, corpusDir } from './support/corpus'
import { STACK, webLoad, webParse } from './support/tiptap'

const tiptap = STACK === 'next' ? '3.33' : '3.22'
const browser = (html: string) =>
  new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body.innerHTML.replace(/<!--[\s\S]*?-->/g, '')

function compare(label: string, pairs: Iterable<[string, string, string]>) {
  const failures: string[] = []
  let count = 0
  for (const [id, mine, theirs] of pairs) {
    count++
    if (mine === theirs) continue
    let i = 0
    while (mine[i] === theirs[i]) i++
    failures.push(`${id} @${i}\n  mine: ${mine.slice(Math.max(0, i - 100), i + 100)}\n  web:  ${theirs.slice(Math.max(0, i - 100), i + 100)}`)
  }
  console.log(`[corpus:${STACK}] ${label}: ${count} documents, ${failures.length} differ`)
  return failures
}

describe.skipIf(!corpusDir)(`real corpus (${STACK})`, () => {
  const docs = corpus()

  it('the pure DOM equals the browser DOM', () => {
    const failures = compare('dom', docs.map(d => [d.id, serializeChildren(parseHTMLFragment(d.html)), browser(d.html)] as [string, string, string]))
    expect(failures.slice(0, 3)).toEqual([])
  })

  it('fromHTML equals the web parse', () => {
    const failures = compare('fromHTML', docs.map(d => [d.id, JSON.stringify(fromHTML(d.html, { tiptap })), JSON.stringify(webParse(d.html))] as [string, string, string]))
    expect(failures.slice(0, 3)).toEqual([])
  })

  it('no edit, no change: the web loads toHTML(fromHTML(html)) as it loads html', () => {
    const failures = compare('round-trip', docs.map(d => [d.id, JSON.stringify(webLoad(toHTML(fromHTML(d.html, { tiptap }), { tiptap }))), JSON.stringify(webLoad(d.html))] as [string, string, string]))
    expect(failures.slice(0, 3)).toEqual([])
  })
})
