import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount, RouterLinkStub, type VueWrapper } from '@vue/test-utils'
import EditCareRecord from '../EditCareRecord.vue'
import { getPatientRecord, updateCare, type PatientRecord } from '@/services/PatientService'

const push = vi.fn()

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push })
}))

vi.mock('@/services/PatientService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/PatientService')>()),
  getPatientRecord: vi.fn(),
  updateCare: vi.fn()
}))

const record: PatientRecord = {
  patientDto: { id: 1, name: 'Dupont', firstname: 'Élise' },
  healthDto: { id: 8, careDate: '2024-04-01T00:00:00Z', care: 'Dernier soin' },
  healthHistory: [
    { id: 8, careDate: '2024-04-01T00:00:00Z', care: 'Dernier soin' },
    {
      id: 7,
      careDate: '2024-03-05T00:00:00Z',
      care: 'Soin des cors',
      advice: 'Chaussures larges',
      remarkTypes: ['Cors']
    }
  ]
}

let wrapper: VueWrapper | undefined

const mountEdit = async (healthId = 7) => {
  wrapper = mount(EditCareRecord, {
    props: { patientId: 1, healthId },
    global: { stubs: { RouterLink: RouterLinkStub } }
  })
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  vi.mocked(getPatientRecord).mockResolvedValue(structuredClone(record))
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.mocked(getPatientRecord).mockReset()
  vi.mocked(updateCare).mockReset()
  push.mockReset()
})

describe('EditCareRecord', () => {
  it('opens on the care provided of this care, not of the last one', async () => {
    const edit = await mountEdit()

    expect(getPatientRecord).toHaveBeenCalledWith(1)
    expect(edit.find('h3').text()).toBe('Modifier le soin du 05/03/2024')
    expect(edit.find('.edit-care-patient').text()).toBe('Élise Dupont')
    expect((edit.find('#care').element as HTMLInputElement).value).toBe('Soin des cors')
    expect((edit.find('#date').element as HTMLInputElement).value).toBe('2024-03-05')
  })

  it('has no personal information tab', async () => {
    const edit = await mountEdit()
    const tabs = edit.findAll('.tabs button').map((tab) => tab.text())
    expect(tabs).toEqual(['Informations médicales', 'Examen des pieds', 'Soins Prodigués'])
  })

  it('saves the whole care with PUT and goes back to the patient record', async () => {
    vi.mocked(updateCare).mockResolvedValue({ id: 7 })
    const edit = await mountEdit()

    await edit.find('#care').setValue('Soin des cors, ponçage')
    await edit.find('form').trigger('submit')
    await flushPromises()

    expect(updateCare).toHaveBeenCalledTimes(1)
    const [patientId, healthId, payload] = vi.mocked(updateCare).mock.calls[0]
    expect([patientId, healthId]).toEqual([1, 7])
    expect(payload).toMatchObject({
      care: 'Soin des cors, ponçage',
      advice: 'Chaussures larges',
      remarkTypes: ['Cors']
    })
    expect(payload.date).toBeInstanceOf(Date)
    expect(payload).not.toHaveProperty('id')
    expect(payload).not.toHaveProperty('name')
    expect(push).toHaveBeenCalledWith({ name: 'data', query: { patientId: '1' } })
  })

  it('says so when the care no longer exists', async () => {
    const edit = await mountEdit(99)
    expect(edit.text()).toContain("Ce soin n'existe plus")
    expect(edit.find('form').exists()).toBe(false)
  })

  it('stays on the form with a message when saving fails', async () => {
    vi.mocked(updateCare).mockRejectedValue({ response: { status: 400 } })
    const edit = await mountEdit()

    await edit.find('form').trigger('submit')
    await flushPromises()

    expect(edit.find('[role="alert"]').text()).toContain('Une valeur n’est pas acceptée')
    expect(push).not.toHaveBeenCalled()
  })
})
