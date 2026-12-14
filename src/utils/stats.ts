import type { PatientSummary } from '@/services/PatientService'
import { computeAge } from '@/utils/patient'
import type { DailyCount, FootConditionCount, LabelCount } from '@/services/StatsService'

// Une colonne de graphique : valeur de la période et, en option, valeur de comparaison
export interface Column {
  key: string
  label: string
  // Libellé complet, pour l'infobulle et le tableau (« novembre 2026 », « semaine du 2 nov. 2026 »)
  title: string
  value: number
  previous?: number
}

const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre'
]
const SHORT_MONTHS = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.'
]
export const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

// « 2026-11-03 » en date locale (new Date('2026-11-03') serait minuit UTC, la veille selon le fuseau)
export function parseDay(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const pad = (value: number) => String(value).padStart(2, '0')

export const monthKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`

export const dayKey = (date: Date) => `${monthKey(date)}-${pad(date.getDate())}`

export const monthName = (date: Date) => `${MONTHS[date.getMonth()]} ${date.getFullYear()}`

// Lundi de la semaine d'une date
export function weekStart(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

function sumBy(counts: DailyCount[], key: (date: Date) => string): Map<string, number> {
  const sums = new Map<string, number>()
  for (const { date, count } of counts) {
    const bucket = key(parseDay(date))
    sums.set(bucket, (sums.get(bucket) ?? 0) + count)
  }
  return sums
}

// Les `months` derniers mois, mois en cours compris, avec le même mois de l'année précédente
export function monthlyColumns(counts: DailyCount[], today: Date, months = 12): Column[] {
  const sums = sumBy(counts, monthKey)
  return Array.from({ length: months }, (_, index) => {
    const month = new Date(today.getFullYear(), today.getMonth() - (months - 1 - index), 1)
    const lastYear = new Date(month.getFullYear() - 1, month.getMonth(), 1)
    return {
      key: monthKey(month),
      label: SHORT_MONTHS[month.getMonth()],
      title: monthName(month),
      value: sums.get(monthKey(month)) ?? 0,
      previous: sums.get(monthKey(lastYear)) ?? 0
    }
  })
}

// Les `weeks` dernières semaines (du lundi au dimanche), semaine en cours comprise
export function weeklyColumns(counts: DailyCount[], today: Date, weeks = 12): Column[] {
  const sums = sumBy(counts, (date) => dayKey(weekStart(date)))
  const current = weekStart(today)
  return Array.from({ length: weeks }, (_, index) => {
    const start = new Date(current)
    start.setDate(start.getDate() - 7 * (weeks - 1 - index))
    const label = `${start.getDate()} ${SHORT_MONTHS[start.getMonth()]}`
    return {
      key: dayKey(start),
      label,
      title: `Semaine du ${label} ${start.getFullYear()}`,
      value: sums.get(dayKey(start)) ?? 0
    }
  })
}

// Répartition par jour de la semaine sur les 12 derniers mois (mois en cours compris)
export function weekdayColumns(counts: DailyCount[], today: Date): Column[] {
  const from = new Date(today.getFullYear(), today.getMonth() - 11, 1)
  const sums = new Array(7).fill(0)
  for (const { date, count } of counts) {
    const day = parseDay(date)
    if (day >= from && day <= today) sums[(day.getDay() + 6) % 7] += count
  }
  return WEEKDAYS.map((name, index) => ({
    key: String(index),
    label: name.slice(0, 3) + '.',
    title: name,
    value: sums[index]
  }))
}

export interface ActivitySummary {
  thisMonth: number
  lastMonth: number
  sameMonthLastYear: number
  // Depuis le 1er janvier, et sur la même période l'an dernier (jusqu'au même jour)
  yearToDate: number
  lastYearToDate: number
}

export function activitySummary(counts: DailyCount[], today: Date): ActivitySummary {
  const month = monthKey(today)
  const lastMonth = monthKey(new Date(today.getFullYear(), today.getMonth() - 1, 1))
  const sameMonthLastYear = monthKey(new Date(today.getFullYear() - 1, today.getMonth(), 1))
  const todayKey = dayKey(today)
  const lastYearToday = `${today.getFullYear() - 1}${todayKey.slice(4)}`
  const summary = {
    thisMonth: 0,
    lastMonth: 0,
    sameMonthLastYear: 0,
    yearToDate: 0,
    lastYearToDate: 0
  }

  for (const { date, count } of counts) {
    const key = date.slice(0, 7)
    if (key === month) summary.thisMonth += count
    else if (key === lastMonth) summary.lastMonth += count
    if (key === sameMonthLastYear) summary.sameMonthLastYear += count
    if (date.slice(0, 4) === todayKey.slice(0, 4) && date <= todayKey) summary.yearToDate += count
    if (date.slice(0, 4) === lastYearToday.slice(0, 4) && date <= lastYearToday) {
      summary.lastYearToDate += count
    }
  }
  return summary
}

// Un patient est en retard quand son dernier soin date de plus de LATE_FACTOR fois son rythme habituel
export const LATE_FACTOR = 1.5

export interface LatePatient {
  patient: PatientSummary
  lastCare: Date
  // Rythme habituel (careInterval), en jours
  interval: number
  // Jours écoulés depuis la date attendue du soin suivant (dernier soin + rythme habituel)
  overdueDays: number
  atRisk: boolean
}

const DAY = 86_400_000
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

// Nombre de jours entre deux dates (arrondi : un changement d'heure ne décale pas d'un jour)
export const daysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY)

// Patient à risque : mêmes alertes que la liste « Données », sauf les allergies
export const isAtRisk = (
  patient: Pick<PatientSummary, 'diabeteType' | 'withBleedingDisorder' | 'withHeartDisorder'>
) => Boolean(patient.diabeteType) || patient.withBleedingDisorder || patient.withHeartDisorder

// Patients en retard sur leur rythme habituel, les plus récemment en retard en premier
export function latePatients(
  patients: PatientSummary[],
  today: Date,
  factor = LATE_FACTOR
): LatePatient[] {
  return patients
    .flatMap((patient) => {
      if (!patient.careInterval || !patient.lastVisit) return []
      const lastCare = new Date(patient.lastVisit)
      if (isNaN(lastCare.getTime())) return []
      const elapsed = daysBetween(lastCare, today)
      if (elapsed <= factor * patient.careInterval) return []
      return [
        {
          patient,
          lastCare,
          interval: patient.careInterval,
          overdueDays: elapsed - patient.careInterval,
          atRisk: isAtRisk(patient)
        }
      ]
    })
    .sort((a, b) => a.overdueDays - b.overdueDays)
}

// Patients soignés une seule fois : rythme inconnu, ils ne peuvent pas être en retard
export const unknownRhythmCount = (patients: PatientSummary[]) =>
  patients.filter((patient) => patient.lastVisit && !patient.careInterval).length

// Durée lisible : jours sous 2 semaines, semaines sous 2 mois, puis mois
export function formatDuration(days: number): string {
  if (days < 14) return `${days} jour${days > 1 ? 's' : ''}`
  if (days < 60) return `${Math.round(days / 7)} sem.`
  const months = Math.round(days / 30.4)
  if (months < 24) return `${months} mois`
  return `${Math.floor(months / 12)} ans`
}

export function formatRhythm(days: number): string {
  if (days < 14) return days > 1 ? `tous les ${days} jours` : 'tous les jours'
  if (days < 60) return `toutes les ${Math.round(days / 7)} sem.`
  return `tous les ${Math.round(days / 30.4)} mois`
}

// Lien d'appel : chiffres et « + » seulement
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

export const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

// Une ligne d'un classement (mutualités, médecins) : nombre de patients par valeur
export interface RankedItem {
  key: string
  label: string
  value: number
  // Précision affichée sous le libellé (BarList)
  detail?: string
}

export interface Ranking {
  // Du plus fréquent au moins fréquent, puis par ordre alphabétique
  items: RankedItem[]
  // Patients sans valeur renseignée
  missing: number
}

// Comparaison de textes libres : sans accents, majuscules, points ni espaces superflus
export const normalizeText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[.\s]+/g, ' ')
    .trim()

// « Dr Delhaye », « dr. Delhaye » et « Docteur Delhaye » désignent le même médecin
export const doctorKey = (value: string) =>
  normalizeText(value).replace(/^(dr|docteur|dokter)\s+/, '')

// Regroupe des valeurs saisies librement ; chaque groupe prend l'écriture la plus fréquente
export function ranking(
  values: (string | null | undefined)[],
  key: (value: string) => string = normalizeText
): Ranking {
  const groups = new Map<string, { value: number; spellings: Map<string, number> }>()
  let missing = 0
  for (const raw of values) {
    const spelling = raw?.replace(/\s+/g, ' ').trim() ?? ''
    const groupKey = spelling ? key(spelling) : ''
    if (!groupKey) {
      missing++
      continue
    }
    const group = groups.get(groupKey) ?? { value: 0, spellings: new Map() }
    group.value++
    group.spellings.set(spelling, (group.spellings.get(spelling) ?? 0) + 1)
    groups.set(groupKey, group)
  }
  const items = [...groups].map(([groupKey, group]) => ({
    key: groupKey,
    label: [...group.spellings].reduce((best, current) =>
      current[1] > best[1] ? current : best
    )[0],
    value: group.value
  }))
  items.sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'fr'))
  return { items, missing }
}

// Valeurs ex aequo en tête d'un classement
export function leaders(items: RankedItem[]): RankedItem[] {
  return items.filter((item) => item.value === items[0]?.value)
}

export const AGE_GROUPS = [
  { min: 0, label: '< 40', title: 'Moins de 40 ans' },
  { min: 40, label: '40-59', title: '40 à 59 ans' },
  { min: 60, label: '60-69', title: '60 à 69 ans' },
  { min: 70, label: '70-79', title: '70 à 79 ans' },
  { min: 80, label: '80-89', title: '80 à 89 ans' },
  { min: 90, label: '90 +', title: '90 ans et plus' }
]

export interface AgeDistribution {
  columns: Column[]
  // Patients sans date de naissance valide
  unknown: number
  average: number | null
  youngest: number | null
  oldest: number | null
}

export function ageDistribution(
  patients: Pick<PatientSummary, 'birthdate'>[],
  today: Date
): AgeDistribution {
  const ages = patients
    .map((patient) => computeAge(patient.birthdate, today))
    .filter((age): age is number => age !== null)
  const counts = new Array(AGE_GROUPS.length).fill(0)
  for (const age of ages) {
    let index = AGE_GROUPS.length - 1
    while (age < AGE_GROUPS[index].min) index--
    counts[index]++
  }
  return {
    columns: AGE_GROUPS.map((group, index) => ({
      key: group.label,
      label: group.label,
      title: group.title,
      value: counts[index]
    })),
    unknown: patients.length - ages.length,
    average: ages.length ? Math.round(ages.reduce((sum, age) => sum + age, 0) / ages.length) : null,
    youngest: ages.length ? Math.min(...ages) : null,
    oldest: ages.length ? Math.max(...ages) : null
  }
}

// Part d'un total en pourcentage arrondi (« 16 % »)
export const share = (value: number, total: number) =>
  total ? `${Math.round((value / total) * 100)} %` : '—'

const byCountThenLabel = (a: RankedItem, b: RankedItem) =>
  b.value - a.value || a.label.localeCompare(b.label, 'fr')

// Remarques (ou autre liste de comptes) présentes chez au moins un patient, de la plus fréquente à la moins
export function labelCountItems(counts: LabelCount[]): RankedItem[] {
  return counts
    .filter((count) => count.count > 0)
    .map((count) => ({ key: count.label, label: count.label, value: count.count }))
    .sort(byCountThenLabel)
}

// Affections unguéales / déformations présentes, avec la répartition par pied sous le libellé
export function footConditionItems(counts: FootConditionCount[]): RankedItem[] {
  return counts
    .filter((count) => count.patients > 0)
    .map((count) => ({
      key: count.label,
      label: count.label,
      value: count.patients,
      detail:
        `Pied gauche : ${count.left} · pied droit : ${count.right}` +
        (count.unknownSide ? ` · côté non précisé : ${count.unknownSide}` : '')
    }))
    .sort(byCountThenLabel)
}

// Provenance des patients (B-005), de la plus fréquente à la moins fréquente, valeurs absentes
// masquées ; « Non renseignée » en dernier, s'il y en a
export function referralSourceItems(values: (string | null | undefined)[]): RankedItem[] {
  const counts = new Map<string, number>()
  let missing = 0
  for (const value of values) {
    const label = value?.trim()
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1)
    else missing++
  }
  const items = [...counts]
    .map(([label, value]) => ({ key: label, label, value }))
    .sort(byCountThenLabel)
  if (missing) items.push({ key: '', label: 'Non renseignée', value: missing })
  return items
}

// Diabétiques par groupe, dans l'ordre des groupes (1 à 4) ; « groupe non renseigné » en dernier, s'il y en a
export function diabeticGroupItems(groups: LabelCount[]): RankedItem[] {
  const items = groups
    .filter((group) => group.label !== '0')
    .map((group) => ({ key: group.label, label: `Groupe ${group.label}`, value: group.count }))
  const withoutGroup = groups.find((group) => group.label === '0')?.count ?? 0
  if (withoutGroup) items.push({ key: '0', label: 'Groupe non renseigné', value: withoutGroup })
  return items
}
