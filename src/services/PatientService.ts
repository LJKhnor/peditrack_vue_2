import apiClient from '@/axios'

// Données personnelles renvoyées par GET /patients et GET /patients/{id} (PatientDto)
export interface Patient {
  id: number
  name: string
  firstname: string
  phoneNum?: string | null
  birthdate?: string | null
  address?: string | null
  email?: string | null
  personOfContact?: string | null
  personOfContactPhoneNumber?: string | null
  referenceBy?: string | null
  // Provenance, un libellé de REFERRAL_SOURCES ; null = non renseignée. Sur PUT : absente = inchangée,
  // '' = effacée
  referralSource?: string | null
  doctor?: string | null
  mutual?: string | null
  comments?: string | null
  point?: { x: number; y: number } | null
}

export type PatientFields = Omit<Patient, 'id' | 'point'>

// Informations médicales d'une fiche de santé (HealthDto, hors soins prodigués)
export interface MedicalFields {
  groupType: number
  diabeteType: number
  withHeartDisorder: boolean
  withBleedingDisorder: boolean
  withThyroideDisorder: boolean
  // Prothèse dont le côté n'est pas précisé (fiche antérieure à la distinction gauche / droite)
  hasHipProsthesis: boolean
  hasKneeProsthesis: boolean
  hasLeftHipProsthesis: boolean
  hasRightHipProsthesis: boolean
  hasLeftKneeProsthesis: boolean
  hasRightKneeProsthesis: boolean
  // Maladies et opérations (B-015), texte libre ; null pour un soin antérieur
  recentDiseases: string | null
  recentOperations: string | null
  // Calculés par l'API, non lus à l'envoi : vrais quand le texte est rempli. Vrai sans texte = ancien
  // « Oui » (soin antérieur à B-015), gardé quand on modifie ce soin, pas repris par un nouveau soin
  hasRecentDiseases: boolean
  hasRecentOperations: boolean
  allergies: string | null
  drugs: string | null
  // Choix multiples (labels de SKIN_TYPES, FOOT_TYPES, SWEAT_TYPES, REMARK_TYPES, CIRCULATION_TYPES,
  // DERMATOSIS_TYPES, FOOT_DEFORMITY_TYPES, NAIL_CONDITION_TYPES), dans l'ordre des options, liste vide
  // si aucun
  skinTypes: string[]
  footTypes: string[]
  sweatTypes: string[]
  remarkTypes: string[]
  // Emplacement des remarques, texte libre (ignoré par l'API sans remarque cochée)
  remarkLocation: string | null
  circulationTypes: string[]
  dermatosisTypes: string[]
  // Côté non précisé (fiches antérieures à la distinction gauche / droite) : une valeur aussi cochée
  // pour un pied y est retirée par l'API
  footDeformityTypes: string[]
  nailConditionTypes: string[]
  leftFootDeformityTypes: string[]
  rightFootDeformityTypes: string[]
  leftNailConditionTypes: string[]
  rightNailConditionTypes: string[]
  // Précision quand une liste de déformations / d'affections (quel que soit le côté) contient « Autres »
  // (ignorée sinon par l'API)
  footDeformityComment: string | null
  nailConditionComment: string | null
  // Observations par orteil (R1 = hallux … R5 = quintus, voir TOE_LABELS) et commentaire par pied
  leftToeR1: string | null
  leftToeR2: string | null
  leftToeR3: string | null
  leftToeR4: string | null
  leftToeR5: string | null
  leftToesComment: string | null
  rightToeR1: string | null
  rightToeR2: string | null
  rightToeR3: string | null
  rightToeR4: string | null
  rightToeR5: string | null
  rightToesComment: string | null
}

export interface Health extends Partial<MedicalFields> {
  // id de la fiche (soin) ; null pour la fiche vide d'un patient sans fiche
  id?: number | null
  // dernière modification du soin, null s'il n'a jamais été modifié
  updatedAt?: string | null
  careDate?: string | null
  care?: string | null
  usedProducts?: string | null
  usedTools?: string | null
  possibleWounds?: string | null
  advice?: string | null
  // remarque sur le soin du jour (B-003), vide à chaque nouveau soin
  careRemark?: string | null
}

// Ligne de la liste des patients (GET /patients/summary) : informations personnelles, date du
// dernier soin et alertes de la dernière fiche santé, calculées par le backend
export interface PatientSummary extends Patient {
  lastVisit: string | null
  diabeteType: number
  withBleedingDisorder: boolean
  withHeartDisorder: boolean
  hasAllergies: boolean
  // Rythme habituel des soins en jours (médiane des 5 derniers intervalles entre deux jours de soin),
  // null avec moins de deux jours de soin
  careInterval: number | null
}

export interface PatientRecord {
  patientDto: Patient
  healthDto: Health | null
  healthHistory?: Health[]
}

const PATIENT_KEYS: (keyof PatientFields)[] = [
  'name',
  'firstname',
  'phoneNum',
  'birthdate',
  'address',
  'email',
  'personOfContact',
  'personOfContactPhoneNumber',
  'referenceBy',
  'referralSource',
  'doctor',
  'mutual',
  'comments'
]

export function pickPatientFields(patient: Partial<Patient>): PatientFields {
  const fields = {} as Record<string, unknown>
  for (const key of PATIENT_KEYS) fields[key] = patient[key] ?? null
  return fields as unknown as PatientFields
}

// L'API attend des dates ISO complètes (OffsetDateTime) ; une date vide est omise.
export function toApiDate(value: string | null | undefined): string | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return isNaN(date.getTime()) ? undefined : date.toISOString()
}

// PUT /patients/{id} ne met à jour que les informations personnelles du patient
export function buildPatientPayload(patient: PatientFields) {
  return { ...patient, birthdate: toApiDate(patient.birthdate) }
}

export async function getPatients(): Promise<Patient[]> {
  const response = await apiClient.get<Patient[]>('/patients')
  return response.data
}

export async function getPatientSummaries(): Promise<PatientSummary[]> {
  const response = await apiClient.get<PatientSummary[]>('/patients/summary')
  return response.data
}

export async function getPatientRecord(id: number): Promise<PatientRecord> {
  const response = await apiClient.get<PatientRecord>(`/patients/${id}`)
  return response.data
}

export async function deletePatient(id: number) {
  await apiClient.delete(`/patients/${id}`)
}

// Suppression logique d'un soin : il disparaît du dossier, de la liste et des statistiques, mais
// reste en base. 404 si le soin n'est pas (ou plus) une fiche de ce patient
export async function deleteCare(patientId: number, healthId: number) {
  await apiClient.delete(`/patients/${patientId}/health/${healthId}`)
}

// Modification de tout un soin (informations médicales, examen des pieds, soins prodigués), sans
// en créer un nouveau. Corps : toCarePayload(toEditCareForm(…)). 404 si le soin n'est pas (ou
// plus) une fiche de ce patient, 400 si une valeur est refusée
export async function updateCare(
  patientId: number,
  healthId: number,
  payload: Record<string, unknown>
): Promise<Health> {
  const response = await apiClient.put<Health>(`/patients/${patientId}/health/${healthId}`, payload)
  return response.data
}

export async function updatePatient(id: number, patient: PatientFields) {
  const response = await apiClient.put<Patient>(`/patients/${id}`, buildPatientPayload(patient))
  return response.data
}
