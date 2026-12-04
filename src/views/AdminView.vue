<template>
  <div class="admin">
    <h1>Administration</h1>

    <div class="admin-tabs" role="tablist" aria-label="Administration">
      <button
        v-for="(tab, index) in TABS"
        :id="`tab-${tab.value}`"
        :key="tab.value"
        :ref="(element) => (tabButtons[index] = element as HTMLButtonElement)"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.value"
        :aria-controls="`panel-${tab.value}`"
        :tabindex="activeTab === tab.value ? 0 : -1"
        :class="{ active: activeTab === tab.value }"
        @click="selectTab(tab.value)"
        @keydown="onTabKeydown($event, index)"
      >
        {{ tab.label }}
        <span v-if="tab.value === 'comptes' && !loading && !error" class="tab-count">
          {{ users.length }}
        </span>
      </button>
    </div>

    <!-- v-show : chaque onglet garde son état -->
    <div
      v-for="tab in TABS"
      v-show="activeTab === tab.value"
      :id="`panel-${tab.value}`"
      :key="tab.value"
      role="tabpanel"
      :aria-labelledby="`tab-${tab.value}`"
      tabindex="0"
      class="admin-panel"
    >
      <template v-if="tab.value === 'comptes'">
        <p v-if="loading" class="admin-status">Chargement des comptes…</p>
        <p v-else-if="error" class="admin-status admin-error" role="alert">{{ error }}</p>
        <p v-else-if="users.length === 0" class="admin-status">Aucun compte.</p>
        <div v-else class="table-wrapper">
          <table class="admin-table">
            <thead>
              <tr>
                <th scope="col">Compte</th>
                <th scope="col">Rôle</th>
                <th scope="col">Statut</th>
                <th scope="col"><span class="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in sortedUsers" :key="user.id" :data-user-id="user.id">
                <td>
                  <div class="account">
                    <span class="account-name">
                      {{ user.name }}
                      <span v-if="user.id === currentUserId" class="account-self">(vous)</span>
                    </span>
                    <span class="account-email">{{ user.email }}</span>
                  </div>
                </td>
                <td>{{ roleLabel(user.role) }}</td>
                <td>
                  <span class="status-badge" :class="user.active ? 'status-ok' : 'status-off'">
                    {{ user.active ? 'Actif' : 'Suspendu' }}
                  </span>
                </td>
                <td class="actions-cell">
                  <!-- pas d'action sur son propre compte : le back refuse de se suspendre soi-même -->
                  <button
                    v-if="user.id !== currentUserId"
                    type="button"
                    class="row-btn"
                    :class="{ 'row-btn-danger': user.active }"
                    @click="askToggle(user)"
                  >
                    {{ user.active ? 'Suspendre' : 'Réactiver' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <p v-else class="admin-status">À venir.</p>
    </div>

    <BaseModal
      v-if="toggleTarget"
      :title="toggleTarget.active ? 'Suspendre le compte' : 'Réactiver le compte'"
      @close="closeToggle"
    >
      <p v-if="toggleError" class="admin-error modal-error" role="alert">{{ toggleError }}</p>
      <p v-if="toggleTarget.active">
        Suspendre <strong>{{ toggleTarget.name }}</strong> ? La connexion lui sera refusée avec le
        message « compte suspendu ». Une session déjà ouverte reste utilisable jusqu'à une heure.
        Ses patients et ses soins sont conservés.
      </p>
      <p v-else>
        Réactiver <strong>{{ toggleTarget.name }}</strong> ? Le compte pourra de nouveau se
        connecter.
      </p>
      <template #footer>
        <button type="button" class="row-btn" :disabled="toggling" @click="closeToggle">
          Annuler
        </button>
        <button
          type="button"
          class="btn"
          :class="{ 'btn-danger': toggleTarget.active }"
          :disabled="toggling"
          @click="confirmToggle(toggleTarget)"
        >
          {{ toggleLabel(toggleTarget) }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthService from '@/services/AuthService'
import { getUsers, setUserActive, type AdminUser } from '@/services/AdminService'
import { errorStatus } from '@/services/apiError'
import BaseModal from '@/components/patients/BaseModal.vue'

type TabValue = 'comptes' | 'cles' | 'annonces'

const TABS: { value: TabValue; label: string }[] = [
  { value: 'comptes', label: 'Comptes' },
  { value: 'cles', label: "Clés d'inscription" },
  { value: 'annonces', label: 'Annonces' }
]

const route = useRoute()
const router = useRouter()

// Onglet actif dans l'URL (?onglet=…), comme la page Statistiques
const activeTab = computed<TabValue>(() => {
  const requested = route.query.onglet
  return TABS.some((tab) => tab.value === requested) ? (requested as TabValue) : 'comptes'
})

function selectTab(value: TabValue) {
  router.replace({ query: { ...route.query, onglet: value } })
}

// Navigation au clavier entre les onglets (flèches, Début, Fin)
const tabButtons = ref<HTMLButtonElement[]>([])
function onTabKeydown(event: KeyboardEvent, index: number) {
  const last = TABS.length - 1
  const target = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowLeft: index === 0 ? last : index - 1,
    Home: 0,
    End: last
  }[event.key]
  if (target === undefined) return
  event.preventDefault()
  selectTab(TABS[target].value)
  tabButtons.value[target]?.focus()
}

const currentUserId = AuthService.getCurrentUserId()
const users = ref<AdminUser[]>([])
const loading = ref(true)
const error = ref('')

const sortedUsers = computed(() =>
  [...users.value].sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))
)

function roleLabel(role: string) {
  return role === 'ADMIN' ? 'Administrateur' : 'Praticien'
}

// Suspension / réactivation, après confirmation
const toggleTarget = ref<AdminUser | null>(null)
const toggling = ref(false)
const toggleError = ref('')

function askToggle(user: AdminUser) {
  toggleError.value = ''
  toggleTarget.value = user
}

function closeToggle() {
  if (toggling.value) return
  toggleTarget.value = null
}

function toggleLabel(user: AdminUser) {
  if (toggling.value) return user.active ? 'Suspension…' : 'Réactivation…'
  return user.active ? 'Suspendre' : 'Réactiver'
}

async function confirmToggle(user: AdminUser) {
  toggling.value = true
  toggleError.value = ''
  try {
    const updated = await setUserActive(user.id, !user.active)
    users.value = users.value.map((u) => (u.id === updated.id ? updated : u))
    toggling.value = false
    toggleTarget.value = null
  } catch (e) {
    toggling.value = false
    toggleError.value =
      errorStatus(e) === 400
        ? 'Vous ne pouvez pas suspendre votre propre compte.'
        : 'La modification a échoué. Réessayez dans quelques instants.'
  }
}

onMounted(async () => {
  try {
    users.value = await getUsers()
  } catch {
    error.value = 'Impossible de charger les comptes. Réessayez dans quelques instants.'
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.admin {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

h1 {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--color-heading);
}

/* Même apparence que les onglets de la page Statistiques et du dossier patient (Tabs.vue) */
.admin-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 0.75rem;
}

.admin-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 1rem;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  border-radius: 6px;
  cursor: pointer;
  font: inherit;
  font-size: 0.875rem;
  color: var(--color-text-secondary);
  transition:
    color 0.2s,
    background 0.2s,
    border-color 0.2s;
}

.admin-tabs button:hover {
  color: var(--color-theme);
  border-color: var(--color-theme);
  background: var(--color-theme-light);
}

.admin-tabs button.active {
  background: var(--color-theme);
  border-color: var(--color-theme);
  color: #fff;
}

.admin-tabs button:focus-visible {
  outline: 2px solid var(--color-theme);
  outline-offset: 2px;
}

.tab-count {
  min-width: 1.5rem;
  padding: 0 0.375rem;
  border-radius: 999px;
  background: var(--color-background-mute);
  color: var(--color-text);
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.admin-tabs button.active .tab-count {
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
}

.admin-panel:focus-visible {
  outline: 2px solid var(--color-theme);
  outline-offset: 4px;
  border-radius: 4px;
}

.admin-status {
  color: var(--color-text-secondary);
}

.admin-error {
  color: #b91c1c;
}

/* Tableau : même apparence que la liste des patients (DataView) */
.table-wrapper {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow-x: auto;
  background: var(--color-surface);
}

.admin-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.admin-table th {
  text-align: left;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #fff;
  background: var(--color-theme);
  padding: 0.625rem 0.875rem;
  white-space: nowrap;
}

.admin-table td {
  padding: 0.625rem 0.875rem;
  border-top: 1px solid var(--color-border);
  color: var(--color-text);
  vertical-align: middle;
}

.account {
  display: flex;
  flex-direction: column;
  min-width: 12rem;
}

.account-name {
  font-weight: 600;
  color: var(--color-heading);
}

.account-self {
  font-weight: 400;
  color: var(--color-text-secondary);
}

.account-email {
  font-size: 0.8125rem;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.actions-cell {
  text-align: right;
  white-space: nowrap;
}

/* Boutons de ligne et de confirmation : même apparence que la liste des patients (DataView) */
.row-btn {
  padding: 0.3rem 0.75rem;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.8125rem;
  cursor: pointer;
  transition:
    color 0.2s,
    border-color 0.2s;
}

.row-btn:hover {
  color: var(--color-theme);
  border-color: var(--color-theme);
}

.row-btn-danger:hover {
  color: #dc2626;
  border-color: #dc2626;
}

.row-btn:disabled,
.btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.btn-danger {
  background: #dc2626;
}

.btn-danger:hover {
  background: #b91c1c;
  box-shadow: 0 2px 10px rgba(220, 38, 38, 0.25);
}

.modal-error {
  margin-bottom: 0.75rem;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.status-badge {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
  border: 1px solid;
}

/* Les couleurs restent lisibles en jour comme en nuit (fond translucide, texte hérité) */
.status-ok {
  background: rgba(42, 125, 79, 0.12);
  border-color: rgba(42, 125, 79, 0.5);
}

.status-off {
  background: rgba(185, 28, 28, 0.12);
  border-color: rgba(185, 28, 28, 0.5);
}
</style>
