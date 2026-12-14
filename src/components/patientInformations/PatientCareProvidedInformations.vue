<template>
  <div class="care-provided">
    <div class="info-block">
      <p>Date</p>
      <input class="info-block-input" type="date" id="date" v-model="formData.date" />
    </div>
    <div class="info-block">
      <p>Soins</p>
      <textarea
        class="info-block-input"
        id="care"
        rows="2"
        v-autosize
        v-model="formData.care"
      ></textarea>
    </div>
    <div class="info-block">
      <p>Produits utilisés</p>
      <textarea
        class="info-block-input"
        id="used-product"
        rows="2"
        v-autosize
        v-model="formData.usedProducts"
      ></textarea>
    </div>
    <div class="info-block">
      <p>Matériels utilisés</p>
      <textarea
        class="info-block-input"
        id="used-stuff"
        rows="2"
        v-autosize
        v-model="formData.usedTools"
      ></textarea>
    </div>
    <div class="info-block">
      <p>Blessures possibles</p>
      <textarea
        class="info-block-input"
        id="possible-wounds"
        rows="2"
        v-autosize
        v-model="formData.possibleWounds"
      ></textarea>
    </div>
    <div class="info-block">
      <p>Conseils donnés</p>
      <textarea
        class="info-block-input"
        id="advices"
        rows="2"
        v-autosize
        v-model="formData.advice"
      ></textarea>
    </div>
    <div class="info-block">
      <p>Remarque sur le soin</p>
      <textarea
        class="info-block-input"
        id="care-remark"
        rows="2"
        v-autosize
        v-model="formData.careRemark"
      ></textarea>
    </div>
  </div>
</template>

<script>
import { vAutosize } from '@/directives/autosize'

export default {
  name: 'CareProvided',
  directives: { autosize: vAutosize },
  props: ['formData'],
  setup() {
    return {}
  }
}
</script>

<style scoped>
.care-provided {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
</style>
