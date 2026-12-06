import type { AdminUser } from '@/services/AdminService'

// Annonce aux praticiens (onglet Annonces de l'administration) : rien n'est envoyé par le serveur,
// l'admin ouvre le message dans sa propre messagerie (lien mailto, destinataires en Cci).

export interface Announcement {
  subject: string
  body: string
}

export interface Recipient {
  id: number
  name: string
  email: string
}

// Au-delà, certains logiciels de mail tronquent ou refusent le lien : on passe en mode copie
export const MAILTO_MAX_LENGTH = 1800

// Brouillon gardé dans le localStorage de l'appareil
export const ANNOUNCEMENT_DRAFT_KEY = 'admin-announcement-draft'

// Comptes actifs (non suspendus), sauf celui de l'admin connecté, une seule fois par adresse,
// triés par nom
export function announcementRecipients(
  users: AdminUser[],
  currentUserId: number | null | undefined
): Recipient[] {
  const seen = new Set<string>()
  return users
    .filter((user) => user.active && user.id !== currentUserId)
    .map((user) => ({ id: user.id, name: user.name, email: (user.email ?? '').trim() }))
    .filter((recipient) => {
      const key = recipient.email.toLowerCase()
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))
}

// Modèle de départ : annonce d'une modification des CGU, entre crochets ce qui reste à compléter
export function announcementTemplate(termsUrl: string): Announcement {
  return {
    subject: "Modification des conditions générales d'utilisation de Pedimed",
    body: [
      'Bonjour,',
      '',
      "Les conditions générales d'utilisation de Pedimed ont été mises à jour. Les modifications " +
        'entrent en vigueur le [date].',
      '',
      'Points modifiés :',
      '- [point modifié]',
      '- [point modifié]',
      '',
      `La version complète est disponible ici : ${termsUrl}`,
      '',
      "Pour toute question, il suffit de répondre à ce message. Si vous n'acceptez pas ces " +
        'modifications, vous pouvez résilier votre compte en me contactant.',
      '',
      'Bien à vous,',
      'Joachim Lejeune',
      'Pedimed'
    ].join('\n')
  }
}

// Texte encore entre crochets, par exemple « [date] » du modèle
export function hasPlaceholders(text: string): boolean {
  return /\[[^\]\n]*\]/.test(text)
}

// « @ » reste lisible : tous les logiciels de mail l'acceptent tel quel dans un lien mailto
function encodeAddress(email: string) {
  return encodeURIComponent(email).replace(/%40/g, '@')
}

// Lien mailto (RFC 6068) : message adressé à l'admin lui-même, praticiens en Cci (aucun ne voit
// l'adresse des autres), objet et texte encodés, retours à la ligne en CRLF
export function buildAnnouncementMailto(
  to: string,
  bcc: string[],
  subject: string,
  body: string
): string {
  const params = [
    ...(bcc.length ? [`bcc=${bcc.map(encodeAddress).join(',')}`] : []),
    `subject=${encodeURIComponent(subject)}`,
    `body=${encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))}`
  ]
  return `mailto:${encodeAddress(to)}?${params.join('&')}`
}

// Brouillon relu du localStorage : ignoré s'il n'a pas la bonne forme
export function parseDraft(value: unknown): Announcement | null {
  if (typeof value !== 'object' || value === null) return null
  const { subject, body } = value as Record<string, unknown>
  return typeof subject === 'string' && typeof body === 'string' ? { subject, body } : null
}
