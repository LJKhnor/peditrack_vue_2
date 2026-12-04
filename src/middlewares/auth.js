// Contenu (payload) du JWT stocké par StorageService, ou null s'il est absent ou illisible.
// La signature n'est pas vérifiée ici : c'est le back qui fait foi, ces lectures ne servent qu'à
// l'affichage et à la navigation.
function tokenPayload() {
  const token = localStorage.getItem('token')
  if (!token) return null
  try {
    return JSON.parse(atob(token.split('.')[1]))
  } catch (e) {
    return null
  }
}

export function isAuthenticated() {
  const payload = tokenPayload()
  if (!payload) return false
  return !(payload.exp * 1000 < Date.now())
}

// Le back met les rôles dans le token (claim « roles », autorités brutes USER / ADMIN). Un compte
// promu ADMIN ne le devient donc ici qu'après une nouvelle connexion.
export function isAdmin() {
  if (!isAuthenticated()) return false
  const roles = tokenPayload().roles
  return Array.isArray(roles) && roles.includes('ADMIN')
}

// Redirection imposée par les métadonnées d'une route (requiresAuth, requiresAdmin), ou null
export function routeRedirect(meta) {
  if (meta.requiresAuth && !isAuthenticated()) return '/login'
  if (meta.requiresAdmin && !isAdmin()) return '/'
  return null
}
