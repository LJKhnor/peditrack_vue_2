import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import Login from '../Login.vue'
import AuthService from '@/services/AuthService'

vi.mock('@/services/AuthService', () => ({ default: { login: vi.fn() } }))

async function loginRefusedWith(response: { status: number; data?: object } | undefined) {
  vi.mocked(AuthService.login).mockRejectedValue({ message: 'refused', response })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/login', component: Login }]
  })
  await router.push('/login')
  const wrapper = mount(Login, { global: { plugins: [router] } })
  await wrapper.find('input[type="submit"]').trigger('click')
  await flushPromises()
  return wrapper.find('#error').text()
}

describe('Login', () => {
  beforeEach(() => {
    vi.mocked(AuthService.login).mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('says the account is suspended on a 403 ACCOUNT_DISABLED', async () => {
    const message = await loginRefusedWith({
      status: 403,
      data: { status: 403, code: 'ACCOUNT_DISABLED' }
    })
    expect(message).toContain('Votre compte est suspendu')
  })

  it('says the subscription has expired on a 403 SUBSCRIPTION_EXPIRED', async () => {
    const message = await loginRefusedWith({
      status: 403,
      data: { status: 403, code: 'SUBSCRIPTION_EXPIRED' }
    })
    expect(message).toContain('Votre abonnement a expiré')
  })

  it('says the credentials are wrong on a 401, whatever the account status', async () => {
    const message = await loginRefusedWith({ status: 401, data: { status: 401 } })
    expect(message).toBe("Nom d'utilisateur ou mot de passe incorrect.")
  })

  it('shows a generic message on a 403 without the code', async () => {
    const message = await loginRefusedWith({ status: 403, data: { status: 403 } })
    expect(message).toBe('Une erreur est survenue. Veuillez réessayer.')
  })

  it('says the server cannot be reached when there is no response', async () => {
    const message = await loginRefusedWith(undefined)
    expect(message).toContain('Impossible de contacter le serveur')
  })
})
