<script lang="ts">
import { ref } from 'vue';
const msg = ref('');
let t: number | undefined;
/** Message bref en bas de l'écran. */
export function toast(m: string) { msg.value = m; window.clearTimeout(t); t = window.setTimeout(() => (msg.value = ''), 2800); }
</script>

<script setup lang="ts">
import Icon from './Icon.vue';
</script>

<template>
  <Transition name="toast"><div v-if="msg" class="toast" role="status"><Icon name="check" :size="18" />{{ msg }}</div></Transition>
</template>
