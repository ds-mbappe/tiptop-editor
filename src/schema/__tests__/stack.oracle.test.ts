// Proves which Tiptap each project really loads, so a green "web-prod" run
// cannot silently be this repo's Tiptap.
import { describe, expect, it } from 'vitest'
// @ts-expect-error not in the package's exports; vitest.config.ts aliases the file
import core from '@tiptap/core/package.json'
// @ts-expect-error not in the package's exports; vitest.config.ts aliases the file
import pm from 'prosemirror-model/package.json'
import { STACK } from './support/tiptap'

describe('oracle stack', () => {
  it(`runs on the ${STACK} Tiptap`, () => {
    console.log(`[oracle] ${STACK}: @tiptap/core ${core.version}, prosemirror-model ${pm.version}`)
    if (STACK === 'web-prod') expect(core.version).toBe('3.22.5')
    else expect(core.version).not.toBe('3.22.5')
  })
})
