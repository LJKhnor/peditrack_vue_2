import { describe, it, expect } from 'vitest'
import type { RegistrationKey } from '@/services/AdminService'
import { formatDateTime, keyDetail, keysValidUntil } from '../registrationKeys'

// instants construits en heure locale : les tests ne dépendent pas du fuseau de la machine
const at = (...parts: [number, number, number, number?, number?]) =>
  new Date(parts[0], parts[1], parts[2], parts[3] ?? 0, parts[4] ?? 0).toISOString()

const key = (overrides: Partial<RegistrationKey>): RegistrationKey => ({
  id: 1,
  key: 'AB12-CD34-EF56-GH78',
  status: 'AVAILABLE',
  createdAt: null,
  expiresAt: null,
  usedAt: null,
  usedByUserId: null,
  usedByName: null,
  ...overrides
})

describe('registrationKeys', () => {
  it('formats an instant with its local time', () => {
    expect(formatDateTime(at(2026, 11, 4, 9, 5))).toBe('04/12/2026 à 09:05')
  })

  it('computes the end of validity of keys generated now', () => {
    const now = new Date(2026, 11, 4, 16, 30)
    expect(keysValidUntil(30, now)).toEqual(new Date(2027, 0, 3, 16, 30))
    expect(keysValidUntil(1, now)).toEqual(new Date(2026, 11, 5, 16, 30))
  })

  it('describes an available key by its end of validity', () => {
    expect(keyDetail(key({ expiresAt: at(2027, 0, 3, 16, 30) }))).toBe(
      "Valable jusqu'au 03/01/2027"
    )
    expect(keyDetail(key({ expiresAt: null }))).toBe('Sans expiration')
  })

  it('describes a used key by its account and date, when known', () => {
    const used = key({ status: 'USED', usedByUserId: 4, usedByName: 'demo3' })
    expect(keyDetail({ ...used, usedAt: at(2026, 11, 4, 14, 32) })).toBe(
      'Par demo3 le 04/12/2026 à 14:32'
    )
    // clé utilisée avant le suivi : pas de date
    expect(keyDetail(used)).toBe('Par demo3')
    // compte supprimé, ou clé sans compte retrouvé
    expect(keyDetail(key({ status: 'USED' }))).toBe('Par un compte inconnu')
  })

  it('describes expired and revoked keys', () => {
    expect(keyDetail(key({ status: 'EXPIRED', expiresAt: at(2026, 10, 30, 8) }))).toBe(
      'Expirée le 30/11/2026'
    )
    expect(keyDetail(key({ status: 'REVOKED' }))).toBe('Ne permet plus de créer un compte')
  })
})
