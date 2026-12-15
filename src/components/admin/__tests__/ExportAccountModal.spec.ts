import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ExportAccountModal from '../ExportAccountModal.vue'
import { exportAccountData, type AccountExport, type AdminUser } from '@/services/AdminService'
import { downloadJson } from '@/utils/accountExport'

vi.mock('@/services/AdminService', () => ({ exportAccountData: vi.fn() }))
vi.mock('@/utils/accountExport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/accountExport')>()),
  downloadJson: vi.fn()
}))

const ACCOUNT: AdminUser = {
  id: 3,
  name: 'Démo 1',
  email: 'demo1@exemple.be',
  street: null,
  postalCode: null,
  city: null,
  active: true,
  role: 'USER',
  paidUntil: null,
  accessEndsOn: null,
  subscriptionStatus: 'UNLIMITED',
  pointX: null,
  pointY: null
}

const EXPORT: AccountExport = {
  exportedAt: '2026-12-04T10:00:00Z',
  accountId: 3,
  accountName: 'Démo 1',
  accountEmail: 'demo1@exemple.be',
  patientCount: 2,
  patients: [{}, {}]
}

async function mountModal(account: AdminUser = ACCOUNT) {
  // BaseModal se téléporte dans <body>
  const wrapper = mount(ExportAccountModal, { props: { account }, attachTo: document.body })
  await flushPromises()
  return wrapper
}

const dialogText = () => document.body.querySelector('[role="dialog"]')?.textContent ?? ''
const button = (label: string) =>
  [...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
    (b) => b.textContent?.trim() === label
  )

describe('ExportAccountModal', () => {
  beforeEach(() => {
    vi.mocked(exportAccountData).mockReset()
    vi.mocked(downloadJson).mockReset()
    document.body.innerHTML = ''
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('warns that the file contains health data before anything is downloaded', async () => {
    await mountModal()

    expect(dialogText()).toContain('Exporter les données de Démo 1')
    expect(dialogText()).toContain('données de santé en clair')
    expect(dialogText()).not.toContain('suspendu')
    expect(exportAccountData).not.toHaveBeenCalled()
  })

  it('says the export still works for a suspended account', async () => {
    await mountModal({ ...ACCOUNT, active: false })

    expect(dialogText()).toContain("Le compte est suspendu : l'export reste possible.")
  })

  it('downloads the export of the account under a dated file name', async () => {
    vi.mocked(exportAccountData).mockResolvedValue(EXPORT)
    const wrapper = await mountModal()

    button('Télécharger')!.click()
    await flushPromises()

    expect(exportAccountData).toHaveBeenCalledWith(3)
    expect(downloadJson).toHaveBeenCalledWith('pedimed-export-demo-1-2026-12-04.json', EXPORT)
    expect(wrapper.emitted('exported')?.[0]).toEqual([2])
  })

  it('keeps the dialog open with a message when the export fails', async () => {
    vi.mocked(exportAccountData).mockRejectedValue({ response: { status: 500 } })
    const wrapper = await mountModal()

    button('Télécharger')!.click()
    await flushPromises()

    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain(
      "L'export a échoué"
    )
    expect(downloadJson).not.toHaveBeenCalled()
    expect(wrapper.emitted('exported')).toBeUndefined()
  })

  it('reports an account that no longer exists', async () => {
    vi.mocked(exportAccountData).mockRejectedValue({ response: { status: 404 } })
    await mountModal()

    button('Télécharger')!.click()
    await flushPromises()

    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain(
      "Ce compte n'existe plus"
    )
  })

  it('closes on « Annuler » without exporting anything', async () => {
    const wrapper = await mountModal()

    button('Annuler')!.click()
    await flushPromises()

    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(exportAccountData).not.toHaveBeenCalled()
  })
})
