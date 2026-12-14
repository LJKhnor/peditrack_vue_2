import { describe, it, expect } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import CareTimeline, { type CareEntry } from '../CareTimeline.vue'

const history: CareEntry[] = [
  { id: 1, careDate: '2024-01-10T00:00:00Z', care: 'Coupe des ongles' },
  { id: 2, careDate: '2024-03-05T00:00:00Z', care: 'Soin des cors' },
  // fiche créée avec le patient : ni date ni soin, absente de l'historique
  { id: 3, careDate: null, care: null }
]

describe('CareTimeline', () => {
  it('lists the cares most recent first, without the empty creation record', () => {
    const wrapper = mount(CareTimeline, { props: { history } })
    const cares = wrapper.findAll('.timeline-care').map((care) => care.text())
    expect(cares).toEqual(['Soin des cors', 'Coupe des ongles'])
  })

  it('shows no delete button unless deletable', () => {
    const wrapper = mount(CareTimeline, { props: { history } })
    expect(wrapper.find('.timeline-btn-danger').exists()).toBe(false)
  })

  it('emits the care to delete, without deleting it itself', async () => {
    const wrapper = mount(CareTimeline, { props: { history, deletable: true } })
    const buttons = wrapper.findAll('.timeline-btn-danger')
    expect(buttons).toHaveLength(2)

    await buttons[0].trigger('click')

    expect(wrapper.emitted('delete')).toEqual([[history[1]]])
  })

  it('offers no delete button on a care without id', () => {
    const wrapper = mount(CareTimeline, {
      props: {
        history: [{ careDate: '2024-01-10T00:00:00Z', care: 'Ancien soin' }],
        deletable: true
      }
    })
    expect(wrapper.find('.timeline-btn-danger').exists()).toBe(false)
  })

  it('links each care to its modification form', () => {
    const wrapper = mount(CareTimeline, {
      props: { history, editable: true, patientId: 9 },
      global: { stubs: { RouterLink: RouterLinkStub } }
    })
    const links = wrapper.findAllComponents(RouterLinkStub)
    expect(links).toHaveLength(2)
    expect(links[0].text()).toBe('Modifier')
    expect(links[0].props('to')).toEqual({
      name: 'patient',
      query: { mode: 'modification', patientId: '9', healthId: '2' }
    })
  })

  it('offers no modification without patient', () => {
    const wrapper = mount(CareTimeline, {
      props: { history, editable: true },
      global: { stubs: { RouterLink: RouterLinkStub } }
    })
    expect(wrapper.findAllComponents(RouterLinkStub)).toHaveLength(0)
  })

  it('shows the care remark, and a dash for a care without one', () => {
    const wrapper = mount(CareTimeline, {
      props: {
        history: [
          { id: 1, careDate: '2024-01-10T00:00:00Z', care: 'Coupe' },
          {
            id: 2,
            careDate: '2024-03-05T00:00:00Z',
            care: 'Cors',
            careRemark: 'Patient pressé,\nsoin écourté'
          }
        ]
      }
    })
    const remarks = wrapper.findAll('.timeline-details').map((details) => {
      const terms = details.findAll('dt').map((dt) => dt.text())
      return details.findAll('dd')[terms.indexOf('Remarque sur le soin')].element.textContent
    })
    expect(remarks).toEqual(['Patient pressé,\nsoin écourté', '—'])
  })

  it('mentions when a care was modified', () => {
    const wrapper = mount(CareTimeline, {
      props: {
        history: [
          {
            id: 1,
            careDate: '2024-01-10T00:00:00Z',
            care: 'Coupe',
            updatedAt: '2026-12-08T10:00:00Z'
          },
          { id: 2, careDate: '2024-03-05T00:00:00Z', care: 'Cors', updatedAt: null }
        ]
      }
    })
    const updated = wrapper.findAll('.timeline-updated')
    expect(updated).toHaveLength(1)
    expect(updated[0].text()).toBe('modifié le 08/12/2026')
  })
})
