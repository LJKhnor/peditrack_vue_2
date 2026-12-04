import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import AdminView from '../AdminView.vue'
import { getUsers, setUserActive, type AdminUser } from '@/services/AdminService'

vi.mock('@/services/AdminService', () => ({ getUsers: vi.fn(), setUserActive: vi.fn() }))
vi.mock('@/services/AuthService', () => ({ default: { getCurrentUserId: () => 1 } }))

const account = (overrides: Partial<AdminUser>): AdminUser => ({
  id: 0,
  name: '',
  email: '',
  street: null,
  postalCode: null,
  city: null,
  active: true,
  role: 'USER',
  ...overrides
})

const USERS: AdminUser[] = [
  account({ id: 2, name: 'demo2', email: 'demo2@exemple.be', active: false }),
  account({ id: 1, name: 'Admin', email: 'admin@exemple.be', role: 'ADMIN' }),
  account({ id: 3, name: 'demo1', email: 'demo1@exemple.be' })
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
    document.body.innerHTML = ''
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

  it('opens the tab given in the URL', async () => {
    vi.mocked(getUsers).mockResolvedValue(USERS)
    const { wrapper } = await mountAt('/admin?onglet=annonces')
    expect(visiblePanel(wrapper)).toEqual(['panel-annonces'])
  })

  it('shows an error when the accounts cannot be loaded', async () => {
    vi.mocked(getUsers).mockRejectedValue(new Error('403'))
    const { wrapper } = await mountAt('/admin')

    expect(wrapper.find('[role="alert"]').text()).toContain('Impossible de charger les comptes')
    expect(wrapper.find('table').exists()).toBe(false)
  })

  describe('suspension', () => {
    const rowOf = (wrapper: Awaited<ReturnType<typeof mountAt>>['wrapper'], id: number) =>
      wrapper.find(`tr[data-user-id="${id}"]`)
    const dialog = () => document.body.querySelector('[role="dialog"]')
    const dialogButton = (label: string) =>
      [...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
        (button) => button.textContent?.trim() === label
      )

    it('offers Suspendre on an active account, Réactiver on a suspended one, nothing on mine', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      const { wrapper } = await mountAt('/admin')

      expect(rowOf(wrapper, 1).find('button').exists()).toBe(false)
      expect(rowOf(wrapper, 3).find('button').text()).toBe('Suspendre')
      expect(rowOf(wrapper, 2).find('button').text()).toBe('Réactiver')
    })

    it('suspends after confirmation and updates the status', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setUserActive).mockResolvedValue({ ...USERS[2], active: false })
      const { wrapper } = await mountAt('/admin')

      await rowOf(wrapper, 3).find('button').trigger('click')
      expect(dialog()?.textContent).toContain('Suspendre demo1 ?')
      expect(setUserActive).not.toHaveBeenCalled()

      dialogButton('Suspendre')?.click()
      await flushPromises()

      expect(setUserActive).toHaveBeenCalledWith(3, false)
      expect(dialog()).toBeNull()
      expect(rowOf(wrapper, 3).find('.status-badge').text()).toBe('Suspendu')
      expect(rowOf(wrapper, 3).find('button').text()).toBe('Réactiver')
    })

    it('reactivates a suspended account', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      vi.mocked(setUserActive).mockResolvedValue({ ...USERS[0], active: true })
      const { wrapper } = await mountAt('/admin')

      await rowOf(wrapper, 2).find('button').trigger('click')
      dialogButton('Réactiver')?.click()
      await flushPromises()

      expect(setUserActive).toHaveBeenCalledWith(2, true)
      expect(rowOf(wrapper, 2).find('.status-badge').text()).toBe('Actif')
    })

    it('does nothing when the confirmation is cancelled', async () => {
      vi.mocked(getUsers).mockResolvedValue(USERS)
      const { wrapper } = await mountAt('/admin')

      await rowOf(wrapper, 3).find('button').trigger('click')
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

      await rowOf(wrapper, 3).find('button').trigger('click')
      dialogButton('Suspendre')?.click()
      await flushPromises()

      expect(dialog()?.querySelector('[role="alert"]')?.textContent).toContain(
        'La modification a échoué'
      )
      expect(rowOf(wrapper, 3).find('.status-badge').text()).toBe('Actif')
    })
  })
})
