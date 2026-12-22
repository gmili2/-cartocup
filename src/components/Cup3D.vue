<script setup lang="ts">
/* Gobelet 3D. Deux usages : `source` = texture vivante de l'éditeur (rafraîchie via `version`),
   ou `design` = design enregistré (JSON Fabric ; null = design par défaut), rendu une fois. */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ColorId, FormatId, TemplateId } from '../config';
import { renderDesign } from '../design/design';
import { CupViewer } from '../three/CupViewer';
import Icon from './Icon.vue';

const props = withDefaults(defineProps<{
  format: FormatId; color: ColorId; source?: HTMLCanvasElement | null; version?: number;
  design?: Record<string, unknown> | null; quick?: { logo: string | null; text: string } | null;
  flat?: string | null; template?: TemplateId | null;
  auto?: boolean; controls?: boolean; label?: string;
}>(), { source: null, version: 0, design: null, quick: null, flat: null, template: null, auto: false, controls: false, label: 'Aperçu 3D du gobelet' });

const host = ref<HTMLDivElement>();
const err = ref(false);
let v: CupViewer | null = null;

async function paint() {
  if (!v) return;
  if (props.source) v.setSource(props.source);
  else v.setSource(await renderDesign(props.design, props.color, 1.6, props.quick, props.flat, props.template));
}
onMounted(async () => {
  try {
    v = new CupViewer(host.value!, { auto: props.auto });
    v.setFormat(props.format); v.setColor(props.color, props.flat);
    await paint();
  } catch { err.value = true; }
});
onBeforeUnmount(() => v?.dispose());
watch(() => props.version, () => v?.refresh());
watch(() => props.source, () => paint());
watch(() => [props.design, props.quick, props.color, props.flat, props.template], () => { v?.setColor(props.color, props.flat); if (!props.source) void paint(); }, { deep: true });
watch(() => props.format, (f) => { v?.setFormat(f); void paint(); });

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'ArrowLeft') { v?.turn(-Math.PI / 4); e.preventDefault(); }
  if (e.key === 'ArrowRight') { v?.turn(Math.PI / 4); e.preventDefault(); }
};
defineExpose({
  face: (f: 'avant' | 'arriere') => v?.face(f), turn: (s: number) => v?.turn(s), reset: () => v?.reset(),
  setAuto: (on: boolean) => v?.setAuto(on), snapshot: (w?: number) => v?.snapshot(w) ?? '',
});
</script>

<template>
  <div class="cup3d">
    <div ref="host" class="cup3d-view" tabindex="0" role="img" :aria-label="`${label} — glisser ou flèches gauche/droite pour le tourner`" @keydown="onKey" />
    <p v-if="err" class="cup3d-err">L’aperçu 3D n’est pas disponible sur cet appareil.</p>
    <div v-if="controls" class="cup3d-ctrl">
      <button class="sq" aria-label="Tourner vers la gauche" title="Tourner vers la gauche" @click="v?.turn(-Math.PI / 4)"><Icon name="left" /></button>
      <button class="sq" aria-label="Revenir à la face avant" title="Face avant" @click="v?.reset()"><Icon name="rotate" /></button>
      <button class="sq" aria-label="Tourner vers la droite" title="Tourner vers la droite" @click="v?.turn(Math.PI / 4)"><Icon name="right" /></button>
    </div>
  </div>
</template>
