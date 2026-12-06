<template>
  <div class="announce">
    <p class="announce-intro">
      Rédigez le message, puis ouvrez-le dans votre messagerie : Pedimed n'envoie rien lui-même. Le
      message vous est adressé et les praticiens sont en copie cachée (Cci) : aucun ne voit
      l'adresse des autres.
    </p>

    <div class="announce-form">
      <div class="field">
        <label for="announce-subject">Objet</label>
        <input id="announce-subject" v-model="draft.subject" type="text" />
      </div>
      <div class="field">
        <label for="announce-body">Message</label>
        <textarea id="announce-body" v-model="draft.body" rows="16"></textarea>
      </div>
      <div class="form-footer">
        <p class="announce-hint">
          Brouillon enregistré sur cet appareil.
          <span v-if="incomplete" class="announce-todo">
            Il reste des passages entre crochets à compléter.
          </span>
        </p>
        <button type="button" class="row-btn" @click="resetting = true">Repartir du modèle</button>
      </div>
    </div>

    <section class="recipients" aria-labelledby="announce-recipients">
      <h2 id="announce-recipients">Destinataires</h2>
      <p v-if="recipients.length === 0" class="admin-status">
        Aucun destinataire : il n'y a pas d'autre compte actif.
      </p>
      <details v-else>
        <summary>
          {{ recipientCountLabel }} : les comptes actifs (non suspendus), le vôtre exclu
        </summary>
        <ul class="recipient-list">
          <li v-for="recipient in recipients" :key="recipient.id">
            <span class="recipient-name">{{ recipient.name }}</span>
            <span class="recipient-email">{{ recipient.email }}</span>
          </li>
        </ul>
      </details>
    </section>

    <div class="send">
      <template v-if="!canSend">
        <button type="button" class="btn" disabled>Ouvrir dans ma messagerie</button>
        <p class="admin-status">
          {{
            recipients.length === 0
              ? 'Aucun destinataire.'
              : "Complétez l'objet et le message pour pouvoir l'ouvrir."
          }}
        </p>
      </template>

      <a v-else-if="!tooLong" class="btn" :href="mailtoHref">Ouvrir dans ma messagerie</a>

      <template v-else>
        <p class="announce-warning">
          Le message est trop long pour être ouvert directement dans votre messagerie ({{
            mailtoHref.length
          }}
          caractères pour {{ MAILTO_MAX_LENGTH }} au plus). Créez un message adressé à
          {{ EDITOR_EMAIL }}, puis collez-y les adresses en Cci, l'objet et le texte :
        </p>
        <div class="copy-buttons">
          <button type="button" class="row-btn" @click="copy('addresses')">
            {{ copied === 'addresses' ? 'Adresses copiées' : 'Copier les adresses (Cci)' }}
          </button>
          <button type="button" class="row-btn" @click="copy('subject')">
            {{ copied === 'subject' ? 'Objet copié' : "Copier l'objet" }}
          </button>
          <button type="button" class="row-btn" @click="copy('body')">
            {{ copied === 'body' ? 'Message copié' : 'Copier le message' }}
          </button>
        </div>
        <p v-if="copyError" class="admin-error" role="alert">{{ copyError }}</p>
        <!-- annonce la copie aux lecteurs d'écran (le bouton change aussi de texte) -->
        <p class="visually-hidden" aria-live="polite">{{ copied ? 'Copié' : '' }}</p>
      </template>
    </div>

    <BaseModal v-if="resetting" title="Repartir du modèle" @close="resetting = false">
      <p>
        Remplacer l'objet et le message actuels par le modèle d'annonce d'une modification des CGU ?
        Le brouillon actuel sera perdu.
      </p>
      <template #footer>
        <button type="button" class="row-btn" @click="resetting = false">Annuler</button>
        <button type="button" class="btn" @click="resetDraft">Remplacer</button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import type { AdminUser } from '@/services/AdminService'
import StorageService from '@/services/StorageService'
import { EDITOR_EMAIL } from '@/constants/contact'
import {
  ANNOUNCEMENT_DRAFT_KEY,
  MAILTO_MAX_LENGTH,
  announcementRecipients,
  announcementTemplate,
  buildAnnouncementMailto,
  hasPlaceholders,
  parseDraft,
  type Announcement
} from '@/utils/announcement'
import BaseModal from '@/components/patients/BaseModal.vue'

const props = defineProps<{
  users: AdminUser[]
  currentUserId: number | null | undefined
}>()

// Lien absolu vers les CGU, cité dans le modèle
const termsUrl = new URL(`${import.meta.env.BASE_URL}term_and_condition`, window.location.origin)
  .href

function template(): Announcement {
  return announcementTemplate(termsUrl)
}

// Brouillon : relu au montage, enregistré à chaque modification
function savedDraft(): Announcement | null {
  try {
    return parseDraft(StorageService.getItem(ANNOUNCEMENT_DRAFT_KEY))
  } catch {
    return null
  }
}

const draft = reactive<Announcement>(savedDraft() ?? template())

watch(draft, () => StorageService.setItem(ANNOUNCEMENT_DRAFT_KEY, { ...draft }), { deep: true })

const resetting = ref(false)

function resetDraft() {
  Object.assign(draft, template())
  resetting.value = false
}

const incomplete = computed(() => hasPlaceholders(draft.subject) || hasPlaceholders(draft.body))

// Destinataires : suivent la liste des comptes (une suspension les retire aussitôt)
const recipients = computed(() => announcementRecipients(props.users, props.currentUserId))
const recipientCountLabel = computed(() =>
  recipients.value.length === 1 ? '1 destinataire' : `${recipients.value.length} destinataires`
)

const canSend = computed(
  () => recipients.value.length > 0 && draft.subject.trim() !== '' && draft.body.trim() !== ''
)

const mailtoHref = computed(() =>
  buildAnnouncementMailto(
    EDITOR_EMAIL,
    recipients.value.map((recipient) => recipient.email),
    draft.subject,
    draft.body
  )
)

const tooLong = computed(() => mailtoHref.value.length > MAILTO_MAX_LENGTH)

// Mode copie (lien trop long) : chaque partie dans le presse-papiers, confirmée pendant 2 secondes
type CopyPart = 'addresses' | 'subject' | 'body'
const copied = ref<CopyPart | null>(null)
const copyError = ref('')
let copyTimer: ReturnType<typeof setTimeout> | undefined

function copyText(part: CopyPart) {
  if (part === 'addresses') return recipients.value.map((recipient) => recipient.email).join(', ')
  return part === 'subject' ? draft.subject : draft.body
}

async function copy(part: CopyPart) {
  copyError.value = ''
  try {
    await navigator.clipboard.writeText(copyText(part))
    copied.value = part
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (copied.value = null), 2000)
  } catch {
    copied.value = null
    copyError.value = 'La copie a échoué : sélectionnez le texte et copiez-le à la main.'
  }
}

onUnmounted(() => clearTimeout(copyTimer))
</script>

<!-- boutons et messages partagés avec les onglets de l'administration -->
<style scoped src="./admin-shared.css"></style>

<style scoped>
.announce {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  max-width: 760px;
}

.announce-intro {
  color: var(--color-text-secondary);
  font-size: 0.9375rem;
}

.announce-form {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  padding: 1rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.875rem;
}

.field label {
  color: var(--color-text);
  font-weight: 500;
}

.field input,
.field textarea {
  width: 100%;
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
  line-height: 1.5;
}

.field textarea {
  resize: vertical;
}

.form-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}

.announce-hint {
  font-size: 0.8125rem;
  color: var(--color-text-secondary);
}

.announce-todo {
  color: var(--color-text);
  font-weight: 500;
}

.recipients h2 {
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-heading);
  margin-bottom: 0.375rem;
}

.recipients summary {
  cursor: pointer;
  font-size: 0.9375rem;
  color: var(--color-text);
}

.recipient-list {
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
  max-height: 16rem;
  overflow-y: auto;
}

.recipient-list li {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 1rem;
  padding: 0.5rem 0.875rem;
  font-size: 0.875rem;
}

.recipient-list li + li {
  border-top: 1px solid var(--color-border);
}

.recipient-name {
  font-weight: 600;
  color: var(--color-heading);
}

.recipient-email {
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.send {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

/* désactivé faute de destinataire ou de texte, pas en attente */
.send .btn:disabled {
  cursor: not-allowed;
}

.announce-warning {
  flex-basis: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid rgba(217, 119, 6, 0.5);
  border-radius: 8px;
  background: rgba(217, 119, 6, 0.12);
  color: var(--color-text);
  font-size: 0.875rem;
}

.copy-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
