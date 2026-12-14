<template>
  <div class="personal-infos">
    <div class="info-block">
      <p>Nom</p>
      <input
        class="info-block-input"
        name="name"
        type="text"
        id="name"
        v-model="formData.name"
        required
      />
    </div>
    <div class="info-block">
      <p>Prénom</p>
      <input
        class="info-block-input"
        type="text"
        id="firstname"
        v-model="formData.firstname"
        required
      />
    </div>
    <div class="info-block">
      <p>Téléphone</p>
      <input class="info-block-input" type="text" id="phone" v-model="formData.phoneNum" />
    </div>
    <div class="info-block">
      <p>Adresse</p>
      <input class="info-block-input" type="text" id="address" v-model="formData.address" />
    </div>
    <div class="info-block">
      <p>Date de naissance</p>
      <input class="info-block-input" type="date" id="birthdate" v-model="formData.birthdate" />
    </div>
    <div class="info-block">
      <p>Email</p>
      <input class="info-block-input" type="email" id="email" v-model="formData.email" />
    </div>
    <div class="info-block">
      <p>Personne de contact</p>
      <input
        class="info-block-input"
        type="text"
        id="person_of_contact"
        v-model="formData.personOfContact"
      />
    </div>
    <div class="info-block">
      <p>Téléphone de la personne de contact</p>
      <input
        class="info-block-input"
        type="text"
        id="phone_person_of_contact"
        v-model="formData.personOfContactPhoneNumber"
      />
    </div>
    <div class="info-block">
      <p>Provenance</p>
      <select class="info-block-input" id="referral_source" v-model="formData.referralSource">
        <option value=""></option>
        <option v-for="source in referralSources" :value="source" :key="source">
          {{ source }}
        </option>
      </select>
    </div>
    <div class="info-block">
      <p>Conseillé par</p>
      <input
        class="info-block-input"
        type="text"
        id="referenced_by"
        v-model="formData.referenceBy"
      />
    </div>
    <div class="info-block">
      <p>Docteur</p>
      <input class="info-block-input" type="text" id="doctor" v-model="formData.doctor" />
    </div>
    <div class="info-block">
      <p>Mutuelle</p>
      <input class="info-block-input" type="text" id="mutual" v-model="formData.mutual" />
    </div>
    <div class="info-block">
      <p>Commentaires</p>
      <textarea
        class="info-block-input"
        id="comments"
        rows="2"
        v-autosize
        v-model="formData.comments"
      ></textarea>
    </div>
  </div>
</template>

<script>
import { vAutosize } from '@/directives/autosize'
import { REFERRAL_SOURCES } from '@/constants/patientOptions'

export default {
  name: 'PatientPersonnalInformations',
  directives: { autosize: vAutosize },
  props: ['formData'],
  components: {},
  setup() {
    return { referralSources: REFERRAL_SOURCES }
  }
}
</script>

<style scoped>
.personal-infos {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
</style>
