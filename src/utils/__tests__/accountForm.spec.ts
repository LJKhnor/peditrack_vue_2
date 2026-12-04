import { describe, it, expect } from 'vitest'
import { accountErrorMessage } from '../accountForm'

const KEY_MESSAGE = "Clé d'activation invalide, déjà utilisée ou expirée."
const problem = (status: number, errors?: Record<string, string>) => ({
  response: { status, data: { status, detail: 'technical', ...(errors && { errors }) } }
})

describe('accountErrorMessage', () => {
  it('reports a server that cannot be reached', () => {
    expect(accountErrorMessage(new Error('Network Error'), KEY_MESSAGE)).toContain(
      'Impossible de contacter le serveur'
    )
  })

  it('reports a duplicate username or email', () => {
    expect(accountErrorMessage(problem(409), KEY_MESSAGE)).toBe(
      "Ce nom d'utilisateur ou cette adresse email est déjà utilisé."
    )
  })

  it('translates each refused field, in order', () => {
    expect(
      accountErrorMessage(problem(400, { mail: 'must be an email', password: 'weak' }), KEY_MESSAGE)
    ).toBe(
      "L'adresse email est invalide. Le mot de passe doit contenir au moins 8 caractères, dont " +
        'une majuscule, une minuscule, un chiffre et un caractère spécial (@#$%^&+=!*()_-).'
    )
  })

  it('has a generic message for an unknown field', () => {
    expect(accountErrorMessage(problem(400, { other: 'x' }), KEY_MESSAGE)).toBe(
      'Les informations saisies sont invalides.'
    )
  })

  it('uses the given message for a 400 without field errors', () => {
    expect(accountErrorMessage(problem(400), KEY_MESSAGE)).toBe(KEY_MESSAGE)
  })

  it('has a generic message for any other status, never the technical detail', () => {
    const message = accountErrorMessage(problem(500), KEY_MESSAGE)
    expect(message).toBe('Une erreur est survenue. Veuillez réessayer.')
  })
})
