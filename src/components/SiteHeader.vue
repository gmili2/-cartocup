<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { CONTACT, FORMATS } from '../config';
import { store } from '../store';
import Icon from './Icon.vue';

defineProps<{ checkout?: boolean; compact?: boolean }>();
const route = useRoute();
const open = ref(false);
watch(() => route.fullPath, () => (open.value = false));
const NAV = [['Accueil', '/'], ['Nos produits', '/#produits'], ['Comment ça marche ?', '/#savoir-faire'], ['Nos réalisations', '/#realisations'], ['FAQ', '/#faq']];
const social = Object.entries(CONTACT.social).filter(([, u]) => u);
</script>

<template>
  <header class="hdr" :class="{ compact }">
    <div v-if="!compact" class="strip wrap">
      <span class="strip-l"><span><Icon name="truck" :size="15" />Livraison partout en France</span><span><Icon name="flag" :size="15" />Fabrication française</span><span><Icon name="lock" :size="15" />Paiement sécurisé</span></span>
      <span v-if="social.length" class="strip-r"><a v-for="[k, u] in social" :key="k" :href="u" target="_blank" rel="noopener">{{ ({ linkedin: 'LinkedIn', instagram: 'Instagram', youtube: 'YouTube' } as Record<string, string>)[k] }}</a></span>
    </div>
    <div class="bar wrap">
      <RouterLink to="/" class="logo" aria-label="CartoCup — accueil">CartoCup</RouterLink>
      <template v-if="checkout">
        <span class="bar-mid hide-sm"><Icon name="lock" :size="16" />Paiement 100 % sécurisé</span>
        <RouterLink to="/" class="lnk-light">Continuer<span class="hide-sm"> mes achats</span></RouterLink>
      </template>
      <template v-else>
        <nav class="nav" :class="{ open }" aria-label="Navigation principale">
          <RouterLink v-for="[l, to] in NAV" :key="to" :to="to" :class="{ on: to === '/' && route.path === '/' && !route.hash }">{{ l }}</RouterLink>
        </nav>
        <span v-if="compact && route.path === '/personnaliser'" class="bar-mid hide-sm">Gobelet {{ FORMATS[store.format].label }} · {{ store.color === 'blanc' ? 'Blanc' : store.color === 'kraft' ? 'Kraft' : 'Noir' }}</span>
        <div class="bar-r">
          <RouterLink to="/panier" class="btn btn-nav" :aria-label="`Panier (${store.cart.length} article${store.cart.length > 1 ? 's' : ''})`">
            <span class="hide-sm">{{ compact ? 'Mon panier' : 'Panier' }}</span><Icon name="cart" :size="18" /><span v-if="store.cart.length" class="count">{{ store.cart.length }}</span>
          </RouterLink>
          <RouterLink v-if="!compact" to="/personnaliser" class="btn btn-bright btn-cta hide-sm">Personnaliser<Icon name="right" :size="18" /></RouterLink>
          <button class="btn btn-nav menu-btn" :aria-expanded="open" aria-label="Menu" @click="open = !open"><Icon :name="open ? 'x' : 'menu'" /></button>
        </div>
      </template>
    </div>
  </header>
</template>
