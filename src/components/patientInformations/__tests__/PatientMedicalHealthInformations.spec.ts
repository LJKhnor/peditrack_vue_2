import { describe, it, expect } from 'vitest'
import { reactive } from 'vue'
import { mount } from '@vue/test-utils'
import PatientMedicalHealthInformations from '../PatientMedicalHealthInformations.vue'

// Maladies et opérations en texte libre (B-015) : un ancien « Oui » sans texte est signalé dans la
// zone vide, avec un libellé propre à « Encoder le soin » ou à « Modifier le soin »
const mountForm = (formData: Record<string, unknown>, editing = false) =>
  mount(PatientMedicalHealthInformations, { props: { formData: reactive(formData), editing } })

const placeholder = (wrapper: ReturnType<typeof mountForm>, id: string) =>
  wrapper.find(`textarea#${id}`).attributes('placeholder')

describe('PatientMedicalHealthInformations, recent diseases and operations', () => {
  it('asks to specify an old "yes" taken from the previous care', () => {
    const wrapper = mountForm({ hasRecentDiseases: true, hasRecentOperations: true })
    expect(placeholder(wrapper, 'recentDiseases')).toBe('À préciser (coché au soin précédent)')
    expect(placeholder(wrapper, 'recentOperations')).toBe('À préciser (coché au soin précédent)')
  })

  it('asks to specify the old "yes" of the care being modified', () => {
    const wrapper = mountForm({ hasRecentDiseases: true }, true)
    expect(placeholder(wrapper, 'recentDiseases')).toBe('À préciser (« Oui » coché sans précision)')
  })

  it('shows no hint without an old "yes", nor once a text is written', async () => {
    const formData = reactive<Record<string, unknown>>({ hasRecentDiseases: true })
    const wrapper = mount(PatientMedicalHealthInformations, { props: { formData } })
    expect(placeholder(wrapper, 'recentOperations')).toBeUndefined()
    await wrapper.find('textarea#recentDiseases').setValue('Grippe')
    expect(placeholder(wrapper, 'recentDiseases')).toBeUndefined()
  })

  it('no longer has the yes / no switches', () => {
    const wrapper = mountForm({})
    expect(wrapper.find('#hasRecentDiseases').exists()).toBe(false)
    expect(wrapper.find('#hasRecentOperation').exists()).toBe(false)
  })
})
