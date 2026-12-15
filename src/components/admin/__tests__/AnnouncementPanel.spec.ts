import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import AnnouncementPanel from '../AnnouncementPanel.vue'
import type { AdminUser } from '@/services/AdminService'
import { EDITOR_EMAIL } from '@/constants/contact'
import { ANNOUNCEMENT_DRAFT_KEY, buildAnnouncementMailto } from '@/utils/announcement'

const account = (overrides: Partial<AdminUser>): AdminUser => ({
  id: 0,
  name: '',
  email: '',
  street: null,
  postalCode: null,
  city: null,
  active: true,
  role: 'USER',
  paidUntil: null,
  accessEndsOn: null,
  subscriptionStatus: 'UNLIMITED',
  pointX: null,
  pointY: null,
  ...overrides
})

const USERS: AdminUser[] = [
  account({ id: 1, name: 'Admin', email: 'admin@exemple.be', role: 'ADMIN' }),
  account({ id: 3, name: 'demo1', email: 'demo1@exemple.be' }),
  account({ id: 2, name: 'demo2', email: 'demo2@exemple.be', active: false }),
  account({ id: 4, name: 'Cabinet Dupont', email: 'dupont@exemple.be' })
]

async function mountPanel(users: AdminUser[] = USERS) {
  // BaseModal se téléporte dans <body>
  const wrapper = mount(AnnouncementPanel, {
    props: { users, currentUserId: 1 },
    attachTo: document.body
  })
  await flushPromises()
  return wrapper
}

type Wrapper = Awaited<ReturnType<typeof mountPanel>>

const subject = (wrapper: Wrapper) => wrapper.find<HTMLInputElement>('#announce-subject')
const body = (wrapper: Wrapper) => wrapper.find<HTMLTextAreaElement>('#announce-body')
const sendLink = (wrapper: Wrapper) => wrapper.find('a.btn')
const buttonByText = (wrapper: Wrapper, text: string) =>
  wrapper.findAll('button').find((button) => button.text() === text)
const savedDraft = () => JSON.parse(localStorage.getItem(ANNOUNCEMENT_DRAFT_KEY) ?? 'null')

describe('AnnouncementPanel', () => {
  const writeText = vi.fn()

  beforeEach(() => {
    localStorage.clear()
    document.body.innerHTML = ''
    writeText.mockReset().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    })
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('starts from the terms change template, with a link to the terms', async () => {
    const wrapper = await mountPanel()

    expect(subject(wrapper).element.value).toBe(
      "Modification des conditions générales d'utilisation de Pedimed"
    )
    expect(body(wrapper).element.value).toContain(`${window.location.origin}/term_and_condition`)
    expect(wrapper.text()).toContain('Il reste des passages entre crochets à compléter.')
  })

  it('saves the draft on this device and reopens it', async () => {
    const wrapper = await mountPanel()
    await subject(wrapper).setValue('Nouveaux tarifs')
    await body(wrapper).setValue('Bonjour,\nLes tarifs changent.')

    expect(savedDraft()).toEqual({
      subject: 'Nouveaux tarifs',
      body: 'Bonjour,\nLes tarifs changent.'
    })
    expect(wrapper.text()).not.toContain('Il reste des passages entre crochets')
    wrapper.unmount()

    const reopened = await mountPanel()
    expect(subject(reopened).element.value).toBe('Nouveaux tarifs')
    expect(body(reopened).element.value).toBe('Bonjour,\nLes tarifs changent.')
  })

  it('ignores a damaged draft', async () => {
    localStorage.setItem(ANNOUNCEMENT_DRAFT_KEY, '{pas du json')
    const wrapper = await mountPanel()
    expect(subject(wrapper).element.value).toContain("conditions générales d'utilisation")
  })

  it('goes back to the template after confirmation', async () => {
    const wrapper = await mountPanel()
    await subject(wrapper).setValue('Autre chose')

    await buttonByText(wrapper, 'Repartir du modèle')!.trigger('click')
    const replace = [
      ...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')
    ].find((button) => button.textContent?.trim() === 'Remplacer')!
    replace.click()
    await flushPromises()

    expect(subject(wrapper).element.value).toContain("conditions générales d'utilisation")
    expect(savedDraft().subject).toContain("conditions générales d'utilisation")
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
  })

  it('sends to the active accounts only, the current one excluded, in Bcc', async () => {
    const wrapper = await mountPanel()

    expect(wrapper.find('summary').text()).toContain('2 destinataires')
    expect(wrapper.findAll('.recipient-list li').map((li) => li.text())).toEqual([
      'Cabinet Dupontdupont@exemple.be',
      'demo1demo1@exemple.be'
    ])

    await subject(wrapper).setValue('Objet é')
    await body(wrapper).setValue('Ligne 1\nLigne 2')
    expect(sendLink(wrapper).attributes('href')).toBe(
      buildAnnouncementMailto(
        EDITOR_EMAIL,
        ['dupont@exemple.be', 'demo1@exemple.be'],
        'Objet é',
        'Ligne 1\nLigne 2'
      )
    )
  })

  it('follows the account list: a suspended account leaves the recipients', async () => {
    const wrapper = await mountPanel()
    await wrapper.setProps({
      users: USERS.map((user) => (user.id === 3 ? { ...user, active: false } : user))
    })

    expect(wrapper.find('summary').text()).toContain('1 destinataire ')
    expect(sendLink(wrapper).attributes('href')).not.toContain('demo1@exemple.be')
  })

  it('cannot open the message without recipient, subject or text', async () => {
    const alone = await mountPanel([USERS[0]])
    expect(alone.text()).toContain("Aucun destinataire : il n'y a pas d'autre compte actif.")
    expect(sendLink(alone).exists()).toBe(false)
    expect(buttonByText(alone, 'Ouvrir dans ma messagerie')!.attributes('disabled')).toBeDefined()
    alone.unmount()

    const wrapper = await mountPanel()
    await subject(wrapper).setValue('  ')
    expect(sendLink(wrapper).exists()).toBe(false)
    expect(wrapper.text()).toContain("Complétez l'objet et le message")
  })

  describe('too long for a mailto link', () => {
    async function mountTooLong() {
      const wrapper = await mountPanel()
      await subject(wrapper).setValue('Objet')
      await body(wrapper).setValue('Un texte très long. '.repeat(100))
      return wrapper
    }

    it('replaces the link with a warning and copy buttons', async () => {
      const wrapper = await mountTooLong()

      expect(sendLink(wrapper).exists()).toBe(false)
      expect(wrapper.find('.announce-warning').text()).toContain('trop long')
      expect(wrapper.find('.announce-warning').text()).toContain(EDITOR_EMAIL)
      expect(wrapper.findAll('.copy-buttons button').map((button) => button.text())).toEqual([
        'Copier les adresses (Cci)',
        "Copier l'objet",
        'Copier le message'
      ])
    })

    it('copies the addresses, the subject and the text', async () => {
      const wrapper = await mountTooLong()
      const [addresses, subjectButton, bodyButton] = wrapper.findAll('.copy-buttons button')

      await addresses.trigger('click')
      await flushPromises()
      expect(writeText).toHaveBeenLastCalledWith('dupont@exemple.be, demo1@exemple.be')
      expect(addresses.text()).toBe('Adresses copiées')

      await subjectButton.trigger('click')
      await flushPromises()
      expect(writeText).toHaveBeenLastCalledWith('Objet')

      await bodyButton.trigger('click')
      await flushPromises()
      expect(writeText).toHaveBeenLastCalledWith('Un texte très long. '.repeat(100))
    })

    it('says so when the clipboard is refused', async () => {
      writeText.mockRejectedValue(new Error('refusé'))
      const wrapper = await mountTooLong()

      await wrapper.findAll('.copy-buttons button')[0].trigger('click')
      await flushPromises()
      expect(wrapper.find('[role="alert"]').text()).toContain('La copie a échoué')
    })

    it('goes back to the link once the text is shortened', async () => {
      const wrapper = await mountTooLong()
      await body(wrapper).setValue('Court')
      expect(sendLink(wrapper).exists()).toBe(true)
    })
  })
})
