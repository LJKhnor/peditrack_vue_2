import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub, type VueWrapper } from '@vue/test-utils'
import PatientDetail from '../PatientDetail.vue'
import { deleteCare, type Health, type PatientRecord } from '@/services/PatientService'

vi.mock('@/services/PatientService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/PatientService')>()),
  deleteCare: vi.fn()
}))

const record = (health: Health): PatientRecord => ({
  patientDto: { id: 1, name: 'Dupont', firstname: 'Élise' },
  healthDto: health,
  healthHistory: []
})

let wrapper: VueWrapper | undefined

// BaseModal se téléporte dans <body> : on lit les cartes du dossier médical dans le document
const mountDetail = (health: Health) => {
  wrapper = mount(PatientDetail, {
    props: { record: record(health) },
    attachTo: document.body,
    global: { stubs: { RouterLink: RouterLinkStub } }
  })
  const cards = [...document.body.querySelectorAll('.health-card')]
  return Object.fromEntries(
    cards.map((card) => [
      card.querySelector('.health-label')?.textContent?.trim(),
      card.querySelector('.health-value')?.textContent?.trim()
    ])
  )
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.mocked(deleteCare).mockReset()
})

describe('PatientDetail, deleting a care', () => {
  const care: Health = { id: 7, careDate: '2024-03-05T00:00:00Z', care: 'Soin des cors' }

  const mountWithHistory = () => {
    wrapper = mount(PatientDetail, {
      props: { record: { ...record(care), healthHistory: [care] } },
      attachTo: document.body,
      global: { stubs: { RouterLink: RouterLinkStub } }
    })
    return wrapper
  }

  const button = (label: string) =>
    [...document.body.querySelectorAll('button')].find(
      (element) => element.textContent?.trim() === label
    ) as HTMLButtonElement

  const confirmation = () =>
    [...document.body.querySelectorAll('[role="dialog"]')].find(
      (dialog) => dialog.getAttribute('aria-label') === 'Supprimer le soin'
    )

  it('asks for a confirmation recalling the date and the care', async () => {
    mountWithHistory()
    button('Supprimer').click()
    await flushPromises()

    expect(confirmation()?.textContent).toContain('05/03/2024')
    expect(confirmation()?.textContent).toContain('« Soin des cors »')
    expect(deleteCare).not.toHaveBeenCalled()
  })

  it('deletes the care once confirmed and lets the parent reload the record', async () => {
    vi.mocked(deleteCare).mockResolvedValue()
    const detail = mountWithHistory()
    button('Supprimer').click()
    await flushPromises()

    const confirm = confirmation()?.querySelector('.btn-danger') as HTMLButtonElement
    confirm.click()
    await flushPromises()

    expect(deleteCare).toHaveBeenCalledWith(1, 7)
    expect(detail.emitted('careDeleted')).toEqual([[1]])
    expect(confirmation()).toBeUndefined()
  })

  it('keeps the confirmation open with a message when the deletion fails', async () => {
    vi.mocked(deleteCare).mockRejectedValue(new Error('Network Error'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const detail = mountWithHistory()
    button('Supprimer').click()
    await flushPromises()
    ;(confirmation()?.querySelector('.btn-danger') as HTMLButtonElement).click()
    await flushPromises()

    expect(confirmation()?.textContent).toContain('La suppression a échoué')
    expect(detail.emitted('careDeleted')).toBeUndefined()
  })

  it('reloads the record when the care was already deleted (404)', async () => {
    vi.mocked(deleteCare).mockRejectedValue({ response: { status: 404 } })
    const detail = mountWithHistory()
    button('Supprimer').click()
    await flushPromises()
    ;(confirmation()?.querySelector('.btn-danger') as HTMLButtonElement).click()
    await flushPromises()

    expect(detail.emitted('careDeleted')).toEqual([[1]])
  })

  it('closes only the confirmation on Escape, not the record', async () => {
    const detail = mountWithHistory()
    button('Supprimer').click()
    await flushPromises()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()

    expect(confirmation()).toBeUndefined()
    expect(detail.emitted('close')).toBeUndefined()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(detail.emitted('close')).toHaveLength(1)
  })
})

describe('PatientDetail', () => {
  it('shows the precision of an "Autres" deformity and nail condition', () => {
    const fields = mountDetail({
      rightFootDeformityTypes: ['Autres'],
      footDeformityComment: 'Pied de Charcot',
      leftNailConditionTypes: ['Autres'],
      nailConditionComment: 'Ongles striés'
    })
    expect(fields['Déformations du pied']).toBe('Droit : Autres — Pied de Charcot')
    expect(fields['Affections unguéales']).toBe('Gauche : Autres — Ongles striés')
  })

  it('lists the deformities and nail conditions of each foot', () => {
    const fields = mountDetail({
      leftFootDeformityTypes: ['Orteils en marteau', 'Hallux valgus'],
      rightFootDeformityTypes: ['Hallux valgus', 'Autres'],
      footDeformityComment: 'Pied de Charcot',
      leftNailConditionTypes: [],
      rightNailConditionTypes: ['Onycomychoses', 'Ongles incarnés']
    })
    expect(fields['Déformations du pied']).toBe(
      'Gauche : Orteils en marteau, Hallux valgus · Droit : Hallux valgus, Autres — Pied de Charcot'
    )
    expect(fields['Affections unguéales']).toBe('Droit : Onycomychoses, Ongles incarnés')
  })

  it('shows the values without side of an older record', () => {
    const fields = mountDetail({
      footDeformityTypes: ['Hallux valgus'],
      footDeformityComment: 'ancien commentaire',
      leftFootDeformityTypes: ['Quintus varus'],
      nailConditionTypes: ['Onycholyses']
    })
    expect(fields['Déformations du pied']).toBe(
      'Gauche : Quintus varus · Côté non précisé : Hallux valgus'
    )
    expect(fields['Affections unguéales']).toBe('Côté non précisé : Onycholyses')
  })

  it('shows a dash when no foot has a deformity nor a nail condition', () => {
    const fields = mountDetail({
      footDeformityTypes: [],
      leftFootDeformityTypes: [],
      rightFootDeformityTypes: [],
      nailConditionTypes: []
    })
    expect(fields['Déformations du pied']).toBe('—')
    expect(fields['Affections unguéales']).toBe('—')
  })

  it('shows a dash when the lists are missing', () => {
    const fields = mountDetail({})
    expect(fields['Déformations du pied']).toBe('—')
    expect(fields['Affections unguéales']).toBe('—')
    expect(fields['Transpiration']).toBe('—')
    expect(fields['Remarques']).toBe('—')
    expect(fields['Circulation']).toBe('—')
    expect(fields['Dermatoses']).toBe('—')
  })

  it('lists several sweat, remark, circulation and dermatosis types', () => {
    const fields = mountDetail({
      sweatTypes: ['Hyperhidrose', 'Bromidrose'],
      remarkTypes: ['Cors'],
      circulationTypes: ['Pieds froids', 'Varicosités', 'Œdèmes'],
      dermatosisTypes: []
    })
    expect(fields['Transpiration']).toBe('Hyperhidrose, Bromidrose')
    expect(fields['Remarques']).toBe('Cors')
    expect(fields['Circulation']).toBe('Pieds froids, Varicosités, Œdèmes')
    expect(fields['Dermatoses']).toBe('—')
  })

  it('lists several skin and foot types', () => {
    const fields = mountDetail({
      skinTypes: ['Pâle', 'Sèche', 'Fine'],
      footTypes: ['Plat', 'Grec']
    })
    expect(fields['Type de peau']).toBe('Pâle, Sèche, Fine')
    expect(fields['Type pied']).toBe('Plat, Grec')
    expect(mountDetail({ skinTypes: [], footTypes: [] })['Type de peau']).toBe('—')
  })

  it('shows a normal circulation and a scar among the remarks', () => {
    const fields = mountDetail({
      circulationTypes: ['Normale'],
      remarkTypes: ['Cors', 'Cicatrice'],
      remarkLocation: 'talon droit'
    })
    expect(fields['Circulation']).toBe('Normale')
    expect(fields['Remarques']).toBe('Cors, Cicatrice — emplacement : talon droit')
  })

  it('follows the remarks with their location', () => {
    const fields = mountDetail({
      remarkTypes: ['Cors', 'Durillons'],
      remarkLocation: ' sous R2 gauche '
    })
    expect(fields['Remarques']).toBe('Cors, Durillons — emplacement : sous R2 gauche')
  })

  it('shows no location without remark, nor an empty one', () => {
    expect(mountDetail({ remarkTypes: [], remarkLocation: 'Talon' })['Remarques']).toBe('—')
    expect(mountDetail({ remarkTypes: ['Cors'], remarkLocation: '  ' })['Remarques']).toBe('Cors')
  })

  it('summarises the toes of each foot', () => {
    const fields = mountDetail({
      leftToeR1: 'Incarné bord interne',
      leftToesComment: 'Contrôle dans 1 mois',
      rightToeR5: 'Ongle épaissi'
    })
    expect(fields['Orteils pied gauche']).toBe(
      'Hallux : Incarné bord interne · Contrôle dans 1 mois'
    )
    expect(fields['Orteils pied droit']).toBe('Quintus : Ongle épaissi')
  })

  it('shows the recent diseases and operations as written', () => {
    const fields = mountDetail({
      recentDiseases: 'Grippe en octobre\nZona',
      hasRecentDiseases: true,
      recentOperations: null,
      hasRecentOperations: false
    })
    expect(fields['Maladies']).toBe('Grippe en octobre\nZona')
    expect(fields['Opérations']).toBe('—')
  })

  it('shows an old "yes" without text as "Oui, sans précision"', () => {
    const fields = mountDetail({ hasRecentDiseases: true, hasRecentOperations: true })
    expect(fields['Maladies']).toBe('Oui, sans précision')
    expect(fields['Opérations']).toBe('Oui, sans précision')
  })

  it('shows the prosthesis sides', () => {
    const fields = mountDetail({
      hasLeftHipProsthesis: true,
      hasRightHipProsthesis: true,
      hasKneeProsthesis: true
    })
    expect(fields['Prothèse de hanche']).toBe('Gauche et droite')
    expect(fields['Prothèse de genoux']).toBe('Oui, côté non précisé')
  })
})

describe('PatientDetail, contact information', () => {
  // des tests plus haut montent deux fiches sans démonter la première : on repart d'un document vide
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  // Onglet « Coordonnées » de la fiche
  const mountPatient = async (patientDto: PatientRecord['patientDto']) => {
    wrapper = mount(PatientDetail, {
      props: { record: { patientDto, healthDto: null, healthHistory: [] } },
      attachTo: document.body,
      global: { stubs: { RouterLink: RouterLinkStub } }
    })
    const contactTab = [...document.body.querySelectorAll('[role="tab"]')].find(
      (tab) => tab.textContent?.trim() === 'Coordonnées'
    ) as HTMLButtonElement
    contactTab.click()
    await flushPromises()
    const cards = [...document.body.querySelectorAll('.health-card')]
    return Object.fromEntries(
      cards.map((card) => [
        card.querySelector('.health-label')?.textContent?.trim(),
        card.querySelector('.health-value')?.textContent?.trim()
      ])
    )
  }

  it('shows the referral source before the person who recommended the patient', async () => {
    const fields = await mountPatient({
      id: 1,
      name: 'Dupont',
      firstname: 'Élise',
      referralSource: 'Médecin',
      referenceBy: 'Dr Delhaye'
    })
    expect(fields['Provenance']).toBe('Médecin')
    expect(fields['Conseillé par']).toBe('Dr Delhaye')
  })

  it('shows a dash without referral source', async () => {
    const fields = await mountPatient({ id: 1, name: 'Dupont', firstname: 'Élise' })
    expect(fields['Provenance']).toBe('—')
  })
})
