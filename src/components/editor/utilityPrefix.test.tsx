import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import TiptopEditor from './TiptopEditor'

afterEach(cleanup)

// Bare utilities that also exist in the host app's Tailwind: the editor must never use them unprefixed.
const BARE_UTILITIES = ['flex', 'hidden', 'block', 'grid', 'relative', 'w-full', 'h-full', 'items-center', 'justify-center', 'overflow-visible', 'text-muted']

const renderedClasses = () => {
  const classes = new Set<string>()
  document.body.querySelectorAll('[class]').forEach((element) => element.classList.forEach((name) => classes.add(name)))
  return classes
}

describe('editor utility classes', () => {
  it('uses tt: prefixed utilities so they never override the app ones', async () => {
    render(<TiptopEditor editorOptions={{ content: '<p>Hello</p>', immediatelyRender: true }} />)
    await waitFor(() => expect(document.querySelector('.ProseMirror')).toBeTruthy())

    const classes = renderedClasses()

    expect(classes).toContain('tt:w-full')
    expect(classes).toContain('tt:flex')
    expect(BARE_UTILITIES.filter((name) => classes.has(name))).toEqual([])
    // Variant utilities (hover:, md:, data-[…]:) carry the prefix first too
    expect([...classes].filter((name) => name.includes(':') && !name.startsWith('tt:'))).toEqual([])
  })
})
