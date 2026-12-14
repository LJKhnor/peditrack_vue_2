import type { Directive } from 'vue'

// Zone de texte qui s'agrandit avec son contenu, sans librairie (`field-sizing: content` n'est pas
// encore pris en charge par tous les navigateurs). Hauteur de départ : l'attribut `rows` (2 lignes).
// - à la frappe, la zone grandit mais ne rétrécit pas : une zone agrandie à la main le reste ;
// - quand la valeur change sans frappe (patient choisi, soin repris, formulaire vidé), la zone
//   reprend la hauteur de son contenu.
const typedValues = new WeakMap<HTMLTextAreaElement, string>()

function fit(el: HTMLTextAreaElement, shrink: boolean) {
  // bordures (et barre de défilement éventuelle) : scrollHeight ne les compte pas
  const frame = el.offsetHeight - el.clientHeight
  if (shrink) el.style.height = ''
  if (shrink || el.scrollHeight > el.clientHeight) {
    el.style.height = `${el.scrollHeight + frame}px`
  }
}

function onInput(event: Event) {
  const el = event.target as HTMLTextAreaElement
  typedValues.set(el, el.value)
  fit(el, false)
}

export const vAutosize: Directive<HTMLTextAreaElement> = {
  mounted(el) {
    typedValues.set(el, el.value)
    fit(el, true)
    el.addEventListener('input', onInput)
  },
  updated(el) {
    if (el.value === typedValues.get(el)) return
    typedValues.set(el, el.value)
    fit(el, true)
  },
  beforeUnmount(el) {
    el.removeEventListener('input', onInput)
  }
}
