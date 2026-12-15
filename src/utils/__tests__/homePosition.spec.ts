import { describe, it, expect } from 'vitest'
import { addressKey, homePosition } from '../homePosition'

describe('homePosition', () => {
  it('returns the position of the account', () => {
    expect(homePosition({ pointX: 50.46, pointY: 4.86 })).toEqual([50.46, 4.86])
  })

  it('returns null without a full position or without account', () => {
    expect(homePosition({ pointX: null, pointY: null })).toBeNull()
    expect(homePosition({ pointX: 50.46, pointY: null })).toBeNull()
    expect(homePosition(null)).toBeNull()
  })
})

describe('addressKey', () => {
  it('joins the filled parts like the API', () => {
    expect(addressKey({ street: 'Rue de Fer 25', postalCode: '5000', city: 'Namur' })).toBe(
      'Rue de Fer 25, 5000 Namur'
    )
    expect(addressKey({ street: ' ', postalCode: '5000', city: 'Namur ' })).toBe('5000 Namur')
    expect(addressKey({ street: null, postalCode: '', city: null })).toBe('')
  })

  it('ignores the spaces around each part', () => {
    expect(addressKey({ street: ' Rue de Fer 25', postalCode: '5000', city: 'Namur' })).toBe(
      addressKey({ street: 'Rue de Fer 25 ', postalCode: '5000 ', city: 'Namur' })
    )
  })
})
