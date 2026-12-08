<template>
  <div class="patient">
    <h1>Patients</h1>
    <template v-if="editedCare">
      <RouterLink :to="editedCare.backRoute" class="back-btn">
        <MdiComponent v-bind:mdiValue="pathArrowLeft" />
        Retour
      </RouterLink>
      <EditCareRecord :patientId="editedCare.patientId" :healthId="editedCare.healthId" />
    </template>
    <div class="btn-control" v-show="!isNewPatient && !isEditPatient && !editedCare">
      <button class="btn" @click="onCreatePatient">Nouveau patient</button>
      <button class="btn" @click="onEditPatient">Encoder le soin</button>
    </div>

    <template v-if="isNewPatient">
      <button class="back-btn" @click="onCreatePatient">
        <MdiComponent v-bind:mdiValue="pathArrowLeft" />
        Retour
      </button>
      <NewPatientRecord @close-panel="onValidatePatientCreation" />
    </template>
    <template v-if="isEditPatient">
      <button class="back-btn" @click="onEditPatient">
        <MdiComponent v-bind:mdiValue="pathArrowLeft" />
        Retour
      </button>
      <EditPatientRecord :patientId="initialPatientId" @close-panel="onValidatePatientUpdate" />
    </template>
  </div>
</template>

<script>
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import NewPatientRecord from '@/components/NewPatientRecord.vue'
import EditPatientRecord from '@/components/EditPatientRecord.vue'
import EditCareRecord from '@/components/EditCareRecord.vue'
import MdiComponent from '@/components/icons/MdiComponent.vue'
import { mdiArrowLeft } from '@mdi/js'
export default {
  name: 'PatientVue',
  components: { NewPatientRecord, EditPatientRecord, EditCareRecord, MdiComponent, RouterLink },
  setup() {
    // /patient?mode=creation ouvre directement le formulaire de création (ex. depuis Données)
    // /patient?mode=soin&patientId=… ouvre « Encoder le soin » avec ce patient sélectionné
    // /patient?mode=modification&patientId=…&healthId=… ouvre « Modifier le soin » (historique
    // de la fiche patient) ; Retour et l'enregistrement ramènent à Données, fiche rouverte
    const route = useRoute()
    let isNewPatient = ref(route.query.mode === 'creation')
    let isEditPatient = ref(route.query.mode === 'soin')
    const initialPatientId = Number(route.query.patientId) || null
    const editedCare = computed(() => {
      const healthId = Number(route.query.healthId) || null
      if (route.query.mode !== 'modification' || !initialPatientId || !healthId) return null
      return {
        patientId: initialPatientId,
        healthId,
        backRoute: { name: 'data', query: { patientId: String(initialPatientId) } }
      }
    })
    let currentPatientData = ref(null) // Contient les données du patient à éditer
    let pathArrowLeft = mdiArrowLeft
    function onCreatePatient() {
      isNewPatient.value = !isNewPatient.value
    }
    function onEditPatient() {
      isEditPatient.value = !isEditPatient.value
    }
    function onValidatePatientCreation() {
      isNewPatient.value = !isNewPatient.value
    }
    function onValidatePatientUpdate() {
      isEditPatient.value = !isEditPatient.value
    }
    async function handleSubmit(formData) {
      // Gérer la soumission du formulaire ici (création ou édition)
      if (isEditPatient.value) {
        // Mettre à jour le patient existant
      }
    }
    return {
      isNewPatient,
      isEditPatient,
      initialPatientId,
      editedCare,
      pathArrowLeft,
      currentPatientData,
      onCreatePatient,
      onEditPatient,
      handleSubmit,
      onValidatePatientCreation,
      onValidatePatientUpdate
    }
  }
}
</script>

<style scoped>
.patient {
  display: flex;
  flex-direction: column;
  width: 100%;
}

h1 {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--color-heading);
  margin-bottom: 1.25rem;
}

.btn-control {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.back-btn {
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  gap: 0.375rem;
  background: none;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  color: var(--color-text-secondary);
  font-size: 0.875rem;
  padding: 0.375rem 0.75rem;
  cursor: pointer;
  margin-bottom: 1.25rem;
  text-decoration: none;
  transition:
    color 0.2s,
    border-color 0.2s;
}

.back-btn:hover {
  color: var(--color-theme);
  border-color: var(--color-theme);
}
</style>
