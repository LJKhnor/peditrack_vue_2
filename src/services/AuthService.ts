import StorageService from './StorageService'
import apiClient from '../axios'
import { ref } from 'vue'

// const API_URL = 'http://localhost:8085/api/auth/'
const urlLogin = '/auth/signin'

class AuthService {
  isLogin = false
  login(form: any) {
    const user = {
      username: form.username,
      password: form.password,
      street: form.street,
      postalCode: form.postalCode,
      city: form.city
    }
    return apiClient
      .post(urlLogin, { username: user.username, password: user.password })
      .then((response: any) => {
        if (response.data.token) {
          const userId = response.data.id
          StorageService.setItem('token', response.data.token)

          // la position du domicile n'est plus gardée ici : la carte la lit sur le compte (B-011)
          StorageService.setItem('user', { id: userId, username: user.username })
        }
        return response.data
      })
  }

  logout() {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
  }

  getCurrentUser() {
    try {
      const user = localStorage.getItem('user')
      return user ? JSON.parse(user) : null
    } catch {
      localStorage.removeItem('user')
      return null
    }
  }
  getCurrentToken() {
    try {
      const token = localStorage.getItem('token')
      return token ? JSON.parse(token) : null
    } catch {
      localStorage.removeItem('token')
      return null
    }
  }
  isCurrentUserConnected() {
    return this.getCurrentToken() !== null
  }
  getCurrentUserId() {
    return this.getCurrentUser()?.id
  }
}

export default new AuthService()
