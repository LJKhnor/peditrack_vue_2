import { describe, it, expect } from 'vitest'
import {
  computeAge,
  findDuplicate,
  initials,
  matchesSearch,
  patientAlerts,
  toCarePayload,
  toEditCareForm,
  toesSummary,
  toInputDate,
  toNewCareForm
} from '../patient'
import type { Patient } from '@/services/PatientService'

const patient = (overrides: Partial<Patient> = {}): Patient => ({
  id: 1,
  name: 'Dupont',
  firstname: 'Élise',
  phoneNum: '0471 23 45 67',
  email: 'elise@example.be',
  birthdate: '1950-03-02T00:00:00Z',
  ...overrides
})

describe('toInputDate', () => {
  it('returns null for missing or invalid values instead of 1970-01-01', () => {
    expect(toInputDate(null)).toBeNull()
    expect(toInputDate(undefined)).toBeNull()
    expect(toInputDate('')).toBeNull()
    expect(toInputDate('pas une date')).toBeNull()
  })

  it('keeps an input date as is and formats dates as YYYY-MM-DD in local time', () => {
    expect(toInputDate('2026-11-03')).toBe('2026-11-03')
    expect(toInputDate(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
  })
})

describe('computeAge', () => {
  const today = new Date(2026, 10, 3)

  it('counts a birthday only once it has passed', () => {
    expect(computeAge('1950-11-03', today)).toBe(76)
    expect(computeAge('1950-11-04', today)).toBe(75)
  })

  it('returns null without a valid birthdate', () => {
    expect(computeAge(null, today)).toBeNull()
    expect(computeAge('2030-01-01', today)).toBeNull()
  })
})

describe('initials', () => {
  it('uses the first letters of first name and last name', () => {
    expect(initials(patient())).toBe('ÉD')
    expect(initials({ name: '', firstname: '' })).toBe('?')
  })
})

describe('patientAlerts', () => {
  it('lists diabetes, bleeding disorder, heart disorder and allergies', () => {
    const alerts = patientAlerts({
      diabeteType: 2,
      withBleedingDisorder: true,
      withHeartDisorder: false,
      allergies: 'Latex'
    })
    expect(alerts.map((alert) => alert.key)).toEqual(['diabetes', 'bleeding', 'allergies'])
    expect(alerts[0].label).toBe('Diabète type 2')
  })

  it('ignores empty allergies and missing health data', () => {
    expect(patientAlerts({ diabeteType: 0, allergies: '  ' })).toEqual([])
    expect(patientAlerts(null)).toEqual([])
  })

  it('uses the hasAllergies flag of a patient summary', () => {
    const summary = { diabeteType: 0, withBleedingDisorder: false, withHeartDisorder: true }
    expect(patientAlerts({ ...summary, hasAllergies: true }).map((alert) => alert.key)).toEqual([
      'heart',
      'allergies'
    ])
    expect(patientAlerts({ ...summary, hasAllergies: false }).map((alert) => alert.key)).toEqual([
      'heart'
    ])
  })
})

describe('findDuplicate', () => {
  const patients = [patient()]

  it('matches same name, first name and birthdate ignoring case and accents', () => {
    const candidate = { name: 'DUPONT', firstname: 'elise', birthdate: '1950-03-02' }
    expect(findDuplicate(candidate, patients)?.id).toBe(1)
  })

  it('ignores the edited patient and different birthdates', () => {
    const candidate = { name: 'Dupont', firstname: 'Élise', birthdate: '1950-03-02' }
    expect(findDuplicate(candidate, patients, 1)).toBeUndefined()
    expect(findDuplicate({ ...candidate, birthdate: '1951-03-02' }, patients)).toBeUndefined()
  })
})

describe('matchesSearch', () => {
  it('searches name, first name, email and phone', () => {
    expect(matchesSearch(patient(), 'dupont elise')).toBe(true)
    expect(matchesSearch(patient(), 'example.be')).toBe(true)
    expect(matchesSearch(patient(), '0471234567')).toBe(true)
    expect(matchesSearch(patient(), 'martin')).toBe(false)
    expect(matchesSearch(patient(), '   ')).toBe(true)
  })
})

describe('toesSummary', () => {
  it('lists the filled toes of one foot, then its comment', () => {
    const health = {
      leftToeR1: 'Incarné bord interne',
      leftToeR2: '  ',
      leftToeR5: 'Ongle épaissi',
      leftToesComment: 'Contrôle dans 1 mois',
      rightToeR3: 'Mycose'
    }
    expect(toesSummary(health, 'left')).toBe(
      'Hallux : Incarné bord interne · Quintus : Ongle épaissi · Contrôle dans 1 mois'
    )
    expect(toesSummary(health, 'right')).toBe('R3 : Mycose')
  })

  it('returns null when nothing is noted for the foot', () => {
    expect(toesSummary({ leftToeR1: null, leftToesComment: '' }, 'left')).toBeNull()
  })
})

describe('toCarePayload', () => {
  it('drops null values and converts only the date fields', () => {
    const payload = toCarePayload({
      birthdate: '1950-03-02',
      date: '2026-11-03',
      leftToeR1: '3',
      rightToeR2: '1/2',
      allergies: null,
      hasLeftHipProsthesis: true,
      footDeformityTypes: ['Hallux valgus', 'Autres'],
      nailConditionTypes: [],
      sweatTypes: ['Hyperhidrose', 'Bromidrose'],
      remarkTypes: []
    })
    expect(payload.birthdate).toBeInstanceOf(Date)
    expect(payload.date).toBeInstanceOf(Date)
    // Une note d'orteil qui ressemble à une date reste du texte
    expect(payload.leftToeR1).toBe('3')
    expect(payload.rightToeR2).toBe('1/2')
    expect(payload).not.toHaveProperty('allergies')
    expect(payload.hasLeftHipProsthesis).toBe(true)
    // Choix multiples envoyés tels quels, liste vide comprise (aucune affection)
    expect(payload.footDeformityTypes).toEqual(['Hallux valgus', 'Autres'])
    expect(payload.nailConditionTypes).toEqual([])
    expect(payload.sweatTypes).toEqual(['Hyperhidrose', 'Bromidrose'])
    expect(payload.remarkTypes).toEqual([])
  })

  it('leaves an empty or invalid date as is', () => {
    expect(toCarePayload({ birthdate: '' }).birthdate).toBe('')
  })
})

describe('toEditCareForm', () => {
  it('fills the form with this care, its date included', () => {
    const form = toEditCareForm({
      id: 7,
      updatedAt: '2026-12-01T10:00:00Z',
      careDate: '2024-03-05T00:00:00Z',
      care: 'Soin des cors',
      advice: 'Chaussures larges',
      careRemark: 'Patient pressé',
      remarkTypes: ['Cors'],
      diabeteType: 2
    })
    expect(form).toEqual({
      care: 'Soin des cors',
      advice: 'Chaussures larges',
      careRemark: 'Patient pressé',
      remarkTypes: ['Cors'],
      diabeteType: 2,
      date: toInputDate('2024-03-05T00:00:00Z')
    })
  })

  it('leaves the date empty for a care without date', () => {
    expect(toEditCareForm({ id: 7, careDate: null }).date).toBeNull()
  })
})

describe('toNewCareForm', () => {
  const lastHealth = {
    diabeteType: 2,
    leftToeR1: 'Incarné bord interne',
    footDeformityTypes: ['Hallux valgus', 'Orteils en marteau'],
    leftFootDeformityTypes: ['Quintus varus'],
    rightNailConditionTypes: ['Ongles incarnés'],
    circulationTypes: ['Pieds froids', 'Œdèmes'],
    skinTypes: ['Sèche', 'Fine'],
    footTypes: ['Plat', 'Grec'],
    recentDiseases: 'Grippe en octobre',
    recentOperations: 'Genou droit',
    careDate: '2026-10-01T10:00:00Z',
    care: 'Coupe des ongles',
    usedProducts: 'Bétadine',
    usedTools: 'Pince',
    possibleWounds: 'Aucune',
    advice: 'Chaussures larges',
    careRemark: 'Patient pressé'
  }

  it('starts the care provided from a blank page, dated today', () => {
    const form = toNewCareForm(patient(), lastHealth, new Date(2026, 10, 3))
    expect(form).toMatchObject({
      care: '',
      usedProducts: '',
      usedTools: '',
      possibleWounds: '',
      advice: '',
      careRemark: '',
      date: '2026-11-03'
    })
  })

  it('keeps the personal and medical information of the last record', () => {
    const form = toNewCareForm(patient(), lastHealth, new Date(2026, 10, 3))
    expect(form).toMatchObject({
      name: 'Dupont',
      birthdate: toInputDate('1950-03-02T00:00:00Z'),
      diabeteType: 2,
      leftToeR1: 'Incarné bord interne',
      footDeformityTypes: ['Hallux valgus', 'Orteils en marteau'],
      leftFootDeformityTypes: ['Quintus varus'],
      rightNailConditionTypes: ['Ongles incarnés'],
      circulationTypes: ['Pieds froids', 'Œdèmes'],
      skinTypes: ['Sèche', 'Fine'],
      footTypes: ['Plat', 'Grec'],
      recentDiseases: 'Grippe en octobre',
      recentOperations: 'Genou droit'
    })
  })

  it('does not take the id of the last record: the care to encode is a new one', () => {
    const form = toNewCareForm(
      patient(),
      { ...lastHealth, id: 42, updatedAt: '2026-12-01T10:00:00Z' },
      new Date(2026, 10, 3)
    )
    expect(form.id).toBe(1)
    expect(form).not.toHaveProperty('updatedAt')
  })

  it('works for a patient without health record', () => {
    expect(toNewCareForm(patient(), null, new Date(2026, 10, 3))).toMatchObject({
      name: 'Dupont',
      care: '',
      date: '2026-11-03'
    })
  })
})
