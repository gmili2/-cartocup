<script setup lang="ts">
import { useRoute } from 'vue-router';
import SiteFooter from './components/SiteFooter.vue';
import SiteHeader from './components/SiteHeader.vue';
import Toast from './components/Toast.vue';
const route = useRoute();
</script>

<template>
  <a class="skip" href="#main">Aller au contenu</a>
  <SiteHeader v-if="!route.meta.noHeader" :class="{ 'hdr-editor': route.path === '/personnaliser' }" :checkout="!!route.meta.checkout" :compact="!!route.meta.bare" />
  <main id="main"><RouterView /></main>
  <SiteFooter v-if="!route.meta.bare" />
  <Toast />
</template>
