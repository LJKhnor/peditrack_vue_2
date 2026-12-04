import { describe, it, expect, beforeEach } from 'vitest'
import { isAdmin, isAuthenticated, routeRedirect } from '../auth.js'

function makeJwt(payload: object): string {
  const encoded = btoa(JSON.stringify(payload))
  return `eyJhbGciOiJIUzI1NiJ9.${encoded}.testsig`
}

describe('isAuthenticated', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns false when no token is stored', () => {
    expect(isAuthenticated()).toBe(false)
  })

  it('returns true for a valid non-expired token', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600
    // Token stored via StorageService is JSON-encoded
    localStorage.setItem('token', JSON.stringify(makeJwt({ exp })))
    expect(isAuthenticated()).toBe(true)
  })

  it('returns false for an expired token', () => {
    const exp = Math.floor(Date.now() / 1000) - 3600
    localStorage.setItem('token', JSON.stringify(makeJwt({ exp })))
    expect(isAuthenticated()).toBe(false)
  })

  it('returns false for a token with no JWT structure (no dots)', () => {
    localStorage.setItem('token', JSON.stringify('not-a-valid-jwt'))
    expect(isAuthenticated()).toBe(false)
  })

  it('returns false for a token with invalid base64 in the payload segment', () => {
    localStorage.setItem('token', JSON.stringify('hdr.!!!bad_base64!!!.sig'))
    expect(isAuthenticated()).toBe(false)
  })

  it('returns false for a token whose payload is valid base64 but not JSON', () => {
    const notJson = btoa('this is not json')
    localStorage.setItem('token', JSON.stringify(`hdr.${notJson}.sig`))
    // JSON.parse of non-JSON throws → catch returns false
    expect(isAuthenticated()).toBe(false)
  })
})

describe('isAdmin', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  const store = (payload: object) => localStorage.setItem('token', JSON.stringify(makeJwt(payload)))
  const inOneHour = () => Math.floor(Date.now() / 1000) + 3600

  it('is true when the token carries the ADMIN role', () => {
    store({ exp: inOneHour(), roles: ['ADMIN'] })
    expect(isAdmin()).toBe(true)
  })

  it('is false for a USER token', () => {
    store({ exp: inOneHour(), roles: ['USER'] })
    expect(isAdmin()).toBe(false)
  })

  it('is false when the token has no roles claim', () => {
    store({ exp: inOneHour() })
    expect(isAdmin()).toBe(false)
  })

  it('is false for an expired ADMIN token', () => {
    store({ exp: Math.floor(Date.now() / 1000) - 3600, roles: ['ADMIN'] })
    expect(isAdmin()).toBe(false)
  })

  it('is false without a token', () => {
    expect(isAdmin()).toBe(false)
  })
})

describe('routeRedirect', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  const store = (roles: string[]) =>
    localStorage.setItem(
      'token',
      JSON.stringify(makeJwt({ exp: Math.floor(Date.now() / 1000) + 3600, roles }))
    )

  it('lets anyone through a public route', () => {
    expect(routeRedirect({})).toBeNull()
  })

  it('sends a visitor to the login page for a protected route', () => {
    expect(routeRedirect({ requiresAuth: true })).toBe('/login')
    expect(routeRedirect({ requiresAuth: true, requiresAdmin: true })).toBe('/login')
  })

  it('lets a USER through a protected route but sends them home from the admin page', () => {
    store(['USER'])
    expect(routeRedirect({ requiresAuth: true })).toBeNull()
    expect(routeRedirect({ requiresAuth: true, requiresAdmin: true })).toBe('/')
  })

  it('lets an ADMIN through the admin page', () => {
    store(['ADMIN'])
    expect(routeRedirect({ requiresAuth: true, requiresAdmin: true })).toBeNull()
  })
})
