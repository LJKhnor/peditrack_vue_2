import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import HomeView from '../HomeView.vue'
import { getAccount, type Account } from '@/services/AccountService'
import AuthService from '@/services/AuthService'

vi.mock('@/services/AccountService', () => ({ getAccount: vi.fn() }))
vi.mock('@/services/AuthService', () => ({
  default: { getCurrentUser: vi.fn(), getCurrentUserId: vi.fn() }
}))

const account = (overrides: Partial<Account>): Account => ({
  id: 3,
  name: 'demo1',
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
  pointY: null,
  ...overrides
})

async function mountHome() {
  const wrapper = mount(HomeView, { global: { stubs: { TheWelcome: true } } })
  await flushPromises()
  return wrapper
}

describe('HomeView renewal notice', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0))
    vi.mocked(getAccount).mockReset()
    vi.mocked(AuthService.getCurrentUser).mockReturnValue({ id: 3, username: 'demo1' })
    vi.mocked(AuthService.getCurrentUserId).mockReturnValue(3)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('warns when the subscription ends within 7 days', async () => {
    vi.mocked(getAccount).mockResolvedValue(
      account({ paidUntil: '2026-12-09', accessEndsOn: '2026-12-16', subscriptionStatus: 'ACTIVE' })
    )
    const wrapper = await mountHome()

    expect(getAccount).toHaveBeenCalledWith(3)
    expect(wrapper.find('.home-renewal').text()).toContain(
      'Votre abonnement arrive à échéance le 09/12/2026 (dans 5 jours)'
    )
  })

  it('shows the end of access during the grace period', async () => {
    vi.mocked(getAccount).mockResolvedValue(
      account({ paidUntil: '2026-12-01', accessEndsOn: '2026-12-08', subscriptionStatus: 'GRACE' })
    )
    const wrapper = await mountHome()

    const text = wrapper.find('.home-renewal').text()
    expect(text).toContain('Votre abonnement a expiré le 01/12/2026')
    expect(text).toContain("jusqu'au 08/12/2026 inclus")
  })

  it('shows nothing when the subscription ends in more than 7 days', async () => {
    vi.mocked(getAccount).mockResolvedValue(
      account({ paidUntil: '2026-12-14', accessEndsOn: '2026-12-21', subscriptionStatus: 'ACTIVE' })
    )
    const wrapper = await mountHome()
    expect(wrapper.find('.home-renewal').exists()).toBe(false)
  })

  it('shows nothing and does not fail when the account cannot be read', async () => {
    vi.mocked(getAccount).mockRejectedValue(new Error('Network Error'))
    const wrapper = await mountHome()
    expect(wrapper.find('.home-renewal').exists()).toBe(false)
  })

  it('does not ask for the account of a visitor', async () => {
    vi.mocked(AuthService.getCurrentUser).mockReturnValue(null)
    vi.mocked(AuthService.getCurrentUserId).mockReturnValue(undefined)
    const wrapper = await mountHome()

    expect(getAccount).not.toHaveBeenCalled()
    expect(wrapper.find('.home-renewal').exists()).toBe(false)
  })
})
