<template>
  <BaseModal title="Créer un compte" @close="close">
    <form id="create-account-form" class="create-form" @submit.prevent="submit">
      <p v-if="error" class="admin-error" role="alert">{{ error }}</p>

      <div class="field">
        <label for="new-username">Nom d'utilisateur</label>
        <input
          id="new-username"
          v-model.trim="form.username"
          type="text"
          autocomplete="off"
          required
        />
      </div>

      <div class="field">
        <label for="new-mail">Adresse email</label>
        <input id="new-mail" v-model.trim="form.mail" type="email" autocomplete="off" required />
      </div>

      <div class="field">
        <label for="new-password">Mot de passe</label>
        <PasswordToggle v-slot="{ type }">
          <input
            id="new-password"
            v-model="form.password"
            :type="type"
            autocomplete="new-password"
            aria-describedby="new-password-hint"
            required
          />
        </PasswordToggle>
        <p id="new-password-hint" class="field-hint">
          Au moins 8 caractères, dont une majuscule, une minuscule, un chiffre et un caractère
          spécial. À communiquer au praticien.
        </p>
      </div>

      <div class="field">
        <label for="new-paid-until">Payé jusqu'au</label>
        <div class="paid-until">
          <input
            id="new-paid-until"
            v-model="form.paidUntil"
            type="date"
            aria-describedby="new-paid-until-hint"
          />
          <button type="button" class="row-btn" @click="form.paidUntil = oneMonthFromToday">
            +1 mois
          </button>
          <button v-if="form.paidUntil" type="button" class="row-btn" @click="form.paidUntil = ''">
            Sans limite
          </button>
        </div>
        <p id="new-paid-until-hint" class="field-hint">
          Laisser vide : sans limite. « +1 mois » part d'aujourd'hui.
        </p>
      </div>

      <p class="field-hint">Aucune clé d'inscription n'est utilisée.</p>
    </form>

    <template #footer>
      <button type="button" class="row-btn" :disabled="saving" @click="close">Annuler</button>
      <button type="submit" form="create-account-form" class="btn" :disabled="saving">
        {{ saving ? 'Création…' : 'Créer le compte' }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { createAccount, type AdminUser } from '@/services/AdminService'
import { accountErrorMessage } from '@/utils/accountForm'
import { addOneMonth, isoDay } from '@/utils/subscription'
import BaseModal from '@/components/patients/BaseModal.vue'
import PasswordToggle from '@/components/PasswordToggle.vue'

const emit = defineEmits<{ close: []; created: [account: AdminUser] }>()

const form = reactive({ username: '', mail: '', password: '', paidUntil: '' })
const saving = ref(false)
const error = ref('')

const oneMonthFromToday = addOneMonth(isoDay())

function close() {
  if (saving.value) return
  emit('close')
}

async function submit() {
  saving.value = true
  error.value = ''
  try {
    const account = await createAccount({
      username: form.username,
      mail: form.mail,
      password: form.password,
      paidUntil: form.paidUntil || null
    })
    saving.value = false
    emit('created', account)
  } catch (e) {
    saving.value = false
    error.value = accountErrorMessage(e, 'Les informations saisies sont invalides.')
  }
}
</script>

<style scoped src="./admin-shared.css"></style>

<style scoped>
.create-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.field label {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text);
}

.field input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
  font-size: 0.875rem;
}

.field input:focus {
  outline: none;
  border-color: var(--color-theme);
}

.paid-until {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.paid-until input {
  width: auto;
}

.field-hint {
  font-size: 0.8125rem;
  color: var(--color-text-secondary);
}
</style>
