// @vitest-environment jsdom
// Every stored document parses to the same tree as a browser's (local only).
import { describe, expect, it } from 'vitest'
import { parseHTMLFragment, serializeChildren } from '../html/dom'
import { corpus, corpusDir } from './support/corpus'

const browser = (html: string) =>
  new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body.innerHTML.replace(/<!--[\s\S]*?-->/g, '')

describe.skipIf(!corpusDir)('pure HTML parser on the real corpus', () => {
  it('builds the browser tree for every stored document', () => {
    const docs = corpus()
    const failures: string[] = []
    for (const doc of docs) {
      const mine = serializeChildren(parseHTMLFragment(doc.html))
      const theirs = browser(doc.html)
      if (mine !== theirs) {
        let i = 0
        while (mine[i] === theirs[i]) i++
        failures.push(`${doc.id} @${i}\n  mine:    ${mine.slice(Math.max(0, i - 80), i + 80)}\n  browser: ${theirs.slice(Math.max(0, i - 80), i + 80)}`)
      }
    }
    console.log(`[corpus] ${docs.length} documents, ${failures.length} differ`)
    expect(failures.slice(0, 5)).toEqual([])
  })
})
