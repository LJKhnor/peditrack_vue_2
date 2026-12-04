import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest'
import apiClient from '../axios'
import router from '../router'

// Le vrai routeur charge toutes les vues : l'intercepteur 401 n'utilise que push et currentRoute
vi.mock('../router', () => ({
  default: { push: vi.fn(), currentRoute: { value: { path: '/data' } } }
}))

describe('apiClient request interceptor', () => {
  let savedAdapter: any
  let capturedConfig: any

  beforeAll(() => {
    savedAdapter = apiClient.defaults.adapter
    apiClient.defaults.adapter = async (config: any) => {
      capturedConfig = config
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config, request: {} }
    }
  })

  afterAll(() => {
    apiClient.defaults.adapter = savedAdapter
  })

  beforeEach(() => {
    localStorage.clear()
    capturedConfig = null
  })

  it('adds an Authorization header when a token is stored', async () => {
    localStorage.setItem('token', JSON.stringify('my-jwt-token'))
    await apiClient.get('/test')
    expect(capturedConfig.headers['Authorization']).toBe('Bearer my-jwt-token')
  })

  it('does not add an Authorization header when no token is stored', async () => {
    await apiClient.get('/test')
    expect(capturedConfig.headers['Authorization']).toBeUndefined()
  })

  it('removes the corrupted token from localStorage and does not crash', async () => {
    localStorage.setItem('token', '{{{not-valid-json')
    await apiClient.get('/test')
    expect(localStorage.getItem('token')).toBeNull()
    expect(capturedConfig.headers['Authorization']).toBeUndefined()
  })
})

describe('apiClient 401 response interceptor', () => {
  let savedAdapter: any

  beforeAll(() => {
    savedAdapter = apiClient.defaults.adapter
    // l'adaptateur rejette comme axios le fait pour un statut hors 2xx
    apiClient.defaults.adapter = async (config: any) => {
      const status = Number(config.headers['X-Test-Status'] ?? 200)
      if (status >= 400) throw { config, response: { status, data: { status } } }
      return { data: {}, status, statusText: 'OK', headers: {}, config, request: {} }
    }
  })

  afterAll(() => {
    apiClient.defaults.adapter = savedAdapter
  })

  beforeEach(() => {
    vi.mocked(router.push).mockReset()
    router.currentRoute.value.path = '/data'
    localStorage.setItem('token', JSON.stringify('expired-jwt'))
    localStorage.setItem('user', JSON.stringify({ id: 1, username: 'valeriane' }))
  })

  const call = (url: string, status: number, method: 'get' | 'post' = 'get') =>
    apiClient.request({ url, method, headers: { 'X-Test-Status': String(status) } })

  it('clears the session and goes to the login page on a 401', async () => {
    await expect(call('/patients/summary', 401)).rejects.toMatchObject({
      response: { status: 401 }
    })
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('user')).toBeNull()
    expect(router.push).toHaveBeenCalledWith('/login')
  })

  it('does not navigate again when already on the login page', async () => {
    router.currentRoute.value.path = '/login'
    await expect(call('/patients', 401)).rejects.toBeTruthy()
    expect(router.push).not.toHaveBeenCalled()
  })

  it('leaves a refused login or registration to its view', async () => {
    await expect(call('/auth/signin', 401, 'post')).rejects.toBeTruthy()
    await expect(call('/users/register', 401, 'post')).rejects.toBeTruthy()
    expect(localStorage.getItem('token')).not.toBeNull()
    expect(router.push).not.toHaveBeenCalled()
  })

  it('keeps the session on other errors', async () => {
    await expect(call('/users/all', 403)).rejects.toBeTruthy()
    expect(localStorage.getItem('token')).not.toBeNull()
    expect(router.push).not.toHaveBeenCalled()
  })
})
