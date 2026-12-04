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

// Compte créé par l'admin : rôle USER, actif. Mêmes règles que l'inscription publique, sans clé.
export interface NewAccount {
  username: string
  mail: string
  password: string
  // dernier jour payé (AAAA-MM-JJ), null = sans limite
  paidUntil: string | null
}

// POST /users/ : crée un compte sans clé d'inscription (aucune clé consommée), renvoie le compte.
// 409 : nom ou email déjà utilisé ; 400 : validation (`errors` par champ) ou date illisible.
export async function createAccount(account: NewAccount): Promise<AdminUser> {
  const response = await apiClient.post<AdminUser>('/users/', account)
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

// Export des données d'un compte (AccountExportDto). Chaque patient non supprimé du compte a le même
// format que GET /patients/{id} (PatientRecord) : informations personnelles, dernière fiche et
// historique de toutes les fiches. Données de santé en clair.
export interface AccountExport {
  exportedAt: string
  accountId: number
  accountName: string
  accountEmail: string
  patientCount: number
  patients: unknown[]
}

// GET /users/{id}/export : export sur demande écrite du client, quel que soit le statut du compte
// (suspendu, abonnement expiré). Pas de libre-service : réservé à l'ADMIN, même pour son propre compte.
// Compte inconnu → 404.
export async function exportAccountData(userId: number): Promise<AccountExport> {
  const response = await apiClient.get<AccountExport>(`/users/${userId}/export`)
  return response.data
}

// Clé d'inscription (RegistrationKeyDto). Statut calculé par le back : une clé utilisée le reste,
// la révocation prime sur l'expiration. Dates ISO (avec heure) ; null quand elles ne sont pas connues
// (clés antérieures au suivi). usedByName est null si la clé n'est pas utilisée ou si le compte a été
// supprimé depuis.
export type RegistrationKeyStatus = 'AVAILABLE' | 'USED' | 'EXPIRED' | 'REVOKED'

export interface RegistrationKey {
  id: number
  key: string
  status: RegistrationKeyStatus
  createdAt: string | null
  expiresAt: string | null
  usedAt: string | null
  usedByUserId: number | null
  usedByName: string | null
}

// GET /keys : toutes les clés, les plus récentes d'abord
export async function getKeys(): Promise<RegistrationKey[]> {
  const response = await apiClient.get<RegistrationKey[]>('/keys')
  return response.data
}

// POST /keys/generate : crée `count` clés (1 à 50) valables `validityDays` jours (1 à 365),
// renvoie leurs valeurs (XXXX-XXXX-XXXX-XXXX) ; hors limites → 400
export async function generateKeys(count: number, validityDays: number): Promise<string[]> {
  const response = await apiClient.post<string[]>('/keys/generate', null, {
    params: { count, validityDays }
  })
  return response.data
}

// PUT /keys/{id}/revoke : la clé ne permet plus de s'inscrire ; clé déjà utilisée → 400
export async function revokeKey(keyId: number): Promise<RegistrationKey> {
  const response = await apiClient.put<RegistrationKey>(`/keys/${keyId}/revoke`)
  return response.data
}
