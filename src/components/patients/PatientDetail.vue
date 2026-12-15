<template>
  <BaseModal :title="title" size="large" @close="emit('close')">
    <template #header>
      <div class="detail-header">
        <span class="detail-avatar" aria-hidden="true">{{ patient ? initials(patient) : '' }}</span>
        <div class="detail-identity">
          <h2>{{ title }}</h2>
          <p v-if="patient" class="detail-meta">
            {{ ageLabel }}
            <template v-if="patient.birthdate">
              · né(e) le {{ formatDate(patient.birthdate) }}</template
            >
          </p>
        </div>
        <div v-if="patient" class="detail-actions">
          <!-- Encodage du soin sur la page Patients, avec ce patient déjà sélectionné -->
          <RouterLink
            :to="{ name: 'patient', query: { mode: 'soin', patientId: patient.id } }"
            class="header-btn"
          >
            <MdiComponent :mdiValue="mdiPlus" />
            Nouveau soin
          </RouterLink>
          <!-- RDV-DESACTIVE : à réactiver avec la prise de rendez-vous -->
          <!-- <button type="button" class="header-btn" @click="emit('newAppointment')">
            Nouveau RDV
          </button> -->
        </div>
      </div>
    </template>

    <div v-if="loading" class="detail-empty">Chargement…</div>
    <div v-else-if="error || !record" class="detail-empty">
      Impossible de charger le dossier du patient.
    </div>

    <template v-else>
      <div v-if="alerts.length" class="detail-alerts">
        <span v-for="alert in alerts" :key="alert.key" class="alert-badge"
          >⚠ {{ alert.label }}</span
        >
      </div>

      <div class="detail-tabs" role="tablist">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.value"
          :class="{ active: activeTab === tab.value }"
          @click="activeTab = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="activeTab === 'medical'">
        <div v-if="health" class="health-layout">
          <div class="health-grid">
            <div v-for="field in healthFields" :key="field.label" class="health-card">
              <span class="health-label">{{ field.label }}</span>
              <span class="health-value">{{ field.value }}</span>
            </div>
          </div>
          <CareTimeline
            class="health-timeline"
            :history="careHistory"
            :patient-id="patient?.id"
            editable
            deletable
            @delete="askDeleteCare"
          />
        </div>
        <div v-else class="detail-empty">Aucune donnée de santé disponible pour ce patient.</div>
      </div>

      <div v-else-if="activeTab === 'contact'" class="health-grid">
        <div v-for="field in contactFields" :key="field.label" class="health-card">
          <span class="health-label">{{ field.label }}</span>
          <span class="health-value">{{ field.value }}</span>
        </div>
      </div>

      <!-- RDV-DESACTIVE : onglet Rendez-vous (à venir et passés : date, heure, type, statut) -->
      <!-- <div v-else-if="activeTab === 'appointments'">
        <p v-if="appointments.length === 0" class="detail-empty">Aucun rendez-vous.</p>
        <table v-else class="appointments-table">
          <thead>
            <tr><th>Date</th><th>Heure</th><th>Type</th><th>Statut</th></tr>
          </thead>
          <tbody>
            <tr v-for="appointment in appointments" :key="appointment.id">
              <td>{{ formatDate(appointment.start) }}</td>
              <td>{{ appointment.time }}</td>
              <td>{{ appointment.type }}</td>
              <td>{{ appointment.status }}</td>
            </tr>
          </tbody>
        </table>
      </div> -->
    </template>

    <template #footer>
      <button type="button" class="btn" @click="emit('close')">Fermer</button>
    </template>
  </BaseModal>

  <!-- Confirmation par-dessus la fiche (Échap ne ferme que celle-ci, voir BaseModal) -->
  <BaseModal v-if="careToDelete" title="Supprimer le soin" @close="closeDeleteCare">
    <p v-if="deleteCareError" class="delete-care-error" role="alert">{{ deleteCareError }}</p>
    <p>
      Supprimer le soin du <strong>{{ careDateLabel(careToDelete) }}</strong>
      <template v-if="careToDelete.care"> (« {{ careToDelete.care }} »)</template> ?
    </p>
    <p class="delete-care-note">
      Il n'apparaîtra plus dans le dossier, la liste des patients ni les statistiques ; il reste
      conservé en base, comme l'exige l'obligation légale de conservation.
    </p>
    <template #footer>
      <button type="button" class="cancel-btn" :disabled="deletingCare" @click="closeDeleteCare">
        Annuler
      </button>
      <button
        type="button"
        class="btn btn-danger"
        :disabled="deletingCare"
        @click="confirmDeleteCare"
      >
        {{ deletingCare ? 'Suppression…' : 'Supprimer' }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { mdiPlus } from '@mdi/js'
import BaseModal from './BaseModal.vue'
import MdiComponent from '@/components/icons/MdiComponent.vue'
import CareTimeline, { type CareEntry } from '@/components/CareTimeline.vue'
import { deleteCare, type PatientRecord } from '@/services/PatientService'
import { errorStatus } from '@/services/apiError'
import { OTHER_OPTION } from '@/constants/patientOptions'
import {
  computeAge,
  formatDate,
  fullName,
  initials,
  patientAlerts,
  toesSummary
} from '@/utils/patient'

const props = defineProps<{ record: PatientRecord | null; loading?: boolean; error?: boolean }>()

// careDeleted : un soin a été supprimé, le parent recharge le dossier et la liste
const emit = defineEmits<{ close: []; careDeleted: [patientId: number] }>()

const tabs = [
  { value: 'medical', label: 'Dossier médical' },
  { value: 'contact', label: 'Coordonnées' }
  // RDV-DESACTIVE : { value: 'appointments', label: 'Rendez-vous' }
]
const activeTab = ref('medical')

const patient = computed(() => props.record?.patientDto ?? null)
const health = computed(() => props.record?.healthDto ?? null)
const alerts = computed(() => patientAlerts(health.value))

const title = computed(() => (patient.value ? fullName(patient.value) : 'Dossier patient'))

const ageLabel = computed(() => {
  const age = computeAge(patient.value?.birthdate)
  return age === null ? 'Âge inconnu' : `${age} ans`
})

// Historique des soins : `healthHistory` est fourni par l'API (GET /patients/{id}).
// S'il est absent, on affiche au moins le dernier soin (healthDto).
const careHistory = computed(() => {
  const record = props.record
  if (!record) return []
  if (Array.isArray(record.healthHistory)) return record.healthHistory
  return record.healthDto ? [record.healthDto] : []
})

// ── Suppression d'un soin de l'historique ──
const careToDelete = ref<CareEntry | null>(null)
const deletingCare = ref(false)
const deleteCareError = ref('')

function askDeleteCare(entry: CareEntry) {
  deleteCareError.value = ''
  careToDelete.value = entry
}

function closeDeleteCare() {
  if (!deletingCare.value) careToDelete.value = null
}

function careDateLabel(entry: CareEntry) {
  return formatDate(entry.careDate, 'date inconnue')
}

async function confirmDeleteCare() {
  const entry = careToDelete.value
  const patientId = patient.value?.id
  if (entry?.id == null || patientId == null) return
  deletingCare.value = true
  deleteCareError.value = ''
  try {
    await deleteCare(patientId, entry.id)
    careToDelete.value = null
    emit('careDeleted', patientId)
  } catch (error) {
    if (errorStatus(error) === 404) {
      // déjà supprimé (autre onglet, autre appareil) : on recharge le dossier
      careToDelete.value = null
      emit('careDeleted', patientId)
    } else {
      console.error('Erreur lors de la suppression du soin :', error)
      deleteCareError.value = 'La suppression a échoué. Vérifiez votre connexion et réessayez.'
    }
  } finally {
    deletingCare.value = false
  }
}

function displayContent(value: string | null | undefined, fallback = '—') {
  return value == null || value === '' ? fallback : value
}

// Maladies / opérations sans texte : « Oui » coché avant le texte libre (B-015), ou rien
function oldYes(value: boolean | undefined) {
  return value ? 'Oui, sans précision' : '—'
}

function yesNo(value: boolean | undefined) {
  return value ? '✅' : '❌'
}

// Choix multiples séparés par des virgules, « Autres » suivi de sa précision (« Autres — Charcot »)
function withOtherComment(
  types: string[] | null | undefined,
  comment: string | null | undefined = null
) {
  const precision = comment?.trim()
  const labels = (types ?? []).map((type) =>
    type === OTHER_OPTION && precision ? `${type} — ${precision}` : type
  )
  return labels.length ? labels.join(', ') : '—'
}

// Remarques suivies de leur emplacement : « Cors, Durillons — emplacement : sous R2 gauche »
function withLocation(types: string[] | null | undefined, location: string | null | undefined) {
  const labels = withOtherComment(types)
  const where = location?.trim()
  return labels !== '—' && where ? `${labels} — emplacement : ${where}` : labels
}

// Déformations / affections par pied : « Gauche : … · Droit : … · Côté non précisé : … »,
// « Autres » suivi de sa précision (commune aux deux pieds). unknownSide : fiche antérieure à la
// distinction gauche / droite
function perFootLabel(
  left: string[] | null | undefined,
  right: string[] | null | undefined,
  unknownSide: string[] | null | undefined,
  comment: string | null | undefined
) {
  const parts = [
    ['Gauche', left],
    ['Droit', right],
    ['Côté non précisé', unknownSide]
  ] as const
  const filled = parts.filter(([, types]) => types?.length)
  if (!filled.length) return '—'
  return filled.map(([side, types]) => `${side} : ${withOtherComment(types, comment)}`).join(' · ')
}

// unknownSide : fiche antérieure à la distinction gauche / droite
function prosthesisLabel(left?: boolean, right?: boolean, unknownSide?: boolean) {
  if (left && right) return 'Gauche et droite'
  if (left) return 'Gauche'
  if (right) return 'Droite'
  if (unknownSide) return 'Oui, côté non précisé'
  return '❌'
}

function diabeteLabel(type: number | undefined) {
  if (type == null) return 'Non renseigné'
  if (type === 0) return 'Non'
  return 'Oui, type ' + type
}

const healthFields = computed(() => {
  const h = health.value
  if (!h) return []
  return [
    { label: 'Diabète', value: diabeteLabel(h.diabeteType) },
    { label: 'Groupe', value: h.groupType ? `Groupe ${h.groupType}` : '—' },
    { label: 'Allergies', value: displayContent(h.allergies) },
    { label: 'Médicaments', value: displayContent(h.drugs) },
    { label: 'Troubles de la coagulation', value: yesNo(h.withBleedingDisorder) },
    { label: 'Problèmes cardiaques', value: yesNo(h.withHeartDisorder) },
    { label: 'Problèmes thyroïdiens', value: yesNo(h.withThyroideDisorder) },
    {
      label: 'Prothèse de hanche',
      value: prosthesisLabel(h.hasLeftHipProsthesis, h.hasRightHipProsthesis, h.hasHipProsthesis)
    },
    {
      label: 'Prothèse de genoux',
      value: prosthesisLabel(h.hasLeftKneeProsthesis, h.hasRightKneeProsthesis, h.hasKneeProsthesis)
    },
    { label: 'Maladies', value: displayContent(h.recentDiseases, oldYes(h.hasRecentDiseases)) },
    {
      label: 'Opérations',
      value: displayContent(h.recentOperations, oldYes(h.hasRecentOperations))
    },
    { label: 'Conseils', value: displayContent(h.advice) },
    { label: 'Remarque sur le soin', value: displayContent(h.careRemark) },
    { label: 'Circulation', value: withOtherComment(h.circulationTypes) },
    { label: 'Dermatoses', value: withOtherComment(h.dermatosisTypes) },
    {
      label: 'Déformations du pied',
      value: perFootLabel(
        h.leftFootDeformityTypes,
        h.rightFootDeformityTypes,
        h.footDeformityTypes,
        h.footDeformityComment
      )
    },
    { label: 'Type pied', value: withOtherComment(h.footTypes) },
    {
      label: 'Affections unguéales',
      value: perFootLabel(
        h.leftNailConditionTypes,
        h.rightNailConditionTypes,
        h.nailConditionTypes,
        h.nailConditionComment
      )
    },
    { label: 'Orteils pied gauche', value: toesSummary(h, 'left') ?? '—' },
    { label: 'Orteils pied droit', value: toesSummary(h, 'right') ?? '—' },
    { label: 'Blessures possibles', value: displayContent(h.possibleWounds) },
    { label: 'Remarques', value: withLocation(h.remarkTypes, h.remarkLocation) },
    { label: 'Type de peau', value: withOtherComment(h.skinTypes) },
    { label: 'Transpiration', value: withOtherComment(h.sweatTypes) }
  ]
})

const contactFields = computed(() => {
  const p = patient.value
  if (!p) return []
  return [
    { label: 'Téléphone', value: displayContent(p.phoneNum) },
    { label: 'Email', value: displayContent(p.email) },
    { label: 'Adresse', value: displayContent(p.address) },
    { label: 'Mutualité', value: displayContent(p.mutual) },
    { label: 'Médecin traitant', value: displayContent(p.doctor) },
    { label: 'Provenance', value: displayContent(p.referralSource) },
    { label: 'Conseillé par', value: displayContent(p.referenceBy) },
    { label: 'Personne de contact', value: displayContent(p.personOfContact) },
    { label: 'Téléphone du contact', value: displayContent(p.personOfContactPhoneNumber) },
    { label: 'Commentaires', value: displayContent(p.comments) }
  ]
})
</script>

<style scoped>
.detail-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem 1rem;
}

.detail-avatar {
  flex: none;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 0.875rem;
}

.detail-identity {
  flex: 1;
  min-width: 10rem;
}

.detail-identity h2 {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 700;
}

.detail-meta {
  font-size: 0.8125rem;
  opacity: 0.85;
}

.detail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

/* Bouton plein (couleurs de la surface) : contrasté sur le bandeau vert en thème clair
   comme en thème sombre, où le bandeau devient vert clair */
.header-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.45rem 1rem 0.45rem 0.75rem;
  border-radius: 6px;
  border: none;
  background: var(--color-surface);
  color: var(--color-heading);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  transition:
    background 0.2s,
    box-shadow 0.2s;
}

/* lien : on neutralise la couleur de survol globale des liens */
.header-btn:hover {
  background: var(--color-background-soft);
  color: var(--color-heading);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}

.header-btn .mdi-component {
  width: 18px;
  height: 18px;
}

.delete-care-error {
  color: #dc2626;
  margin-bottom: 0.75rem;
}

.delete-care-note {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: var(--color-text-secondary);
}

.cancel-btn {
  padding: 0.45rem 1.1rem;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.875rem;
  cursor: pointer;
}

.cancel-btn:hover {
  color: var(--color-theme);
  border-color: var(--color-theme);
}

.btn-danger {
  background: #dc2626;
}

.btn-danger:hover {
  background: #b91c1c;
  box-shadow: 0 2px 10px rgba(220, 38, 38, 0.25);
}

.cancel-btn:disabled,
.btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.detail-empty {
  text-align: center;
  color: var(--color-text-secondary);
  padding: 2.5rem 0;
  font-style: italic;
}

.detail-alerts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.alert-badge {
  padding: 0.2rem 0.625rem;
  border-radius: 999px;
  background: rgba(217, 119, 6, 0.12);
  border: 1px solid rgba(217, 119, 6, 0.5);
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--color-text);
}

.detail-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 0.75rem;
  margin-bottom: 1.25rem;
}

.detail-tabs button {
  padding: 0.4rem 1rem;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.875rem;
  color: var(--color-text-secondary);
  transition:
    color 0.2s,
    background 0.2s,
    border-color 0.2s;
}

.detail-tabs button:hover {
  color: var(--color-theme);
  border-color: var(--color-theme);
  background: var(--color-theme-light);
}

.detail-tabs button.active {
  background: var(--color-theme);
  border-color: var(--color-theme);
  color: #fff;
}

/* ── Dossier médical : infos à gauche, timeline à droite ── */
.health-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 1.5rem;
  align-items: start;
}

.health-timeline {
  position: sticky;
  top: 0;
  padding-left: 1.5rem;
  border-left: 1px solid var(--color-border);
}

.health-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.875rem;
}

.health-card {
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 0.875rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.health-label {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.health-value {
  font-size: 0.9375rem;
  color: var(--color-text);
  font-weight: 500;
  overflow-wrap: anywhere;
  /* garde les retours à la ligne des zones de texte (soins, médicaments, commentaires…) */
  white-space: pre-line;
}

@media (max-width: 900px) {
  .health-layout {
    grid-template-columns: 1fr;
  }

  .health-timeline {
    position: static;
    padding-left: 0;
    padding-top: 1.5rem;
    border-left: none;
    border-top: 1px solid var(--color-border);
  }
}

@media (max-width: 560px) {
  .health-grid {
    grid-template-columns: 1fr;
  }
}
</style>
