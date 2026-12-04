import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import RegistrationKeysPanel from '../RegistrationKeysPanel.vue'
import { generateKeys, getKeys, revokeKey, type RegistrationKey } from '@/services/AdminService'

vi.mock('@/services/AdminService', () => ({
  getKeys: vi.fn(),
  generateKeys: vi.fn(),
  revokeKey: vi.fn()
}))

// instants construits en heure locale : les tests ne dépendent pas du fuseau de la machine
const at = (year: number, month: number, day: number, hours = 0, minutes = 0) =>
  new Date(year, month, day, hours, minutes).toISOString()

const key = (overrides: Partial<RegistrationKey>): RegistrationKey => ({
  id: 0,
  key: '',
  status: 'AVAILABLE',
  createdAt: null,
  expiresAt: null,
  usedAt: null,
  usedByUserId: null,
  usedByName: null,
  ...overrides
})

const KEYS: RegistrationKey[] = [
  key({
    id: 4,
    key: 'AAAA-1111-BBBB-2222',
    createdAt: at(2026, 11, 3, 9),
    expiresAt: at(2027, 0, 2, 9)
  }),
  key({
    id: 3,
    key: 'CCCC-3333-DDDD-4444',
    status: 'USED',
    createdAt: at(2026, 10, 2, 9),
    expiresAt: at(2026, 11, 2, 9),
    usedAt: at(2026, 10, 5, 14, 32),
    usedByUserId: 7,
    usedByName: 'demo1'
  }),
  key({ id: 2, key: 'EEEE-5555-FFFF-6666', status: 'REVOKED', createdAt: at(2026, 10, 1, 9) }),
  // clé antérieure au suivi : pas de date de création
  key({ id: 1, key: 'GGGG-7777-HHHH-8888', status: 'EXPIRED', expiresAt: at(2026, 5, 30, 9) })
]

type Wrapper = Awaited<ReturnType<typeof mountPanel>>

async function mountPanel(active = true) {
  // BaseModal se téléporte dans <body>
  const wrapper = mount(RegistrationKeysPanel, { props: { active }, attachTo: document.body })
  await flushPromises()
  return wrapper
}

const rows = (wrapper: Wrapper) => wrapper.findAll('tbody tr')
const row = (wrapper: Wrapper, id: number) => wrapper.find(`tr[data-key-id="${id}"]`)
const buttonsOf = (wrapper: Wrapper, id: number) =>
  row(wrapper, id)
    .findAll('button')
    .map((button) => button.text())
const modalButton = (label: string) =>
  [...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
    (button) => button.textContent?.trim() === label
  )

describe('RegistrationKeysPanel', () => {
  const writeText = vi.fn()

  beforeEach(() => {
    vi.mocked(getKeys).mockReset().mockResolvedValue(KEYS)
    vi.mocked(generateKeys).mockReset()
    vi.mocked(revokeKey).mockReset()
    writeText.mockReset().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    })
    document.body.innerHTML = ''
    // seule la date est figée : les promesses et les timers restent réels
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('waits for its tab to be opened before loading the keys', async () => {
    const wrapper = await mountPanel(false)
    expect(getKeys).not.toHaveBeenCalled()

    await wrapper.setProps({ active: true })
    await flushPromises()
    expect(getKeys).toHaveBeenCalledTimes(1)
    expect(rows(wrapper)).toHaveLength(4)
  })

  it('lists the keys with their status, detail and creation date', async () => {
    const wrapper = await mountPanel()

    const cells = rows(wrapper).map((r) => [
      r.find('.key-value').text(),
      r.find('.key-status .status-badge').text(),
      r.find('.key-detail').text(),
      r.find('.key-created').text()
    ])
    expect(cells).toEqual([
      ['AAAA-1111-BBBB-2222', 'Disponible', "Valable jusqu'au 02/01/2027", '03/12/2026'],
      ['CCCC-3333-DDDD-4444', 'Utilisée', 'Par demo1 le 05/11/2026 à 14:32', '02/11/2026'],
      ['EEEE-5555-FFFF-6666', 'Révoquée', 'Ne permet plus de créer un compte', '01/11/2026'],
      ['GGGG-7777-HHHH-8888', 'Expirée', 'Expirée le 30/06/2026', '—']
    ])
  })

  it('offers Copier and Révoquer on an available key only', async () => {
    const wrapper = await mountPanel()

    expect(buttonsOf(wrapper, 4)).toEqual(['Copier', 'Révoquer'])
    expect(buttonsOf(wrapper, 3)).toEqual([])
    expect(buttonsOf(wrapper, 2)).toEqual([])
    expect(buttonsOf(wrapper, 1)).toEqual([])
  })

  it('filters the available keys', async () => {
    const wrapper = await mountPanel()

    const filters = wrapper.findAll('.keys-toolbar button')
    expect(filters.map((button) => button.text())).toEqual(['Toutes (4)', 'Disponibles (1)'])

    await filters[1].trigger('click')
    expect(rows(wrapper).map((r) => r.attributes('data-key-id'))).toEqual(['4'])
  })

  it('shows an error when the keys cannot be loaded', async () => {
    vi.mocked(getKeys).mockRejectedValue({ response: { status: 500 } })
    const wrapper = await mountPanel()

    expect(wrapper.find('[role="alert"]').text()).toContain('Impossible de charger les clés')
    expect(wrapper.find('table').exists()).toBe(false)
  })

  describe('generation', () => {
    it('shows when the keys will expire', async () => {
      const wrapper = await mountPanel()

      await wrapper.find('#key-validity').setValue(1)
      expect(wrapper.find('.generate-hint').text()).toBe("valables jusqu'au 05/12/2026")
    })

    it('generates the keys, reloads the list and marks the new ones', async () => {
      const created = [
        key({ id: 6, key: 'NEW0-0000-0000-0002', createdAt: at(2026, 11, 4, 10) }),
        key({ id: 5, key: 'NEW0-0000-0000-0001', createdAt: at(2026, 11, 4, 10) })
      ]
      vi.mocked(generateKeys).mockResolvedValue(created.map((k) => k.key))
      const wrapper = await mountPanel()
      vi.mocked(getKeys).mockResolvedValue([...created, ...KEYS])

      await wrapper.find('#key-count').setValue(2)
      await wrapper.find('#key-validity').setValue(7)
      await wrapper.find('form.generate').trigger('submit')
      await flushPromises()

      expect(generateKeys).toHaveBeenCalledWith(2, 7)
      expect(getKeys).toHaveBeenCalledTimes(2)
      expect(wrapper.find('[role="status"]').text()).toBe(
        '2 clés générées, marquées « Nouvelle » ci-dessous.'
      )
      expect(wrapper.findAll('tr.row-new').map((r) => r.attributes('data-key-id'))).toEqual([
        '6',
        '5'
      ])
      expect(row(wrapper, 6).find('.status-new').text()).toBe('Nouvelle')
    })

    it('explains the limits when the back refuses the request', async () => {
      vi.mocked(generateKeys).mockRejectedValue({ response: { status: 400 } })
      const wrapper = await mountPanel()

      await wrapper.find('form.generate').trigger('submit')
      await flushPromises()

      expect(wrapper.find('[role="alert"]').text()).toBe(
        'Choisissez entre 1 et 50 clés, valables de 1 à 365 jours.'
      )
    })
  })

  describe('copy', () => {
    it('copies the key and confirms it on the button', async () => {
      const wrapper = await mountPanel()

      await row(wrapper, 4).find('button').trigger('click')
      await flushPromises()

      expect(writeText).toHaveBeenCalledWith('AAAA-1111-BBBB-2222')
      expect(buttonsOf(wrapper, 4)).toEqual(['Copiée', 'Révoquer'])
    })

    it('explains how to copy by hand when the clipboard is refused', async () => {
      writeText.mockRejectedValue(new Error('denied'))
      const wrapper = await mountPanel()

      await row(wrapper, 4).find('button').trigger('click')
      await flushPromises()

      expect(wrapper.find('[role="alert"]').text()).toContain('copiez-la à la main')
      expect(buttonsOf(wrapper, 4)).toEqual(['Copier', 'Révoquer'])
    })
  })

  describe('revocation', () => {
    async function askRevoke(wrapper: Wrapper) {
      await row(wrapper, 4).findAll('button')[1].trigger('click')
    }

    it('revokes after confirmation and updates the status', async () => {
      vi.mocked(revokeKey).mockResolvedValue({ ...KEYS[0], status: 'REVOKED' })
      const wrapper = await mountPanel()

      await askRevoke(wrapper)
      expect(document.body.querySelector('[role="dialog"]')?.textContent).toContain(
        'AAAA-1111-BBBB-2222'
      )
      modalButton('Révoquer')?.click()
      await flushPromises()

      expect(revokeKey).toHaveBeenCalledWith(4)
      expect(document.body.querySelector('[role="dialog"]')).toBeNull()
      expect(row(wrapper, 4).find('.key-status .status-badge').text()).toBe('Révoquée')
      expect(buttonsOf(wrapper, 4)).toEqual([])
    })

    it('does nothing when the confirmation is cancelled', async () => {
      const wrapper = await mountPanel()

      await askRevoke(wrapper)
      modalButton('Annuler')?.click()
      await flushPromises()

      expect(revokeKey).not.toHaveBeenCalled()
      expect(document.body.querySelector('[role="dialog"]')).toBeNull()
    })

    it('reloads the list when the key has just been used', async () => {
      vi.mocked(revokeKey).mockRejectedValue({ response: { status: 400 } })
      const wrapper = await mountPanel()
      vi.mocked(getKeys).mockResolvedValue([
        { ...KEYS[0], status: 'USED', usedByName: 'demo4', usedByUserId: 9 },
        ...KEYS.slice(1)
      ])

      await askRevoke(wrapper)
      modalButton('Révoquer')?.click()
      await flushPromises()

      expect(document.body.querySelector('[role="dialog"] [role="alert"]')?.textContent).toBe(
        "Cette clé vient d'être utilisée : elle ne peut plus être révoquée."
      )
      expect(getKeys).toHaveBeenCalledTimes(2)
      expect(row(wrapper, 4).find('.key-status .status-badge').text()).toBe('Utilisée')
    })
  })
})
