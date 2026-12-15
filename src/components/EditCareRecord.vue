<template>
  <section class="edit-care">
    <p v-if="loading" class="edit-care-state">Chargement du soin…</p>
    <div v-else-if="loadError" class="edit-care-state" role="alert">
      <p>{{ loadError }}</p>
      <RouterLink :to="backRoute" class="btn">Retour au dossier</RouterLink>
    </div>

    <template v-else>
      <h3>Modifier le soin du {{ careDateLabel }}</h3>
      <p class="edit-care-patient">{{ patientLabel }}</p>

      <form id="edit-care-form" @submit.prevent="save">
        <Tabs :activeTab="activeTab" :tabs="TABS" @update:activeTab="activeTab = $event">
          <Tab name="Informations médicales" value="medical" :activeTab="activeTab">
            <div class="container patient-infos">
              <h2 class="h2-patient">Informations médicales</h2>
              <PatientMedicalHealthInformations :formData="formData" editing />
            </div>
          </Tab>
          <Tab name="Examen des pieds" value="type" :activeTab="activeTab">
            <div class="container patient-infos">
              <h2 class="h2-patient">Examen des pieds</h2>
              <PatientMedicalTypeInformations :formData="formData" />
            </div>
          </Tab>
          <Tab name="Soins Prodigués" value="care" :activeTab="activeTab">
            <div class="container patient-infos">
              <h2 class="h2-patient">Soins Prodigués</h2>
              <CareProvided :formData="formData" />
            </div>
          </Tab>
        </Tabs>

        <p v-if="saveError" class="edit-care-error" role="alert">{{ saveError }}</p>

        <div class="edit-care-actions">
          <RouterLink :to="backRoute" class="cancel-btn">Annuler</RouterLink>
          <button type="submit" class="btn" :disabled="saving">
            {{ saving ? 'Enregistrement…' : 'Enregistrer les modifications' }}
          </button>
        </div>
      </form>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import Tabs from '@/components/Tabs.vue'
import Tab from '@/components/Tab.vue'
import CareProvided from './patientInformations/PatientCareProvidedInformations.vue'
import PatientMedicalHealthInformations from './patientInformations/PatientMedicalHealthInformations.vue'
import PatientMedicalTypeInformations from './patientInformations/PatientMedicalTypeInformations.vue'
import { getPatientRecord, updateCare, type Health, type Patient } from '@/services/PatientService'
import { errorStatus } from '@/services/apiError'
import { formatDate, fullName, toCarePayload, toEditCareForm } from '@/utils/patient'

// « Modifier le soin » (/patient?mode=modification&patientId=…&healthId=…) : modifie tout le soin
// (PUT), sans en créer un nouveau. Les informations personnelles ont leur propre « Modifier ».
const props = defineProps<{ patientId: number; healthId: number }>()

const TABS = [
  { name: 'Informations médicales', value: 'medical' },
  { name: 'Examen des pieds', value: 'type' },
  { name: 'Soins Prodigués', value: 'care' }
]

const router = useRouter()

// on ouvre sur les soins prodigués, la partie montrée dans l'historique
const activeTab = ref('care')
const formData = ref<Record<string, unknown>>({})
const patient = ref<Patient | null>(null)
const care = ref<Health | null>(null)
const loading = ref(true)
const loadError = ref('')
const saving = ref(false)
const saveError = ref('')

// Retour à Données, fiche du patient rouverte
const backRoute = computed(() => ({ name: 'data', query: { patientId: String(props.patientId) } }))

const careDateLabel = computed(() => formatDate(care.value?.careDate, 'date inconnue'))
const patientLabel = computed(() => (patient.value ? fullName(patient.value) : ''))

const NOT_FOUND = "Ce soin n'existe plus : il a peut-être été supprimé entre-temps."

onMounted(async () => {
  try {
    const record = await getPatientRecord(props.patientId)
    const found = (record.healthHistory ?? []).find((health) => health.id === props.healthId)
    if (!found) {
      loadError.value = NOT_FOUND
      return
    }
    patient.value = record.patientDto
    care.value = found
    formData.value = toEditCareForm(found)
  } catch (error) {
    console.error('Erreur lors du chargement du soin :', error)
    loadError.value =
      errorStatus(error) === 404 || errorStatus(error) === 403
        ? 'Ce patient est introuvable.'
        : 'Impossible de charger le soin. Vérifiez votre connexion et réessayez.'
  } finally {
    loading.value = false
  }
})

async function save() {
  saving.value = true
  saveError.value = ''
  try {
    await updateCare(props.patientId, props.healthId, toCarePayload(formData.value))
    await router.push(backRoute.value)
  } catch (error) {
    console.error('Erreur lors de la modification du soin :', error)
    const status = errorStatus(error)
    if (status === 404) saveError.value = NOT_FOUND
    else if (status === 400)
      saveError.value =
        'Une valeur n’est pas acceptée : vérifiez la date du soin et les choix cochés.'
    else saveError.value = "L'enregistrement a échoué. Vérifiez votre connexion et réessayez."
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
h3 {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-heading);
  margin-bottom: 0.25rem;
}

.edit-care-patient {
  color: var(--color-text-secondary);
  margin-bottom: 1rem;
}

.edit-care-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  color: var(--color-text-secondary);
}

.edit-care-error {
  color: #dc2626;
  margin-top: 1rem;
}

.edit-care-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1rem;
}

.cancel-btn {
  display: inline-flex;
  align-items: center;
  padding: 0.45rem 1.1rem;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.875rem;
  text-decoration: none;
}

.cancel-btn:hover {
  color: var(--color-theme);
  border-color: var(--color-theme);
}

.btn:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>
