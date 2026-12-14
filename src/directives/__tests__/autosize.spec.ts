import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick, ref } from 'vue'
import { vAutosize } from '../autosize'

// jsdom ne calcule pas la mise en page : on simule la hauteur du contenu (scrollHeight) et la
// hauteur visible (clientHeight, qui suit style.height ; 40 px pour 2 lignes), bordures de 2 px
function fakeLayout(el: HTMLTextAreaElement, content: () => number) {
  const visible = () => (el.style.height ? parseInt(el.style.height, 10) - 2 : 40)
  Object.defineProperty(el, 'scrollHeight', {
    configurable: true,
    get: () => Math.max(content(), visible())
  })
  Object.defineProperty(el, 'clientHeight', { configurable: true, get: visible })
  Object.defineProperty(el, 'offsetHeight', { configurable: true, get: () => visible() + 2 })
}

function mountTextarea(initial = '') {
  const text = ref(initial)
  const wrapper = mount(
    defineComponent({
      directives: { autosize: vAutosize },
      setup: () => ({ text }),
      template: '<textarea rows="2" v-autosize v-model="text"></textarea>'
    })
  )
  return { wrapper, text, el: wrapper.find('textarea').element as HTMLTextAreaElement }
}

describe('v-autosize', () => {
  it('grows with the typed text, borders included, and never shrinks while typing', async () => {
    const { wrapper, el } = mountTextarea()
    let contentHeight = 20
    fakeLayout(el, () => contentHeight)

    contentHeight = 100
    await wrapper.find('textarea').setValue('une\ndeux\ntrois\nquatre\ncinq')
    expect(el.style.height).toBe('102px')

    // texte effacé à la frappe : la zone garde sa hauteur (elle a pu être agrandie à la main)
    contentHeight = 20
    await wrapper.find('textarea').setValue('une')
    expect(el.style.height).toBe('102px')
  })

  it('fits its content again when the value changes without typing', async () => {
    const { el, text } = mountTextarea()
    let contentHeight = 120
    fakeLayout(el, () => contentHeight)

    text.value = 'soin repris\ndu soin\nprécédent'
    await nextTick()
    expect(el.style.height).toBe('122px')

    // formulaire vidé (autre patient) : retour à 2 lignes
    contentHeight = 20
    text.value = ''
    await nextTick()
    expect(el.style.height).toBe('42px')
  })
})
