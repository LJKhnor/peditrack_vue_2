import { describe, it, expect } from 'vitest'
import {
  announcementRecipients,
  announcementTemplate,
  buildAnnouncementMailto,
  hasPlaceholders,
  parseDraft
} from '../announcement'
import type { AdminUser } from '@/services/AdminService'

const account = (overrides: Partial<AdminUser>): AdminUser => ({
  id: 0,
  name: '',
  email: '',
  street: null,
  postalCode: null,
  city: null,
  active: true,
  role: 'USER',
  paidUntil: null,
  accessEndsOn: null,
  subscriptionStatus: 'UNLIMITED',
  pointX: null,
  pointY: null,
  ...overrides
})

describe('announcementRecipients', () => {
  it('keeps the active accounts only, without the current one, sorted by name', () => {
    const users = [
      account({ id: 1, name: 'Admin', email: 'admin@exemple.be', role: 'ADMIN' }),
      account({ id: 2, name: 'zoé', email: 'zoe@exemple.be' }),
      account({ id: 3, name: 'demo2', email: 'demo2@exemple.be', active: false }),
      account({ id: 4, name: 'Émile', email: 'emile@exemple.be' })
    ]
    expect(announcementRecipients(users, 1)).toEqual([
      { id: 4, name: 'Émile', email: 'emile@exemple.be' },
      { id: 2, name: 'zoé', email: 'zoe@exemple.be' }
    ])
  })

  it('keeps an other administrator, and every account when nobody is connected', () => {
    const users = [
      account({ id: 1, name: 'a', email: 'a@exemple.be', role: 'ADMIN' }),
      account({ id: 2, name: 'b', email: 'b@exemple.be', role: 'ADMIN' })
    ]
    expect(announcementRecipients(users, 2).map((r) => r.id)).toEqual([1])
    expect(announcementRecipients(users, undefined).map((r) => r.id)).toEqual([1, 2])
  })

  it('drops empty addresses and repeated ones, ignoring case and spaces', () => {
    const users = [
      account({ id: 2, name: 'a', email: ' Cabinet@Exemple.be ' }),
      account({ id: 3, name: 'b', email: 'cabinet@exemple.be' }),
      account({ id: 4, name: 'c', email: '' })
    ]
    expect(announcementRecipients(users, 1)).toEqual([
      { id: 2, name: 'a', email: 'Cabinet@Exemple.be' }
    ])
  })
})

describe('buildAnnouncementMailto', () => {
  it('addresses the message to the sender, with the recipients in Bcc', () => {
    expect(
      buildAnnouncementMailto('moi@exemple.be', ['a@exemple.be', 'b@exemple.be'], 'Objet', 'Texte')
    ).toBe('mailto:moi@exemple.be?bcc=a@exemple.be,b@exemple.be&subject=Objet&body=Texte')
  })

  it('encodes accents, reserved characters and line breaks (CRLF)', () => {
    const href = buildAnnouncementMailto(
      'moi@exemple.be',
      ['a+cabinet@exemple.be'],
      "Modification des CGU & tarifs d'été",
      'Bonjour,\n\nÀ partir du 1er janvier : 35 € / mois ?\r\nMerci'
    )
    const query = href.slice(href.indexOf('?') + 1)
    expect(query).toContain('bcc=a%2Bcabinet@exemple.be')
    expect(query).not.toMatch(/[ \n\r]/)

    // aucun « + » brut (encodé en %2B) : URLSearchParams ne le prendra pas pour une espace
    expect(query).not.toContain('+')
    const params = new URLSearchParams(query)
    expect(params.get('subject')).toBe("Modification des CGU & tarifs d'été")
    expect(params.get('body')).toBe(
      'Bonjour,\r\n\r\nÀ partir du 1er janvier : 35 € / mois ?\r\nMerci'
    )
    expect(query).toContain('Bonjour%2C%0D%0A%0D%0A%C3%80')
  })

  it('leaves out the Bcc field when there is no recipient', () => {
    expect(buildAnnouncementMailto('moi@exemple.be', [], 'Objet', 'Texte')).toBe(
      'mailto:moi@exemple.be?subject=Objet&body=Texte'
    )
  })
})

describe('announcementTemplate', () => {
  it('announces a change of the terms, with the link and the parts to fill in', () => {
    const template = announcementTemplate('https://pedimed.be/term_and_condition')
    expect(template.subject).toBe("Modification des conditions générales d'utilisation de Pedimed")
    expect(template.body).toContain('https://pedimed.be/term_and_condition')
    expect(template.body).toContain('[date]')
    expect(hasPlaceholders(template.body)).toBe(true)
  })
})

describe('hasPlaceholders', () => {
  it('finds a text between brackets on one line', () => {
    expect(hasPlaceholders('entrent en vigueur le [date].')).toBe(true)
    expect(hasPlaceholders('entrent en vigueur le 1er janvier.')).toBe(false)
    expect(hasPlaceholders('crochet [ ouvert\npuis ] fermé')).toBe(false)
  })
})

describe('parseDraft', () => {
  it('keeps a saved subject and message, and ignores anything else', () => {
    expect(parseDraft({ subject: 'Objet', body: 'Texte' })).toEqual({
      subject: 'Objet',
      body: 'Texte'
    })
    expect(parseDraft(null)).toBeNull()
    expect(parseDraft('texte')).toBeNull()
    expect(parseDraft({ subject: 'Objet' })).toBeNull()
  })
})
