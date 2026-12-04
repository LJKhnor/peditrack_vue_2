export module '../middlewares/auth.js' {
  export function isAuthenticated(): boolean
  export function isAdmin(): boolean
  export function routeRedirect(meta: {
    requiresAuth?: unknown
    requiresAdmin?: unknown
  }): string | null
}
