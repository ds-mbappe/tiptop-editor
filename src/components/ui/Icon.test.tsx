import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import Icon from './Icon'
import { toIconFileName } from './iconFileName'

afterEach(cleanup)

describe('Icon', () => {
  it("finds lucide's file name of any icon, digits included", () => {
    expect(toIconFileName('Heading1')).toBe('heading-1')
    expect(toIconFileName('Grid2x2Plus')).toBe('grid-2x2-plus')
    // lucide lists this one under its current name and an older alias; either loads the same icon.
    expect(toIconFileName('ArrowUp01')).toMatch(/^arrow-up-0-?1$/)
    expect(toIconFileName('NotAnIcon')).toBeUndefined()
  })

  it('draws a built-in icon at once and loads any other lucide icon on demand', async () => {
    const { container } = render(<><Icon name='Bold' /><Icon name='Megaphone' /></>)
    expect(container.querySelectorAll('svg')).toHaveLength(1)
    await waitFor(() => expect(container.querySelectorAll('svg')).toHaveLength(2))
  })
})
