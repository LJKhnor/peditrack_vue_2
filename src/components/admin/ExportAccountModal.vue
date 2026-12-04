<template>
  <BaseModal :title="`Exporter les données de ${account.name}`" @close="close">
    <p v-if="error" class="admin-error modal-error" role="alert">{{ error }}</p>
    <p>
      Télécharger tous les patients de <strong>{{ account.name }}</strong> avec l'historique complet
      de leurs soins, au format JSON.
      <template v-if="!account.active">Le compte est suspendu : l'export reste possible.</template>
    </p>
    <p class="export-warning">
      Le fichier contient des <strong>données de santé en clair</strong>. À ne remettre qu'au
      titulaire du compte, sur sa demande écrite et après vérification de son identité, par un moyen
      sûr ; supprimez-le de votre ordinateur une fois transmis.
    </p>

    <template #footer>
      <button type="button" class="row-btn" :disabled="exporting" @click="close">Annuler</button>
      <button type="button" class="btn" :disabled="exporting" @click="download">
        {{ exporting ? 'Export…' : 'Télécharger' }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { exportAccountData, type AdminUser } from '@/services/AdminService'
import { errorStatus } from '@/services/apiError'
import { downloadJson, exportFileName } from '@/utils/accountExport'
import { isoDay } from '@/utils/subscription'
import BaseModal from '@/components/patients/BaseModal.vue'

const props = defineProps<{ account: AdminUser }>()
const emit = defineEmits<{ close: []; exported: [patientCount: number] }>()

const exporting = ref(false)
const error = ref('')

function close() {
  if (exporting.value) return
  emit('close')
}

async function download() {
  exporting.value = true
  error.value = ''
  try {
    const data = await exportAccountData(props.account.id)
    downloadJson(exportFileName(props.account.name, props.account.id, isoDay()), data)
    exporting.value = false
    emit('exported', data.patientCount)
  } catch (e) {
    exporting.value = false
    error.value =
      errorStatus(e) === 404
        ? "Ce compte n'existe plus. Rechargez la page."
        : "L'export a échoué. Réessayez dans quelques instants."
  }
}
</script>

<style scoped src="./admin-shared.css"></style>

<style scoped>
.export-warning {
  margin-top: 0.875rem;
  padding: 0.625rem 0.875rem;
  border-left: 3px solid var(--color-theme);
  background: var(--color-background-mute);
  border-radius: 4px;
  font-size: 0.875rem;
}
</style>
