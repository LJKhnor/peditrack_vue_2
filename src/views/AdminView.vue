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
        <div v-if="!loading && !error" class="accounts-toolbar">
          <button type="button" class="btn" @click="openCreate">Créer un compte</button>
          <p v-if="notice" class="created-notice" role="status">{{ notice }}</p>
        </div>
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
                <th scope="col">Abonnement</th>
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
                <td>
                  <div class="subscription">
                    <span>{{ paidUntilLabel(user) }}</span>
                    <span
                      v-if="SUBSCRIPTION_BADGES[user.subscriptionStatus]"
                      class="status-badge"
                      :class="SUBSCRIPTION_BADGES[user.subscriptionStatus]?.class"
                    >
                      {{ SUBSCRIPTION_BADGES[user.subscriptionStatus]?.label }}
                    </span>
                  </div>
                </td>
                <td class="actions-cell">
                  <!-- pas d'action sur son propre compte : le back refuse de se suspendre ou de
                       modifier son propre abonnement -->
                  <template v-if="user.id !== currentUserId">
                    <button type="button" class="row-btn" @click="openSubscription(user)">
                      Abonnement
                    </button>
                    <button
                      type="button"
                      class="row-btn"
                      :class="{ 'row-btn-danger': user.active }"
                      @click="askToggle(user)"
                    >
                      {{ user.active ? 'Suspendre' : 'Réactiver' }}
                    </button>
                  </template>
                  <!-- export sur demande du client, quel que soit le statut du compte -->
                  <button type="button" class="row-btn" @click="exportTarget = user">
                    Exporter
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <RegistrationKeysPanel v-else-if="tab.value === 'cles'" :active="activeTab === 'cles'" />

      <template v-else-if="tab.value === 'annonces'">
        <p v-if="loading" class="admin-status">Chargement des comptes…</p>
        <p v-else-if="error" class="admin-status admin-error" role="alert">{{ error }}</p>
        <!-- destinataires tirés de la liste des comptes : une suspension les met à jour -->
        <AnnouncementPanel v-else :users="users" :current-user-id="currentUserId" />
      </template>
    </div>

    <CreateAccountModal v-if="creating" @close="creating = false" @created="onCreated" />

    <ExportAccountModal
      v-if="exportTarget"
      :account="exportTarget"
      @close="exportTarget = null"
      @exported="onExported(exportTarget, $event)"
    />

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

    <BaseModal
      v-if="subscriptionTarget"
      :title="`Abonnement de ${subscriptionTarget.name}`"
      @close="closeSubscription"
    >
      <p v-if="subscriptionError" class="admin-error modal-error" role="alert">
        {{ subscriptionError }}
      </p>
      <p class="subscription-current">
        Actuellement : <strong>{{ paidUntilLabel(subscriptionTarget) }}</strong>
        <template v-if="subscriptionTarget.accessEndsOn">
          (connexion acceptée jusqu'au {{ formatDay(subscriptionTarget.accessEndsOn) }} inclus)
        </template>
      </p>

      <div class="subscription-options">
        <div class="subscription-option">
          <button
            type="button"
            class="btn"
            :disabled="savingSubscription"
            @click="saveSubscription(subscriptionTarget, extendedPaidUntil)"
          >
            +1 mois
          </button>
          <span>payé jusqu'au {{ formatDay(extendedPaidUntil) }}</span>
        </div>

        <form
          class="subscription-option"
          @submit.prevent="saveSubscription(subscriptionTarget, customPaidUntil)"
        >
          <label for="paid-until">Payé jusqu'au</label>
          <input id="paid-until" v-model="customPaidUntil" type="date" required />
          <button type="submit" class="row-btn" :disabled="savingSubscription || !customPaidUntil">
            Enregistrer la date
          </button>
        </form>

        <div v-if="subscriptionTarget.paidUntil !== null" class="subscription-option">
          <button
            type="button"
            class="row-btn"
            :disabled="savingSubscription"
            @click="saveSubscription(subscriptionTarget, null)"
          >
            Sans limite
          </button>
          <span>retire la date : plus de coupure</span>
        </div>
      </div>

      <template #footer>
        <button
          type="button"
          class="row-btn"
          :disabled="savingSubscription"
          @click="closeSubscription"
        >
          Fermer
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthService from '@/services/AuthService'
import { getUsers, setSubscription, setUserActive, type AdminUser } from '@/services/AdminService'
import type { SubscriptionStatus } from '@/services/AccountService'
import { formatDay, isoDay, nextPaidUntil } from '@/utils/subscription'
import { errorStatus } from '@/services/apiError'
import BaseModal from '@/components/patients/BaseModal.vue'
import RegistrationKeysPanel from '@/components/admin/RegistrationKeysPanel.vue'
import CreateAccountModal from '@/components/admin/CreateAccountModal.vue'
import ExportAccountModal from '@/components/admin/ExportAccountModal.vue'
import AnnouncementPanel from '@/components/admin/AnnouncementPanel.vue'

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

// Message après une création ou un export, au-dessus du tableau
const notice = ref('')

// Création d'un compte sans clé d'inscription
const creating = ref(false)

function openCreate() {
  notice.value = ''
  creating.value = true
}

function onCreated(account: AdminUser) {
  users.value = [...users.value, account]
  notice.value = `Compte « ${account.name} » créé.`
  creating.value = false
}

// Export des données d'un compte (fichier JSON téléchargé), après confirmation
const exportTarget = ref<AdminUser | null>(null)

function onExported(account: AdminUser, patientCount: number) {
  const patients = patientCount === 1 ? '1 patient' : `${patientCount} patients`
  notice.value = `Données de « ${account.name} » exportées (${patients}).`
  exportTarget.value = null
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

// Abonnement : « payé jusqu'au », statut calculé par le back (délai de grâce compris)
const SUBSCRIPTION_BADGES: Partial<Record<SubscriptionStatus, { label: string; class: string }>> = {
  GRACE: { label: 'En délai de grâce', class: 'status-warn' },
  EXPIRED: { label: 'Abonnement expiré', class: 'status-off' }
}

function paidUntilLabel(user: AdminUser) {
  return user.paidUntil === null ? 'Sans limite' : `Payé jusqu'au ${formatDay(user.paidUntil)}`
}

const subscriptionTarget = ref<AdminUser | null>(null)
const customPaidUntil = ref('')
const savingSubscription = ref(false)
const subscriptionError = ref('')

// « +1 mois » part de la date payée, ou d'aujourd'hui si elle est dépassée
const extendedPaidUntil = computed(() =>
  nextPaidUntil(subscriptionTarget.value?.paidUntil ?? null, isoDay())
)

function openSubscription(user: AdminUser) {
  subscriptionError.value = ''
  customPaidUntil.value = user.paidUntil ?? ''
  subscriptionTarget.value = user
}

function closeSubscription() {
  if (savingSubscription.value) return
  subscriptionTarget.value = null
}

async function saveSubscription(user: AdminUser, paidUntil: string | null) {
  savingSubscription.value = true
  subscriptionError.value = ''
  try {
    const updated = await setSubscription(user.id, paidUntil)
    users.value = users.value.map((u) => (u.id === updated.id ? updated : u))
    savingSubscription.value = false
    subscriptionTarget.value = null
  } catch (e) {
    savingSubscription.value = false
    subscriptionError.value =
      errorStatus(e) === 400
        ? "La date n'a pas été acceptée. Vérifiez-la et réessayez."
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

<!-- tableau, boutons et badges partagés avec les onglets de l'administration -->
<style scoped src="../components/admin/admin-shared.css"></style>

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

.accounts-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.875rem;
}

.created-notice {
  font-size: 0.875rem;
  color: var(--color-text-secondary);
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

.subscription {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  white-space: nowrap;
}

.subscription-current {
  margin-bottom: 1rem;
}

.subscription-options {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.subscription-option {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.625rem;
  font-size: 0.875rem;
  color: var(--color-text-secondary);
}

.subscription-option label {
  color: var(--color-text);
  font-weight: 500;
}

.subscription-option input {
  padding: 0.35rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
}
</style>
