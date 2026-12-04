import apiClient from '@/axios'
import type { Account } from '@/services/AccountService'

// Compte d'un praticien (UserDto, voir AccountService). Endpoints réservés à l'ADMIN :
// le back répond 403 à un autre compte.
export type AdminUser = Account

// GET /users/all : tous les comptes
export async function getUsers(): Promise<AdminUser[]> {
  const response = await apiClient.get<AdminUser[]>('/users/all')
  return response.data
}

// PUT /users/{id}/active : suspend (false) ou réactive (true) un compte, renvoie le compte à jour.
// Un compte suspendu ne peut plus se connecter (403 ACCOUNT_DISABLED) ; une session déjà ouverte
// reste valable jusqu'à l'expiration de son token (1 h). Le back refuse (400) de se suspendre soi-même.
export async function setUserActive(userId: number, active: boolean): Promise<AdminUser> {
  const response = await apiClient.put<AdminUser>(`/users/${userId}/active`, null, {
    params: { active }
  })
  return response.data
}

// PUT /users/{id}/subscription : fixe le dernier jour payé (AAAA-MM-JJ), null = sans limite.
// Le back refuse (400) de modifier son propre abonnement.
export async function setSubscription(
  userId: number,
  paidUntil: string | null
): Promise<AdminUser> {
  const response = await apiClient.put<AdminUser>(`/users/${userId}/subscription`, { paidUntil })
  return response.data
}
