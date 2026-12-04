import apiClient from '@/axios'

// État de l'abonnement calculé par le back (SubscriptionPolicy) au jour du cabinet
export type SubscriptionStatus = 'UNLIMITED' | 'ACTIVE' | 'GRACE' | 'EXPIRED'

// Compte d'un praticien tel que le renvoie l'API (UserDto)
export interface Account {
  id: number
  name: string
  email: string
  street: string | null
  postalCode: string | null
  city: string | null
  // false : compte suspendu, la connexion est refusée
  active: boolean
  // autorité brute : 'USER' ou 'ADMIN'
  role: string
  // dernier jour payé (AAAA-MM-JJ), null = sans limite
  paidUntil: string | null
  // dernier jour où la connexion est acceptée (paidUntil + délai de grâce), null = sans limite
  accessEndsOn: string | null
  subscriptionStatus: SubscriptionStatus
}

// GET /users/{id}/info : son propre compte (ou n'importe lequel pour un ADMIN)
export async function getAccount(userId: number): Promise<Account> {
  const response = await apiClient.get<Account>(`/users/${userId}/info`)
  return response.data
}
