import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import AdminView from '../AdminView.vue'
import {
  createAccount,
  exportAccountData,
  getKeys,
  getUsers,
  setSubscription,
  setUserActive,
  type AdminUser
} from '@/services/AdminService'

vi.mock('@/services/AdminService', () => ({
  getUsers: vi.fn(),
  setUserActive: vi.fn(),
  setSubscription: vi.fn(),
  createAccount: vi.fn(),
  exportAccountData: vi.fn(),
  // onglet Clés (RegistrationKeysPanel, testé à part)
  getKeys: vi.fn(),
  generateKeys: vi.fn(),
  revokeKey: vi.fn()
}))
vi.mock('@/services/AuthService', () => ({ default: { getCurrentUserId: () => 1 } }))
// jsdom ne sait pas télécharger un fichier
vi.mock('@/utils/accountExport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/accountExport')>()),
  downloadJson: vi.fn()
}))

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
  account({
    id: 2,
    name: 'demo2',
    email: 'demo2@exemple.be',
    active: false,
    paidUntil: '2026-11-20',
    accessEndsOn: '2026-11-27',
    subscriptionStatus: 'EXPIRED'
  }),
  account({ id: 1, name: 'Admin', email: 'admin@exemple.be', role: 'ADMIN' }),
  account({
    id: 3,
    name: 'demo1',
    email: 'demo1@exemple.be',
    paidUntil: '2027-01-15',
    accessEndsOn: '2027-01-22',
    subscriptionStatus: 'ACTIVE'
  })
]

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/admin', component: AdminView }]
  })
  await router.push(path)
  // BaseModal se téléporte dans <body>
  const wrapper = mount(AdminView, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

const visiblePanel = (wrapper: Awaited<ReturnType<typeof mountAt>>['wrapper']) =>
  wrapper
    .findAll('[role="tabpanel"]')
    .filter((panel) => (panel.element as HTMLElement).style.display !== 'none')
    .map((panel) => panel.attributes('id'))

describe('AdminView', () => {
  beforeEach(() => {
    vi.mocked(getUsers).mockReset()
    vi.mocked(setUserActive).mockReset()
    vi.mocked(setSubscription).mockReset()
    vi.mocked(createAccount).mockReset()
    vi.mocked(exportAccountData).mockReset()
    vi.mocked(getKeys).mockReset().mockResolvedValue([])
    document.body.innerHTML = ''
    // seule la date est figée : les promesses et les timers restent réels
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('lists the accounts by name with their role and status', async () => {
    vi.mocked(getUsers).mockResolvedValue(USERS)
    const { wrapper } = await mountAt('/admin')

    const rows = wrapper.findAll('tbody tr')
    expect(rows.map((row) => row.attributes('data-user-id'))).toEqual(['1', '3', '2'])

    const cells = rows.map((row) => [
      row.find('.account-name').text(),
      row.find('.account-email').text(),
      ...row
        .findAll('td')
        .slice(1, 3)
        .map((cell) => cell.text())
    ])
    expect(cells[0]).toEqual(['Admin (vous)', 'admin@exemple.be', 'Administrateur', 'Actif'])
    expect(cells[1]).toEqual(['demo1', 'demo1@exemple.be', 'Praticien', 'Actif'])
    expect(cells[2]).toEqual(['demo2', 'demo2@exemple.be', 'Praticien', 'Suspendu'])
  })

  it('shows the paid date and the subscription state of each account', async () => {
    vi.mocked(getUsers).mockResolvedValue([
      ...USERS,
      account({
        id: 4,
        name: 'demo3',
        paidUntil: '2026-12-01',
        accessEndsOn: '2026-12-08',
        subscriptionStatus: 'GRACE'
      })
    ])
    const { wrapper } = await mountAt('/admin')

    const subscriptionOf = (id: number) =>
      wrapper
        .findAll(`tr[data-user-id="${id}"] .subscription > span`)
        .map((span) => span.text())
        .join(' | ')
    expect(subscriptionOf(1)).toBe('Sans limite')
    expect(subscriptionOf(3)).toBe("Payé jusqu'au 15/01/2027")
    expect(subscriptionOf(4)).toBe("Payé jusqu'au 01/12/2026 | En délai de grâce")
    expect(subscriptionOf(2)).toBe("Payé jusqu'au 20/11/2026 | Abonnement expiré")
  })

  it('opens on the accounts tab, with the number of accounts', async () => {
    vi.mocked(getUsers).mockResolvedValue(USERS)
    const { wrapper } = await mountAt('/admin')

    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs.map((tab) => tab.text())).toEqual(['Comptes 3', "Clés d'inscription", 'Annonces'])
    expect(tabs[0].attributes('aria-selected')).toBe('true')
    expect(visiblePanel(wrapper)).toEqual(['panel-comptes'])
  })

  it('switches tab on click and keeps it in the URL', async () => {
    vi.mocked(getUsers).mockResolvedValue(USERS)
    const { wrapper, router } = await mountAt('/admin')

    await wrapper.findAll('[role="tab"]')[1].trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query.onglet).toBe('cles')
    expect(visiblePanel(wrapper)).toEqual(['panel-cles'])
  })

  it('loads the registration keys only when their tab is opened', async () => {
    vi.mocked(getUsers).mockResolvedValue(USERS)
    const { wrapper } = await mountAt('/admin')
    expect(getKeys).not.toHaveBeenCalled()

    await wrapper.findAll('[role="tab"]')[1].trigger('click')
    await flushPromises()
    expect(getKeys).toHaveBeenCalledTimes(1)

    // retour sur Comptes puis Clés : pas de rechargement
    await wrapper.findAll('[role="tab"]')[0].trigger('click')
    await wrapper.findAll('[role="tab"]')[1].trigger('click')
    await flushPromises()
    expect(getKeys).toHaveBeenCalledTimes(1)
  })

  it('opens the tab given in the URL', async () => {
    vi.mocked(getUsers).mockResolvedValue(USERS)
    const { wrapper } = await mountAt('/admin?onglet=annonces')
    expect(visiblePanel(wrapper)).toEqual(['panel-annonces'])
  })

  it('announces to the loaded active accounts, the current one excluded', async () => {
    vi.mocked(getUsers).mockResolvedValue(USERS)
    const { wrapper } = await mountAt('/admin?onglet=annonces')

    const panel = wrapper.find('#panel-annonces')
    expect(panel.find('summary').text()).toContain('1 destinataire ')
    expect(
      panel.findAll('.recipient-list li').map((li) => li.find('.recipient-name').text())
    ).toEqual(['demo1'])
  })

  it('shows an error when the accounts cannot be loaded', async () => {
    vi.mocked(getUsers).mockRejectedValue(new Error('403'))
    const { wrapper } = await mountAt('/admin')

    expect(wrapper.find('[role="alert"]').text()).toContain('Impossible de charger les comptes')
    expect(wrapper.find('table').exists()).toBe(false)
  })

  describe('account creation', () => {
    const dialog = () => document.body.querySelector('[role="dialog"]')
    const createButton = (wrapper: Awaited<ReturnType<typeof mountAt>>['wrapper']) =>
      wrapper.findAll('button').find((b) => b.text() === 'Créer un compte')!

    it('adds the created account to the list, in name order', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(createAccount).mockResolvedValue(
        account({ id: 9, name: 'Céline', email: 'celine@exemple.be' })
      )
      const { wrapper } = await mountAt('/admin')

      await createButton(wrapper).trigger('click')
      expect(dialog()?.getAttribute('aria-label')).toBe('Créer un compte')

      const typeIn = (id: string, value: string) => {
        const input = document.body.querySelector<HTMLInputElement>(`#${id}`)!
        input.value = value
        input.dispatchEvent(new Event('input'))
      }
      typeIn('new-username', 'Céline')
      typeIn('new-mail', 'celine@exemple.be')
      typeIn('new-password', 'Abcdefg1!')
      await flushPromises()
      document.body.querySelector('#create-account-form')!.dispatchEvent(new Event('submit'))
      await flushPromises()

      expect(dialog()).toBeNull()
      expect(wrapper.findAll('tbody tr').map((row) => row.attributes('data-user-id'))).toEqual([
        '1',
        '9',
        '3',
        '2'
      ])
      expect(wrapper.find('[role="status"]').text()).toBe('Compte « Céline » créé.')
      expect(wrapper.find('[role="tab"]').text()).toBe('Comptes 4')
    })

    it('closes the form without change when cancelled', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      const { wrapper } = await mountAt('/admin')

      await createButton(wrapper).trigger('click')
      ;[...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')]
        .find((b) => b.textContent?.trim() === 'Annuler')!
        .click()
      await flushPromises()

      expect(dialog()).toBeNull()
      expect(createAccount).not.toHaveBeenCalled()
      expect(wrapper.findAll('tbody tr')).toHaveLength(3)
    })

    it('hides the button while the accounts cannot be loaded', async () => {
      vi.mocked(getUsers).mockRejectedValue(new Error('403'))
      const { wrapper } = await mountAt('/admin')

      expect(wrapper.findAll('button').some((b) => b.text() === 'Créer un compte')).toBe(false)
    })
  })

  describe('export', () => {
    const exportButton = (wrapper: Awaited<ReturnType<typeof mountAt>>['wrapper'], id: number) =>
      wrapper
        .find(`tr[data-user-id="${id}"]`)
        .findAll('button')
        .find((b) => b.text() === 'Exporter')!
    const dialog = () => document.body.querySelector('[role="dialog"]')
    const dialogButton = (label: string) =>
      [...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
        (button) => button.textContent?.trim() === label
      )

    it('exports a suspended account after confirmation and says how many patients', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(exportAccountData).mockResolvedValue({
        exportedAt: '2026-12-04T10:00:00Z',
        accountId: 2,
        accountName: 'demo2',
        accountEmail: 'demo2@exemple.be',
        patientCount: 50,
        patients: []
      })
      const { wrapper } = await mountAt('/admin')

      await exportButton(wrapper, 2).trigger('click')
      expect(dialog()?.getAttribute('aria-label')).toBe('Exporter les données de demo2')
      expect(exportAccountData).not.toHaveBeenCalled()

      dialogButton('Télécharger')!.click()
      await flushPromises()

      expect(exportAccountData).toHaveBeenCalledWith(2)
      expect(dialog()).toBeNull()
      expect(wrapper.find('[role="status"]').text()).toBe(
        'Données de « demo2 » exportées (50 patients).'
      )
    })

    it('does nothing when the confirmation is cancelled', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      const { wrapper } = await mountAt('/admin')

      await exportButton(wrapper, 1).trigger('click')
      dialogButton('Annuler')!.click()
      await flushPromises()

      expect(dialog()).toBeNull()
      expect(exportAccountData).not.toHaveBeenCalled()
      expect(wrapper.find('[role="status"]').exists()).toBe(false)
    })
  })

  describe('suspension', () => {
    const rowOf = (wrapper: Awaited<ReturnType<typeof mountAt>>['wrapper'], id: number) =>
      wrapper.find(`tr[data-user-id="${id}"]`)
    const toggleButton = (row: ReturnType<typeof rowOf>) => row.findAll('button')[1]
    const dialog = () => document.body.querySelector('[role="dialog"]')
    const dialogButton = (label: string) =>
      [...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
        (button) => button.textContent?.trim() === label
      )

    it('offers Suspendre on an active account, Réactiver on a suspended one, only Exporter on mine', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      const { wrapper } = await mountAt('/admin')

      const buttons = (id: number) =>
        rowOf(wrapper, id)
          .findAll('button')
          .map((b) => b.text())
      expect(buttons(1)).toEqual(['Exporter'])
      expect(buttons(3)).toEqual(['Abonnement', 'Suspendre', 'Exporter'])
      expect(buttons(2)).toEqual(['Abonnement', 'Réactiver', 'Exporter'])
    })

    it('suspends after confirmation and updates the status', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setUserActive).mockResolvedValue({ ...USERS[2], active: false })
      const { wrapper } = await mountAt('/admin')

      await toggleButton(rowOf(wrapper, 3)).trigger('click')
      expect(dialog()?.textContent).toContain('Suspendre demo1 ?')
      expect(setUserActive).not.toHaveBeenCalled()

      dialogButton('Suspendre')?.click()
      await flushPromises()

      expect(setUserActive).toHaveBeenCalledWith(3, false)
      expect(dialog()).toBeNull()
      expect(rowOf(wrapper, 3).find('.status-badge').text()).toBe('Suspendu')
      expect(toggleButton(rowOf(wrapper, 3)).text()).toBe('Réactiver')
    })

    it('reactivates a suspended account', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setUserActive).mockResolvedValue({ ...USERS[0], active: true })
      const { wrapper } = await mountAt('/admin')

      await toggleButton(rowOf(wrapper, 2)).trigger('click')
      dialogButton('Réactiver')?.click()
      await flushPromises()

      expect(setUserActive).toHaveBeenCalledWith(2, true)
      expect(rowOf(wrapper, 2).find('.status-badge').text()).toBe('Actif')
    })

    it('does nothing when the confirmation is cancelled', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      const { wrapper } = await mountAt('/admin')

      await toggleButton(rowOf(wrapper, 3)).trigger('click')
      dialogButton('Annuler')?.click()
      await flushPromises()

      expect(setUserActive).not.toHaveBeenCalled()
      expect(dialog()).toBeNull()
      expect(rowOf(wrapper, 3).find('.status-badge').text()).toBe('Actif')
    })

    it('keeps the dialog open with a message when the change fails', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setUserActive).mockRejectedValue({ response: { status: 500 } })
      const { wrapper } = await mountAt('/admin')

      await toggleButton(rowOf(wrapper, 3)).trigger('click')
      dialogButton('Suspendre')?.click()
      await flushPromises()

      expect(dialog()?.querySelector('[role="alert"]')?.textContent).toContain(
        'La modification a échoué'
      )
      expect(rowOf(wrapper, 3).find('.status-badge').text()).toBe('Actif')
    })
  })

  describe('subscription', () => {
    const rowOf = (wrapper: Awaited<ReturnType<typeof mountAt>>['wrapper'], id: number) =>
      wrapper.find(`tr[data-user-id="${id}"]`)
    const dialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]')
    const dialogButton = (label: string) =>
      [...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
        (button) => button.textContent?.trim() === label
      )
    const openFor = async (wrapper: Awaited<ReturnType<typeof mountAt>>['wrapper'], id: number) => {
      await rowOf(wrapper, id).findAll('button')[0].trigger('click')
    }

    it('extends by one month from the paid date when it is still ahead', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setSubscription).mockResolvedValue({
        ...USERS[2],
        paidUntil: '2027-02-15',
        accessEndsOn: '2027-02-22'
      })
      const { wrapper } = await mountAt('/admin')

      await openFor(wrapper, 3)
      expect(dialog()?.textContent).toContain("payé jusqu'au 15/02/2027")
      dialogButton('+1 mois')?.click()
      await flushPromises()

      expect(setSubscription).toHaveBeenCalledWith(3, '2027-02-15')
      expect(dialog()).toBeNull()
      expect(rowOf(wrapper, 3).find('.subscription').text()).toBe("Payé jusqu'au 15/02/2027")
    })

    it('extends an expired account from today', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setSubscription).mockResolvedValue(USERS[0])
      const { wrapper } = await mountAt('/admin')

      await openFor(wrapper, 2)
      dialogButton('+1 mois')?.click()
      await flushPromises()

      expect(setSubscription).toHaveBeenCalledWith(2, '2027-01-04')
    })

    it('saves a date typed by hand', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setSubscription).mockResolvedValue(USERS[2])
      const { wrapper } = await mountAt('/admin')

      await openFor(wrapper, 3)
      const input = document.body.querySelector<HTMLInputElement>('#paid-until')!
      expect(input.value).toBe('2027-01-15')
      input.value = '2027-06-30'
      input.dispatchEvent(new Event('input'))
      await flushPromises()
      dialogButton('Enregistrer la date')?.click()
      await flushPromises()

      expect(setSubscription).toHaveBeenCalledWith(3, '2027-06-30')
    })

    it('removes the limit', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setSubscription).mockResolvedValue({
        ...USERS[2],
        paidUntil: null,
        accessEndsOn: null,
        subscriptionStatus: 'UNLIMITED'
      })
      const { wrapper } = await mountAt('/admin')

      await openFor(wrapper, 3)
      dialogButton('Sans limite')?.click()
      await flushPromises()

      expect(setSubscription).toHaveBeenCalledWith(3, null)
      expect(rowOf(wrapper, 3).find('.subscription').text()).toBe('Sans limite')
    })

    it('keeps the dialog open with a message when the change fails', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setSubscription).mockRejectedValue({ response: { status: 500 } })
      const { wrapper } = await mountAt('/admin')

      await openFor(wrapper, 3)
      dialogButton('+1 mois')?.click()
      await flushPromises()

      expect(dialog()?.querySelector('[role="alert"]')?.textContent).toContain(
        'La modification a échoué'
      )
    })
  })
})
