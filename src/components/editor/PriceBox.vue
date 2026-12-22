<script setup lang="ts">
import { computed } from 'vue';
import { euro, FLAT_PRICE_HT, FORMATS, PRICES, qtyFmt, unitPrice } from '../../config';
import { priceOf, store } from '../../store';
import Icon from '../Icon.vue';

defineProps<{ editingCart?: boolean }>();
const emit = defineEmits<{ add: []; save: [] }>();
const price = computed(() => priceOf(store));
const unit = computed(() => unitPrice(store.format, store.qty, store.flat).toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }));
</script>

<template>
  <div class="pb">
    <dl class="pb-lines">
      <div><dt>{{ qtyFmt(store.qty) }} gobelets {{ FORMATS[store.format].label }}</dt><dd>{{ euro(PRICES[store.format][store.qty]) }} HT</dd></div>
      <div v-if="store.flat"><dt><span class="dot" :style="{ background: store.flat }" />Aplat de couleur</dt><dd>+{{ FLAT_PRICE_HT }} € HT</dd></div>
    </dl>
    <div class="pb-total"><span>Total</span><b>{{ euro(price) }} HT</b></div>
    <p class="pb-meta">soit {{ unit }} € HT le gobelet · livraison standard offerte</p>
    <button class="btn btn-primary btn-lg btn-block" @click="emit('add')">{{ editingCart ? 'Mettre à jour le panier' : 'Ajouter au panier' }}<Icon name="cart" :size="18" /></button>
    <button class="btn btn-outline btn-lg btn-block" @click="emit('save')">Enregistrer le design</button>
  </div>
</template>

<style scoped>
.pb{display:flex;flex-direction:column;gap:12px}
.pb-lines{margin:0;display:flex;flex-direction:column;gap:6px;font-size:14.5px}
.pb-lines div{display:flex;justify-content:space-between;gap:12px}
.pb-lines dt{display:flex;align-items:center;gap:8px}
.pb-lines dd{margin:0;font-weight:650}
.dot{width:14px;height:14px;border-radius:50%;border:1px solid rgba(0,0,0,.15)}
.pb-meta{margin:-6px 0 4px;font-size:13.5px;color:var(--muted)}
.pb-total{display:flex;justify-content:space-between;align-items:baseline;padding:10px 0 4px;border-top:1px solid var(--line-2)}
.pb-total span{font-weight:700}
.pb-total b{font-size:32px;font-stretch:112%;letter-spacing:-.01em}
</style>
