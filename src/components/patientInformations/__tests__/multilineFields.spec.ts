import { describe, it, expect } from 'vitest'
import { reactive } from 'vue'
import { mount } from '@vue/test-utils'
import PatientCareProvidedInformations from '../PatientCareProvidedInformations.vue'
import PatientMedicalHealthInformations from '../PatientMedicalHealthInformations.vue'
import PatientPersonalInformations from '../PatientPersonalInformations.vue'
import PatientMedicalTypeInformations from '../PatientMedicalTypeInformations.vue'

// Champs de texte libre sur plusieurs lignes (B-004, liste validée le 2026-12-06) : une zone de
// texte de 2 lignes au départ, liée au champ du formulaire, qui garde les retours à la ligne
const cases = [
  {
    component: PatientCareProvidedInformations,
    fields: {
      care: 'care',
      'used-product': 'usedProducts',
      'used-stuff': 'usedTools',
      'possible-wounds': 'possibleWounds',
      advices: 'advice',
      'care-remark': 'careRemark'
    }
  },
  {
    component: PatientMedicalHealthInformations,
    fields: {
      allergies: 'allergies',
      drugs: 'drugs',
      recentDiseases: 'recentDiseases',
      recentOperations: 'recentOperations'
    }
  },
  { component: PatientPersonalInformations, fields: { comments: 'comments' } },
  {
    component: PatientMedicalTypeInformations,
    // les champs liés n'apparaissent qu'avec une remarque ou « Autres » coché
    initial: {
      remarkTypes: ['Cors'],
      leftFootDeformityTypes: ['Autres'],
      rightNailConditionTypes: ['Autres']
    },
    fields: {
      remarkLocation: 'remarkLocation',
      footDeformityComment: 'footDeformityComment',
      nailConditionComment: 'nailConditionComment',
      leftToesComment: 'leftToesComment',
      rightToesComment: 'rightToesComment'
    }
  }
]

describe('multi-line free-text fields', () => {
  for (const { component, fields, initial } of cases) {
    it(`${component.name}: ${Object.values(fields).join(', ')}`, async () => {
      const formData = reactive<Record<string, unknown>>({ ...initial })
      const wrapper = mount(component, { props: { formData } })
      for (const [id, field] of Object.entries(fields)) {
        const textarea = wrapper.find(`textarea#${id}`)
        expect(textarea.exists(), id).toBe(true)
        expect(textarea.attributes('rows')).toBe('2')
        await textarea.setValue('première ligne\ndeuxième ligne')
        expect(formData[field]).toBe('première ligne\ndeuxième ligne')
      }
    })
  }

  it('keeps short values on one line', () => {
    const wrapper = mount(PatientPersonalInformations, { props: { formData: reactive({}) } })
    for (const id of ['phone', 'address', 'doctor', 'mutual']) {
      expect(wrapper.find(`input#${id}`).exists(), id).toBe(true)
    }
  })
})
