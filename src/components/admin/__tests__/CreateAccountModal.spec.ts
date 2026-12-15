import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import CreateAccountModal from '../CreateAccountModal.vue'
import { createAccount, type AdminUser } from '@/services/AdminService'

vi.mock('@/services/AdminService', () => ({ createAccount: vi.fn() }))

const CREATED: AdminUser = {
  id: 12,
  name: 'nouveau',
  email: 'nouveau@exemple.be',
  street: null,
  postalCode: null,
  city: null,
  active: true,
  role: 'USER',
  paidUntil: '2027-01-04',
  accessEndsOn: '2027-01-11',
  subscriptionStatus: 'ACTIVE',
  pointX: null,
  pointY: null
}

async function mountModal() {
  // BaseModal se téléporte dans <body>
  const wrapper = mount(CreateAccountModal, { attachTo: document.body })
  await flushPromises()
  return wrapper
}

const input = (id: string) => document.body.querySelector<HTMLInputElement>(`#${id}`)!
const button = (label: string) =>
  [...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
    (b) => b.textContent?.trim() === label
  )

async function type(id: string, value: string) {
  input(id).value = value
  input(id).dispatchEvent(new Event('input'))
  await flushPromises()
}

async function fill() {
  await type('new-username', ' nouveau ')
  await type('new-mail', 'nouveau@exemple.be')
  await type('new-password', 'Abcdefg1!')
}

async function submit() {
  document.body.querySelector('form')!.dispatchEvent(new Event('submit'))
  await flushPromises()
}

const alertText = () => document.body.querySelector('[role="alert"]')?.textContent?.trim()

describe('CreateAccountModal', () => {
  beforeEach(() => {
    vi.mocked(createAccount).mockReset()
    document.body.innerHTML = ''
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('creates an account without limit when no date is given', async () => {
    vi.mocked(createAccount).mockResolvedValue({ ...CREATED, paidUntil: null })
    const wrapper = await mountModal()

    await fill()
    await submit()

    expect(createAccount).toHaveBeenCalledWith({
      username: 'nouveau',
      mail: 'nouveau@exemple.be',
      password: 'Abcdefg1!',
      paidUntil: null
    })
    expect(wrapper.emitted('created')?.[0]).toEqual([{ ...CREATED, paidUntil: null }])
  })

  it('fills one month from today with « +1 mois », and clears it with « Sans limite »', async () => {
    vi.mocked(createAccount).mockResolvedValue(CREATED)
    await mountModal()

    expect(button('Sans limite')).toBeUndefined()
    button('+1 mois')!.click()
    await flushPromises()
    expect(input('new-paid-until').value).toBe('2027-01-04')

    button('Sans limite')!.click()
    await flushPromises()
    expect(input('new-paid-until').value).toBe('')
  })

  it('sends the paid date', async () => {
    vi.mocked(createAccount).mockResolvedValue(CREATED)
    await mountModal()

    await fill()
    await type('new-paid-until', '2027-03-31')
    await submit()

    expect(createAccount).toHaveBeenCalledWith(expect.objectContaining({ paidUntil: '2027-03-31' }))
  })

  it('reports a duplicate name or email and stays open', async () => {
    vi.mocked(createAccount).mockRejectedValue({ response: { status: 409 } })
    const wrapper = await mountModal()

    await fill()
    await submit()

    expect(alertText()).toBe("Ce nom d'utilisateur ou cette adresse email est déjà utilisé.")
    expect(wrapper.emitted('created')).toBeUndefined()
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()
  })

  it('explains the password rules when the password is refused', async () => {
    vi.mocked(createAccount).mockRejectedValue({
      response: { status: 400, data: { status: 400, errors: { password: 'invalid' } } }
    })
    await mountModal()

    await fill()
    await submit()

    expect(alertText()).toContain('Le mot de passe doit contenir au moins 8 caractères')
  })

  it('never mentions a registration key for a 400 without field errors', async () => {
    vi.mocked(createAccount).mockRejectedValue({ response: { status: 400, data: { status: 400 } } })
    await mountModal()

    await fill()
    await submit()

    expect(alertText()).toBe('Les informations saisies sont invalides.')
  })

  it('closes on « Annuler » without creating anything', async () => {
    const wrapper = await mountModal()

    button('Annuler')!.click()
    await flushPromises()

    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(createAccount).not.toHaveBeenCalled()
  })
})
