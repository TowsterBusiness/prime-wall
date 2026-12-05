import { describe, expect, it } from 'vitest'
import { glossary } from './glossary'

describe('glossary', () => {
  it('lists the two-factor products in order, without those ending in 0', () => {
    const products = glossary(2).map((e) => e.product)
    expect(products).toHaveLength(27)
    expect(products.slice(0, 6)).toEqual([4, 6, 9, 14, 15, 21])
    expect(products.at(-1)).toBe(289)
  })

  it('gives factors that multiply to each product', () => {
    for (const { product, factors } of glossary(4)) {
      expect(factors).toHaveLength(4)
      expect(factors.reduce((a, b) => a * b)).toBe(product)
      expect(product % 10).not.toBe(0)
    }
  })
})
