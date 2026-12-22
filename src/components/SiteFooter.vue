<script setup lang="ts">
import { CONTACT } from '../config';
import Icon from './Icon.vue';
</script>

<template>
  <footer class="ftr">
    <div class="wrap">
      <div class="ftr-cta">
        <h2 class="h-wide">Votre logo sur chaque <span class="hl">café</span></h2>
        <RouterLink to="/personnaliser" class="btn btn-bright">Commander maintenant <Icon name="right" :size="18" /></RouterLink>
      </div>
      <div class="ftr-cols">
        <div>
          <b class="logo">CartoCup</b>
          <p class="muted-l">Solutions d’emballage professionnel</p>
          <p class="muted-l">{{ CONTACT.address }}<br />{{ CONTACT.phone }} · {{ CONTACT.email }}</p>
        </div>
        <div>
          <b>Le site</b>
          <RouterLink to="/#produits">Nos produits</RouterLink><RouterLink to="/#savoir-faire">Comment ça marche ?</RouterLink>
          <RouterLink to="/#realisations">Nos réalisations</RouterLink><RouterLink to="/personnaliser">Personnaliser</RouterLink><RouterLink to="/panier">Panier</RouterLink>
        </div>
        <div>
          <b>Informations</b>
          <RouterLink to="/#faq">Questions fréquentes</RouterLink>
          <span class="muted-l">Contact · CGV · Mentions légales (à venir)</span>
          <span class="demo-note">Site de démonstration : aucune commande n’est expédiée et aucun paiement n’est encaissé.</span>
        </div>
      </div>
    </div>
    <a v-if="CONTACT.whatsapp" class="wa" :href="`https://wa.me/${CONTACT.whatsapp}`" target="_blank" rel="noopener">Écrire sur WhatsApp <Icon name="chat" :size="18" /></a>
  </footer>
</template>
