import axios from 'axios'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

apiClient.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers['Authorization'] = 'Bearer ' + JSON.parse(token)
    }
  } catch {
    localStorage.removeItem('token')
  }
  return config
})

// Requêtes dont le 401 est une réponse attendue (identifiants refusés), pas une session expirée
const PUBLIC_URLS = ['/auth/signin', '/users/register']

// Token expiré ou invalide : on vide la session et on renvoie vers la connexion. Le routeur est
// importé à la demande (il charge les vues, qui importent ce fichier).
apiClient.interceptors.response.use(undefined, async (error) => {
  const url: string = error?.config?.url ?? ''
  if (error?.response?.status === 401 && !PUBLIC_URLS.some((path) => url.startsWith(path))) {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    const { default: router } = await import('./router')
    if (router.currentRoute.value.path !== '/login') await router.push('/login')
  }
  return Promise.reject(error)
})

export default apiClient
