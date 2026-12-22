<script setup lang="ts">
import { computed } from 'vue';
import { euro, FORMATS, PRICES, QUANTITIES, qtyFmt, unitPrice } from '../../config';
import { store } from '../../store';
import Icon from '../Icon.vue';

defineProps<{ editingCart?: boolean }>();
const emit = defineEmits<{ add: []; save: [] }>();
const price = computed(() => PRICES[store.format][store.qty]);
const unit = computed(() => unitPrice(store.format, store.qty).toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }));
</script>

<template>
  <div class="pb">
    <div class="fld"><span id="pb-q">Quantité</span>
      <div class="chips" role="radiogroup" aria-labelledby="pb-q">
        <button v-for="q in QUANTITIES" :key="q" role="radio" :aria-checked="store.qty === q" class="chip" :class="{ on: store.qty === q }" @click="store.qty = q">{{ qtyFmt(q) }}</button>
      </div>
    </div>
    <p v-if="store.format === '18' && store.qty === 3000" class="pb-offer">Offre professionnels : 3 000 gobelets pour {{ PRICES['18'][3000] }} € HT</p>
    <p class="pb-meta"><span>{{ FORMATS[store.format].label }} · {{ qtyFmt(store.qty) }} gobelets</span><span>soit {{ unit }} € HT / gobelet</span></p>
    <div class="pb-total"><span>Total</span><b>{{ euro(price) }} HT</b></div>
    <button class="btn btn-primary btn-lg btn-block" @click="emit('add')">{{ editingCart ? 'Mettre à jour le panier' : 'Ajouter au panier' }}<Icon name="cart" :size="18" /></button>
    <button class="btn btn-outline btn-lg btn-block" @click="emit('save')">Enregistrer le design</button>
  </div>
</template>

<style scoped>
.pb{display:flex;flex-direction:column;gap:12px}
.pb-offer{margin:0;font-size:13.5px;color:var(--muted)}
.pb-meta{margin:0;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:13.5px;color:var(--muted)}
.pb-total{display:flex;justify-content:space-between;align-items:baseline;padding:10px 0 4px}
.pb-total span{font-weight:700}
.pb-total b{font-size:32px;font-stretch:112%;letter-spacing:-.01em}
</style>
