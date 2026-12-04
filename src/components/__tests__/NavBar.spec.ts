import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { nextTick } from 'vue'
import router from '@/router'
import NavBar from '../NavBar.vue'

// Le vrai routeur charge toutes les vues : inutile ici. currentRoute est réactif : NavBar relit
// la session à chaque navigation
vi.mock('@/router', async () => {
  const { ref } = await import('vue')
  return { default: { push: vi.fn(), currentRoute: ref({ fullPath: '/' }) } }
})

function makeJwt(payload: object): string {
  return `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify(payload))}.testsig`
}

function logInWith(roles: string[]) {
  const exp = Math.floor(Date.now() / 1000) + 3600
  localStorage.setItem('token', JSON.stringify(makeJwt({ exp, roles })))
  localStorage.setItem('user', JSON.stringify({ id: 1, username: 'valeriane' }))
}

const mountNavBar = () =>
  mount(NavBar, {
    props: { msg: 'Pedimed pro' },
    global: { stubs: { RouterLink: RouterLinkStub } }
  })

const linkTargets = (wrapper: ReturnType<typeof mountNavBar>) =>
  wrapper.findAllComponents(RouterLinkStub).map((link) => link.props('to'))

describe('NavBar', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('shows the administration link to an ADMIN', () => {
    logInWith(['ADMIN'])
    const wrapper = mountNavBar()
    expect(linkTargets(wrapper)).toContain('/admin')
    expect(wrapper.text()).toContain('Administration')
  })

  it('hides the administration link from a USER', () => {
    logInWith(['USER'])
    const wrapper = mountNavBar()
    expect(linkTargets(wrapper)).toContain('/stats')
    expect(linkTargets(wrapper)).not.toContain('/admin')
  })

  it('shows only the login and register links to a visitor', () => {
    const wrapper = mountNavBar()
    expect(linkTargets(wrapper)).toEqual(['/login', '/register'])
  })

  it('switches to the visitor links when the session is cleared, at the next navigation', async () => {
    logInWith(['ADMIN'])
    const wrapper = mountNavBar()

    // session expirée (intercepteur 401 de src/axios.ts) puis redirection vers /login
    localStorage.clear()
    ;(router.currentRoute as unknown as { value: { fullPath: string } }).value = {
      fullPath: '/login'
    }
    await nextTick()

    expect(linkTargets(wrapper)).toEqual(['/login', '/register'])
  })
})
