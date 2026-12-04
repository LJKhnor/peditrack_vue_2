import { errorStatus, fieldErrors } from '@/services/apiError'

// Règles et messages communs à la création d'un compte : inscription publique (RegisterView,
// avec clé) et création par l'admin (CreateAccountModal, sans clé). Les règles sont vérifiées
// par le back (400 avec `errors` par champ) ; on traduit ici ses réponses.

// Messages des champs refusés par la validation du backend (400 avec `errors`)
export const ACCOUNT_FIELD_MESSAGES: Record<string, string> = {
  username: "Le nom d'utilisateur est obligatoire.",
  mail: "L'adresse email est invalide.",
  password:
    'Le mot de passe doit contenir au moins 8 caractères, dont une majuscule, une minuscule, ' +
    'un chiffre et un caractère spécial (@#$%^&+=!*()_-).',
  registrationKey: "La clé d'activation est obligatoire."
}

// Message d'une création de compte refusée. Les erreurs sont des ProblemDetail dont le `detail`
// est en anglais : on traduit le statut. `badRequestMessage` : 400 sans erreur de champ (clé
// d'activation refusée à l'inscription, date illisible à la création par l'admin).
export function accountErrorMessage(error: unknown, badRequestMessage: string): string {
  const status = errorStatus(error)
  if (status === undefined) return 'Impossible de contacter le serveur. Vérifiez votre connexion.'

  if (status === 409) return "Ce nom d'utilisateur ou cette adresse email est déjà utilisé."
  if (status === 400) {
    const fields = Object.keys(fieldErrors(error))
    if (fields.length > 0) {
      return fields
        .map((field) => ACCOUNT_FIELD_MESSAGES[field] ?? 'Les informations saisies sont invalides.')
        .join(' ')
    }
    return badRequestMessage
  }
  return 'Une erreur est survenue. Veuillez réessayer.'
}
