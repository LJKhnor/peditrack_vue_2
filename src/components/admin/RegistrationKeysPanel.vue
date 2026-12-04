<template>
  <div class="keys">
    <form class="generate" @submit.prevent="generate">
      <div class="generate-field">
        <label for="key-count">Nombre de clés</label>
        <input
          id="key-count"
          v-model.number="count"
          type="number"
          min="1"
          :max="MAX_KEY_COUNT"
          required
        />
      </div>
      <div class="generate-field">
        <label for="key-validity">Validité (jours)</label>
        <input
          id="key-validity"
          v-model.number="validityDays"
          type="number"
          min="1"
          :max="MAX_KEY_VALIDITY_DAYS"
          required
        />
      </div>
      <button type="submit" class="btn" :disabled="generating">
        {{ generating ? 'Génération…' : 'Générer' }}
      </button>
      <span v-if="validUntil" class="generate-hint">
        valables jusqu'au {{ formatDate(validUntil) }}
      </span>
    </form>

    <p v-if="generateError" class="admin-error" role="alert">{{ generateError }}</p>
    <p v-else-if="newKeys.size" class="generate-done" role="status">
      {{
        newKeys.size === 1
          ? '1 clé générée, marquée « Nouvelle » ci-dessous.'
          : `${newKeys.size} clés générées, marquées « Nouvelle » ci-dessous.`
      }}
    </p>

    <p v-if="loading" class="admin-status">Chargement des clés…</p>
    <p v-else-if="loadError" class="admin-status admin-error" role="alert">{{ loadError }}</p>
    <template v-else>
      <div class="keys-toolbar">
        <SegmentedControl v-model="filter" :options="filterOptions" label="Clés affichées" />
      </div>

      <p v-if="visibleKeys.length === 0" class="admin-status">
        {{ filter === 'disponibles' ? 'Aucune clé disponible.' : 'Aucune clé.' }}
      </p>
      <div v-else class="table-wrapper">
        <table class="admin-table">
          <thead>
            <tr>
              <th scope="col">Clé</th>
              <th scope="col">Statut</th>
              <th scope="col">Créée le</th>
              <th scope="col"><span class="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="key in visibleKeys"
              :key="key.id"
              :data-key-id="key.id"
              :class="{ 'row-new': newKeys.has(key.key) }"
            >
              <td>
                <code class="key-value">{{ key.key }}</code>
                <span v-if="newKeys.has(key.key)" class="status-badge status-new">Nouvelle</span>
              </td>
              <td>
                <div class="key-status">
                  <span class="status-badge" :class="STATUS_CLASSES[key.status]">
                    {{ KEY_STATUS_LABELS[key.status] }}
                  </span>
                  <span class="key-detail">{{ keyDetail(key) }}</span>
                </div>
              </td>
              <td class="key-created">{{ formatDate(key.createdAt) }}</td>
              <td class="actions-cell">
                <!-- seule une clé disponible se copie (pour l'envoyer) ou se révoque -->
                <template v-if="key.status === 'AVAILABLE'">
                  <button type="button" class="row-btn" @click="copy(key)">
                    {{ copiedId === key.id ? 'Copiée' : 'Copier' }}
                  </button>
                  <button type="button" class="row-btn row-btn-danger" @click="askRevoke(key)">
                    Révoquer
                  </button>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="copyError" class="admin-error" role="alert">{{ copyError }}</p>
      <!-- annonce la copie aux lecteurs d'écran (le bouton change aussi de texte) -->
      <p class="visually-hidden" aria-live="polite">{{ copiedId !== null ? 'Clé copiée' : '' }}</p>
    </template>

    <BaseModal v-if="revokeTarget" title="Révoquer la clé" @close="closeRevoke">
      <p v-if="revokeError" class="admin-error modal-error" role="alert">{{ revokeError }}</p>
      <p>
        Révoquer la clé <code class="key-value">{{ revokeTarget.key }}</code> ? Elle ne permettra
        plus de créer un compte. La révocation est définitive : il faudra générer une nouvelle clé
        si besoin.
      </p>
      <template #footer>
        <button type="button" class="row-btn" :disabled="revoking" @click="closeRevoke">
          Annuler
        </button>
        <button
          type="button"
          class="btn btn-danger"
          :disabled="revoking"
          @click="confirmRevoke(revokeTarget)"
        >
          {{ revoking ? 'Révocation…' : 'Révoquer' }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import {
  generateKeys,
  getKeys,
  revokeKey,
  type RegistrationKey,
  type RegistrationKeyStatus
} from '@/services/AdminService'
import { errorStatus } from '@/services/apiError'
import { formatDate } from '@/utils/patient'
import {
  KEY_STATUS_LABELS,
  MAX_KEY_COUNT,
  MAX_KEY_VALIDITY_DAYS,
  keyDetail,
  keysValidUntil
} from '@/utils/registrationKeys'
import BaseModal from '@/components/patients/BaseModal.vue'
import SegmentedControl from '@/components/stats/SegmentedControl.vue'

// Onglet visible : les clés ne sont chargées qu'à sa première ouverture
const props = defineProps<{ active: boolean }>()

const STATUS_CLASSES: Record<RegistrationKeyStatus, string> = {
  AVAILABLE: 'status-ok',
  USED: 'status-used',
  EXPIRED: 'status-warn',
  REVOKED: 'status-off'
}

const keys = ref<RegistrationKey[]>([])
const loading = ref(false)
const loaded = ref(false)
const loadError = ref('')

// Le message de chargement ne remplace la liste qu'au premier chargement (pas après une génération)
async function load() {
  if (!loaded.value) loading.value = true
  loadError.value = ''
  try {
    keys.value = await getKeys()
    loaded.value = true
  } catch {
    loadError.value = 'Impossible de charger les clés. Réessayez dans quelques instants.'
  } finally {
    loading.value = false
  }
}

watch(
  () => props.active,
  (active) => {
    if (active && !loaded.value && !loading.value) load()
  },
  { immediate: true }
)

// Filtre : toutes les clés, ou seulement celles qui peuvent encore servir
type Filter = 'toutes' | 'disponibles'
const filter = ref<Filter>('toutes')
const availableKeys = computed(() => keys.value.filter((key) => key.status === 'AVAILABLE'))
const filterOptions = computed<{ value: Filter; label: string }[]>(() => [
  { value: 'toutes', label: `Toutes (${keys.value.length})` },
  { value: 'disponibles', label: `Disponibles (${availableKeys.value.length})` }
])
const visibleKeys = computed(() =>
  filter.value === 'disponibles' ? availableKeys.value : keys.value
)

// Génération
const count = ref<number | ''>(1)
const validityDays = ref<number | ''>(30)
const generating = ref(false)
const generateError = ref('')
// Valeurs des clés de la dernière génération, signalées « Nouvelle » dans la liste
const newKeys = ref(new Set<string>())

const validUntil = computed(() => {
  const days = validityDays.value
  return typeof days === 'number' && days >= 1 && days <= MAX_KEY_VALIDITY_DAYS
    ? keysValidUntil(days)
    : null
})

async function generate() {
  if (typeof count.value !== 'number' || typeof validityDays.value !== 'number') return
  generating.value = true
  generateError.value = ''
  try {
    const generated = await generateKeys(count.value, validityDays.value)
    newKeys.value = new Set(generated)
    await load()
  } catch (e) {
    generateError.value =
      errorStatus(e) === 400
        ? `Choisissez entre 1 et ${MAX_KEY_COUNT} clés, valables de 1 à ${MAX_KEY_VALIDITY_DAYS} jours.`
        : 'La génération a échoué. Réessayez dans quelques instants.'
  } finally {
    generating.value = false
  }
}

// Copie dans le presse-papiers, confirmée sur le bouton pendant 2 secondes
const copiedId = ref<number | null>(null)
const copyError = ref('')
let copyTimer: ReturnType<typeof setTimeout> | undefined

async function copy(key: RegistrationKey) {
  copyError.value = ''
  try {
    await navigator.clipboard.writeText(key.key)
    copiedId.value = key.id
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (copiedId.value = null), 2000)
  } catch {
    copiedId.value = null
    copyError.value = 'La copie a échoué : sélectionnez la clé et copiez-la à la main.'
  }
}

onUnmounted(() => clearTimeout(copyTimer))

// Révocation, après confirmation
const revokeTarget = ref<RegistrationKey | null>(null)
const revoking = ref(false)
const revokeError = ref('')

function askRevoke(key: RegistrationKey) {
  revokeError.value = ''
  revokeTarget.value = key
}

function closeRevoke() {
  if (revoking.value) return
  revokeTarget.value = null
}

async function confirmRevoke(key: RegistrationKey) {
  revoking.value = true
  revokeError.value = ''
  try {
    const updated = await revokeKey(key.id)
    keys.value = keys.value.map((k) => (k.id === updated.id ? updated : k))
    revoking.value = false
    revokeTarget.value = null
  } catch (e) {
    revoking.value = false
    const status = errorStatus(e)
    if (status === 400 || status === 404) {
      revokeError.value =
        status === 400
          ? "Cette clé vient d'être utilisée : elle ne peut plus être révoquée."
          : "Cette clé n'existe plus."
      // la liste n'est plus à jour : la relire pour montrer le vrai statut
      load()
    } else {
      revokeError.value = 'La révocation a échoué. Réessayez dans quelques instants.'
    }
  }
}
</script>

<!-- tableau, boutons et badges partagés avec les onglets de l'administration -->
<style scoped src="./admin-shared.css"></style>

<style scoped>
.keys {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.generate {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem 1rem;
  padding: 1rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
}

.generate-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.875rem;
}

.generate-field label {
  color: var(--color-text);
  font-weight: 500;
}

.generate-field input {
  width: 8rem;
  padding: 0.35rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
}

.generate-hint {
  align-self: center;
  font-size: 0.875rem;
  color: var(--color-text-secondary);
}

.generate-done {
  color: var(--color-text);
}

.keys-toolbar {
  display: flex;
  justify-content: flex-start;
}

.key-value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875rem;
  letter-spacing: 0.02em;
  white-space: nowrap;
  /* un clic sélectionne toute la clé (copie à la main si le presse-papiers est refusé) */
  user-select: all;
}

td .status-new {
  margin-left: 0.5rem;
}

.key-status {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
}

.key-detail {
  font-size: 0.8125rem;
  color: var(--color-text-secondary);
}

.key-created {
  white-space: nowrap;
}

.row-new td {
  background: var(--color-theme-light);
}

.status-used {
  background: var(--color-background-mute);
  border-color: var(--color-border);
}

.status-new {
  background: var(--color-theme-light);
  border-color: var(--color-theme);
}
</style>
