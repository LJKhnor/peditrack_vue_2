import type { Account } from '@/services/AccountService'

// Centre de la carte et des zones de chalandise quand le domicile du praticien n'est pas localisé
// (pas d'adresse, adresse introuvable ou pas encore géocodée) : centre de Namur
export const NAMUR_CENTRE: [number, number] = [50.4669, 4.8675]

// Position du domicile renvoyée par l'API (pointX = latitude, pointY = longitude), null si absente
export function homePosition(
  account: Pick<Account, 'pointX' | 'pointY'> | null | undefined
): [number, number] | null {
  if (account?.pointX == null || account?.pointY == null) return null
  return [account.pointX, account.pointY]
}

export interface PostalAddress {
  street?: string | null
  postalCode?: string | null
  city?: string | null
}

// Adresse telle que le back la compare et la géocode (UserGeocodingService.addressOf) :
// « rue, code postal localité », parties vides omises
export function addressKey(address: PostalAddress): string {
  const join = (separator: string, ...parts: (string | null | undefined)[]) =>
    parts
      .map((part) => part?.trim() ?? '')
      .filter(Boolean)
      .join(separator)
  return join(', ', address.street, join(' ', address.postalCode, address.city))
}
