import { describe, it, expect } from 'vitest'
import {
  addOneMonth,
  daysBetween,
  formatDay,
  isoDay,
  nextPaidUntil,
  renewalNotice
} from '../subscription'

describe('subscription', () => {
  it('formats API days without time zone shift', () => {
    expect(formatDay('2026-12-04')).toBe('04/12/2026')
    expect(isoDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })

  it('counts the days between two API days', () => {
    expect(daysBetween('2026-12-04', '2026-12-11')).toBe(7)
    expect(daysBetween('2026-12-04', '2026-12-01')).toBe(-3)
    // passage à l'heure d'été (29/03/2026) sans erreur d'arrondi
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
  })

  it('adds one month, clamped to the end of the month', () => {
    expect(addOneMonth('2026-12-04')).toBe('2027-01-04')
    expect(addOneMonth('2026-12-31')).toBe('2027-01-31')
    expect(addOneMonth('2027-01-31')).toBe('2027-02-28')
    expect(addOneMonth('2028-01-31')).toBe('2028-02-29')
    expect(addOneMonth('2026-03-31')).toBe('2026-04-30')
  })

  it('extends from the paid date when it is still ahead, from today otherwise', () => {
    const today = '2026-12-04'
    expect(nextPaidUntil('2027-01-15', today)).toBe('2027-02-15')
    expect(nextPaidUntil('2026-11-20', today)).toBe('2027-01-04')
    expect(nextPaidUntil(today, today)).toBe('2027-01-04')
    expect(nextPaidUntil(null, today)).toBe('2027-01-04')
  })

  describe('renewalNotice', () => {
    const today = '2026-12-04'
    const account = (
      paidUntil: string | null,
      subscriptionStatus: 'UNLIMITED' | 'ACTIVE' | 'GRACE' | 'EXPIRED',
      accessEndsOn: string | null = null
    ) => ({ paidUntil, subscriptionStatus, accessEndsOn })

    it('warns from 7 days before the paid date', () => {
      expect(renewalNotice(account('2026-12-09', 'ACTIVE'), today)).toEqual({
        kind: 'soon',
        paidUntil: '2026-12-09',
        days: 5
      })
      expect(renewalNotice(account('2026-12-11', 'ACTIVE'), today)).toMatchObject({ days: 7 })
      expect(renewalNotice(account('2026-12-04', 'ACTIVE'), today)).toMatchObject({ days: 0 })
    })

    it('says nothing when the paid date is far or there is no limit', () => {
      expect(renewalNotice(account('2026-12-12', 'ACTIVE'), today)).toBeNull()
      expect(renewalNotice(account('2026-12-14', 'ACTIVE'), today)).toBeNull()
      expect(renewalNotice(account(null, 'UNLIMITED'), today)).toBeNull()
    })

    it('announces the end of access during the grace period', () => {
      expect(renewalNotice(account('2026-12-01', 'GRACE', '2026-12-08'), today)).toEqual({
        kind: 'grace',
        paidUntil: '2026-12-01',
        accessEndsOn: '2026-12-08'
      })
    })
  })
})
