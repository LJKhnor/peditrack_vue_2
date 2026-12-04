import type { RegistrationKey, RegistrationKeyStatus } from '@/services/AdminService'
import { formatDate } from '@/utils/patient'

// Limites du back (POST /keys/generate)
export const MAX_KEY_COUNT = 50
export const MAX_KEY_VALIDITY_DAYS = 365

export const KEY_STATUS_LABELS: Record<RegistrationKeyStatus, string> = {
  AVAILABLE: 'Disponible',
  USED: 'Utilisée',
  EXPIRED: 'Expirée',
  REVOKED: 'Révoquée'
}

const pad = (value: number) => String(value).padStart(2, '0')

// JJ/MM/AAAA à HH:MM, en heure locale (les dates des clés sont des instants, avec fuseau)
export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return `${formatDate(date)} à ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// Date de fin de validité de clés générées maintenant (même calcul que le back : maintenant + n jours)
export function keysValidUntil(validityDays: number, now = new Date()): Date {
  const date = new Date(now)
  date.setDate(date.getDate() + validityDays)
  return date
}

// Ligne de détail sous le statut d'une clé
export function keyDetail(key: RegistrationKey): string {
  switch (key.status) {
    case 'AVAILABLE':
      return key.expiresAt ? `Valable jusqu'au ${formatDate(key.expiresAt)}` : 'Sans expiration'
    case 'USED': {
      // compte supprimé depuis, ou clé utilisée avant le suivi sans compte retrouvé
      const by = key.usedByName ? `Par ${key.usedByName}` : 'Par un compte inconnu'
      return key.usedAt ? `${by} le ${formatDateTime(key.usedAt)}` : by
    }
    case 'EXPIRED':
      return key.expiresAt ? `Expirée le ${formatDate(key.expiresAt)}` : ''
    case 'REVOKED':
      return 'Ne permet plus de créer un compte'
  }
}
