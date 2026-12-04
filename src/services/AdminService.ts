import apiClient from '@/axios'

// Compte d'un praticien tel que le renvoie l'API (UserDto). Endpoints réservés à l'ADMIN :
// le back répond 403 à un autre compte.
export interface AdminUser {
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
}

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
