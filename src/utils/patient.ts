import type { Health, Patient } from '@/services/PatientService'

type DateValue = string | number | Date | null | undefined

function toDate(value: DateValue): Date | null {
  if (value === null || value === undefined || value === '') return null
  const date = new Date(value)
  return isNaN(date.getTime()) ? null : date
}

// Format AAAA-MM-JJ attendu par <input type="date">, en heure locale.
// Une valeur absente ou invalide donne null (et non le 01/01/1970 de new Date(null)).
export function toInputDate(value: DateValue): string | null {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = toDate(value)
  if (!date) return null
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDate(value: DateValue, fallback = '—'): string {
  const date = toDate(value)
  if (!date) return fallback
  return date.toLocaleDateString('fr-BE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function computeAge(birthdate: DateValue, today = new Date()): number | null {
  const date = toDate(birthdate)
  if (!date) return null
  let age = today.getFullYear() - date.getFullYear()
  const birthdayPassed =
    today.getMonth() > date.getMonth() ||
    (today.getMonth() === date.getMonth() && today.getDate() >= date.getDate())
  if (!birthdayPassed) age--
  return age >= 0 ? age : null
}

export function initials(patient: Pick<Patient, 'name' | 'firstname'>): string {
  const first = patient.firstname?.trim().charAt(0) ?? ''
  const last = patient.name?.trim().charAt(0) ?? ''
  return (first + last).toUpperCase() || '?'
}

export function fullName(patient: Pick<Patient, 'name' | 'firstname'>): string {
  return [patient.firstname, patient.name].filter(Boolean).join(' ')
}

export type AlertKey = 'diabetes' | 'bleeding' | 'heart' | 'allergies'

export interface PatientAlert {
  key: AlertKey
  label: string
}

// Fiche santé complète (fiche patient) ou résumé de la liste (`hasAllergies` au lieu du texte)
type AlertSource = Pick<
  Health,
  'diabeteType' | 'withBleedingDisorder' | 'withHeartDisorder' | 'allergies'
> & { hasAllergies?: boolean }

// Alertes médicales mises en avant dans la liste et la fiche patient
export function patientAlerts(health: AlertSource | null | undefined): PatientAlert[] {
  if (!health) return []
  const alerts: PatientAlert[] = []
  if (health.diabeteType) {
    alerts.push({ key: 'diabetes', label: `Diabète type ${health.diabeteType}` })
  }
  if (health.withBleedingDisorder) alerts.push({ key: 'bleeding', label: 'Coagulation' })
  if (health.withHeartDisorder) alerts.push({ key: 'heart', label: 'Cardiaque' })
  if (health.hasAllergies ?? !!health.allergies?.trim()) {
    alerts.push({ key: 'allergies', label: 'Allergies' })
  }
  return alerts
}

export type FootSide = 'left' | 'right'
export const TOES = [1, 2, 3, 4, 5] as const
export type Toe = (typeof TOES)[number]

// Nom affiché de chaque orteil : le gros orteil (R1) et le petit orteil (R5) par leur nom, les
// autres par leur numéro. Les champs de l'API gardent R1…R5 (`leftToeR1`…).
export const TOE_LABELS: Record<Toe, string> = {
  1: 'Hallux',
  2: 'R2',
  3: 'R3',
  4: 'R4',
  5: 'Quintus'
}

// Intitulé pour le lecteur d'écran : « Hallux », mais « Orteil R2 » (« R2 » seul ne dit rien)
export function toeAccessibleLabel(toe: Toe): string {
  return toe === 1 || toe === 5 ? TOE_LABELS[toe] : `Orteil ${TOE_LABELS[toe]}`
}

// Notes des orteils renseignés d'un pied puis son commentaire, ex. « Hallux : incarné · R3 : mycose »
export function toesSummary(health: Partial<Health>, side: FootSide): string | null {
  const parts: string[] = TOES.flatMap((toe) => {
    const note = health[`${side}ToeR${toe}`]?.trim()
    return note ? [`${TOE_LABELS[toe]} : ${note}`] : []
  })
  const comment = health[`${side}ToesComment`]?.trim()
  if (comment) parts.push(comment)
  return parts.length ? parts.join(' · ') : null
}

// Champs « Soins prodigués » : propres à chaque séance, ils ne sont pas repris du soin précédent
const CARE_FIELDS = [
  'care',
  'usedProducts',
  'usedTools',
  'possibleWounds',
  'advice',
  'careRemark'
] as const

// Formulaire « Encoder le soin » : informations personnelles et médicales reprises de la dernière
// fiche (sans son id : c'est un nouveau soin), soins prodigués vides et soin daté du jour
export function toNewCareForm(
  patient: Patient,
  lastHealth: Health | null | undefined,
  today = new Date()
): Record<string, unknown> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _healthId, updatedAt: _updatedAt, ...medical } = lastHealth ?? {}
  return {
    ...patient,
    ...medical,
    ...Object.fromEntries(CARE_FIELDS.map((key) => [key, ''])),
    birthdate: toInputDate(patient.birthdate),
    date: toInputDate(today)
  }
}

// Formulaire « Modifier le soin » : ce soin tel qu'il a été enregistré (informations médicales,
// examen des pieds, soins prodigués), avec sa date ; sans les informations personnelles, qui ont
// leur propre « Modifier », ni l'id et les dates gérées par l'API
export function toEditCareForm(health: Health): Record<string, unknown> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, updatedAt: _updatedAt, careDate, ...fields } = health
  return { ...fields, date: toInputDate(careDate) }
}

// Champs date de la fiche : seuls ceux-ci sont convertis en Date avant l'envoi. Un champ texte
// qui ressemble à une date (une note d'orteil « 3 », « 1/2 »…) doit rester une chaîne.
const DATE_KEYS = ['birthdate', 'date']

// Corps envoyé par « Encoder le soin » : sans les valeurs null (ignorées par l'API), dates en Date
export function toCarePayload(formData: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(formData)
      .filter(([, value]) => value !== null)
      .map(([key, value]) => {
        if (DATE_KEYS.includes(key) && typeof value === 'string' && toDate(value)) {
          return [key, new Date(value)]
        }
        return [key, value]
      })
  )
}

function normalize(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

// Patient existant avec les mêmes nom, prénom et date de naissance
export function findDuplicate(
  candidate: Pick<Patient, 'name' | 'firstname' | 'birthdate'>,
  patients: Patient[],
  excludeId?: number | null
): Patient | undefined {
  const birthdate = toInputDate(candidate.birthdate)
  if (!birthdate) return undefined
  return patients.find(
    (patient) =>
      patient.id !== excludeId &&
      normalize(patient.name) === normalize(candidate.name) &&
      normalize(patient.firstname) === normalize(candidate.firstname) &&
      toInputDate(patient.birthdate) === birthdate
  )
}

export function matchesSearch(patient: Patient, query: string): boolean {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return true
  const phone = (patient.phoneNum ?? '').replace(/\D/g, '')
  const haystack = normalize(
    [patient.name, patient.firstname, patient.email, patient.phoneNum].join(' ')
  )
  return terms.every((term) => {
    const digits = term.replace(/\D/g, '')
    return haystack.includes(term) || (digits.length > 0 && phone.includes(digits))
  })
}
