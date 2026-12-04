import type { Account } from '@/services/AccountService'

// Le bandeau d'échéance de l'accueil apparaît ce nombre de jours avant la date « payé jusqu'au »
export const RENEWAL_NOTICE_DAYS = 7

const pad = (value: number) => String(value).padStart(2, '0')

// Jour local au format AAAA-MM-JJ (celui de l'API)
export function isoDay(date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function parts(iso: string): [number, number, number] {
  const [year, month, day] = iso.split('-').map(Number)
  return [year, month, day]
}

// JJ/MM/AAAA, sans passer par new Date (qui lirait la date en UTC)
export function formatDay(iso: string): string {
  const [year, month, day] = parts(iso)
  return `${pad(day)}/${pad(month)}/${year}`
}

// Nombre de jours de `from` à `to` (négatif si `to` est passé)
export function daysBetween(from: string, to: string): number {
  const [y1, m1, d1] = parts(from)
  const [y2, m2, d2] = parts(to)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000)
}

// Même jour le mois suivant, ramené au dernier jour du mois s'il n'existe pas (31/01 → 28/02)
export function addOneMonth(iso: string): string {
  const [year, month, day] = parts(iso)
  const nextYear = month === 12 ? year + 1 : year
  const nextMonth = month === 12 ? 1 : month + 1
  const lastDay = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate()
  return `${nextYear}-${pad(nextMonth)}-${pad(Math.min(day, lastDay))}`
}

// « +1 mois » : à partir de la date payée si elle n'est pas dépassée, sinon d'aujourd'hui
// (un compte expiré repart du jour du paiement, pas de l'ancienne échéance)
export function nextPaidUntil(paidUntil: string | null, today: string): string {
  return addOneMonth(paidUntil !== null && paidUntil > today ? paidUntil : today)
}

export type RenewalNotice =
  | { kind: 'soon'; paidUntil: string; days: number }
  | { kind: 'grace'; paidUntil: string; accessEndsOn: string }

// Bandeau de l'accueil : échéance dans RENEWAL_NOTICE_DAYS jours au plus, ou délai de grâce en cours
export function renewalNotice(
  account: Pick<Account, 'paidUntil' | 'accessEndsOn' | 'subscriptionStatus'>,
  today: string
): RenewalNotice | null {
  const { paidUntil, accessEndsOn, subscriptionStatus } = account
  if (paidUntil === null) return null
  if (subscriptionStatus === 'GRACE' && accessEndsOn !== null)
    return { kind: 'grace', paidUntil, accessEndsOn }
  if (subscriptionStatus !== 'ACTIVE') return null
  const days = daysBetween(today, paidUntil)
  return days <= RENEWAL_NOTICE_DAYS ? { kind: 'soon', paidUntil, days: Math.max(days, 0) } : null
}
