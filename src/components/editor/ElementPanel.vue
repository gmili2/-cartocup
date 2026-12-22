<script setup lang="ts">
/* Réglages de l'élément sélectionné : texte, police, taille, couleur, angle, opacité, position. */
import type { FabricObject, Group, IText } from 'fabric';
import { computed, ref, watch } from 'vue';
import { FONTS, SWATCHES } from '../../design/design';
import type { Editor } from '../../design/editor';
import Icon from '../Icon.vue';

const props = defineProps<{ editor: Editor; compact?: boolean }>();
const o = computed(() => { void props.editor.ui.tick; return props.editor.selected.value; });
const isText = computed(() => !!o.value && (o.value.kind === 'title' || o.value.kind === 'text' || o.value.type === 'i-text'));
const kindLabel = computed(() => (o.value ? ({ title: 'Titre', text: 'Texte', image: 'Image', qr: 'QR code', sticker: 'Sticker' } as Record<string, string>)[o.value.kind ?? 'text'] ?? 'Élément' : ''));
const multi = computed(() => o.value?.type === 'activeselection');
const t = computed(() => o.value as IText);

const qrText = ref('');
watch(o, (x) => { if (x?.kind === 'qr') qrText.value = x.qrText ?? ''; }, { immediate: true });

const fill = computed(() => {
  const x = o.value; if (!x) return '';
  if (x.kind === 'qr') return x.qrColor ?? '#0A2A22';
  if ((x as Group).getObjects && !isText.value) { const f = (x as Group).getObjects().find((p) => typeof p.fill === 'string' && p.fill !== '#fff' && p.fill !== 'none')?.fill; return typeof f === 'string' ? f : '#0A1F4D'; }
  return typeof x.fill === 'string' ? x.fill : '#0A1F4D';
});
const setFill = (c: string) => { if (!o.value) return; if (isText.value) props.editor.set({ fill: c }); else void props.editor.recolor(o.value as FabricObject, c); };
const scale = computed(() => Math.round((o.value?.scaleX ?? 1) * 100));
const setText = (v: string) => props.editor.set({ text: v, label: v.slice(0, 40) });
const face = computed(() => props.editor.ui.face);
</script>

<template>
  <div class="ep">
    <template v-if="!o">
      <h2 v-if="!compact" class="ep-h">Modifier un élément</h2>
      <p class="muted">{{ compact ? 'Touchez un élément du gobelet pour le modifier.' : 'Sélectionnez un élément du gobelet pour changer son texte, sa couleur, sa taille ou son angle. Double-cliquez sur un texte pour le réécrire.' }}</p>
    </template>
    <template v-else-if="multi">
      <h2 class="ep-h">Plusieurs éléments</h2>
      <div class="ep-act">
        <button class="btn btn-outline" @click="editor.duplicate()"><Icon name="copy" :size="17" />Dupliquer</button>
        <button class="btn btn-outline del" @click="editor.remove()"><Icon name="trash" :size="17" />Supprimer</button>
      </div>
    </template>
    <template v-else>
      <div class="ep-top">
        <h2 class="ep-h">{{ kindLabel }}</h2>
        <span class="muted small">{{ face === 'avant' ? 'Face avant' : 'Face arrière' }}</span>
      </div>

      <label v-if="isText" class="fld">Texte<input class="inp" :value="t.text" maxlength="80" @input="setText(($event.target as HTMLInputElement).value)" /></label>
      <div v-if="isText" class="ep-row">
        <label class="fld grow">Police
          <select class="inp" :value="t.fontFamily" @change="editor.set({ fontFamily: ($event.target as HTMLSelectElement).value })">
            <option v-for="f in FONTS" :key="f" :value="f" :style="{ fontFamily: f }">{{ f }}</option>
          </select>
        </label>
        <div class="fld"><span>Style</span>
          <div class="ep-tog">
            <button class="sq" :class="{ on: Number(t.fontWeight) >= 700 }" :aria-pressed="Number(t.fontWeight) >= 700" aria-label="Gras" title="Gras" @click="editor.set({ fontWeight: Number(t.fontWeight) >= 700 ? 400 : 800 })"><Icon name="bold" :size="18" /></button>
            <button class="sq" :class="{ on: t.fontStyle === 'italic' }" :aria-pressed="t.fontStyle === 'italic'" aria-label="Italique" title="Italique" @click="editor.set({ fontStyle: t.fontStyle === 'italic' ? 'normal' : 'italic' })"><Icon name="italic" :size="18" /></button>
          </div>
        </div>
      </div>
      <label v-if="isText" class="fld">Taille du texte · {{ Math.round(t.fontSize ?? 30) }} px
        <input type="range" min="12" max="160" :value="t.fontSize" @input="editor.set({ fontSize: +($event.target as HTMLInputElement).value })" />
      </label>
      <label v-else class="fld">Taille · {{ scale }} %
        <input type="range" min="5" max="400" :value="scale" @input="editor.scale(o!, +($event.target as HTMLInputElement).value / 100)" />
      </label>

      <template v-if="o.kind === 'qr'">
        <label class="fld">Lien du QR code<input v-model="qrText" class="inp" inputmode="url" /></label>
        <button class="btn btn-outline" :disabled="!qrText.trim() || qrText === o.qrText" @click="editor.updateQR(o as Group, qrText.trim(), o.qrColor ?? '#0A2A22')">Mettre à jour le QR code</button>
      </template>

      <div v-if="o.kind !== 'image'" class="fld"><span id="ep-c">Couleur</span>
        <div class="sw" role="radiogroup" aria-labelledby="ep-c">
          <button v-for="c in SWATCHES" :key="c" role="radio" :aria-checked="fill.toUpperCase() === c" :aria-label="c" class="sw-b" :class="{ on: fill.toUpperCase() === c }" :style="{ background: c }" @click="setFill(c)" />
          <label class="sw-b pick" title="Autre couleur" aria-label="Autre couleur"><input type="color" :value="fill" @change="setFill(($event.target as HTMLInputElement).value)" /></label>
        </div>
      </div>

      <div class="ep-row">
        <label class="fld grow">Angle · {{ Math.round(o.angle ?? 0) }}°
          <input type="range" min="-180" max="180" :value="o.angle" @input="editor.set({ angle: +($event.target as HTMLInputElement).value })" />
        </label>
        <label class="fld grow">Opacité · {{ Math.round((o.opacity ?? 1) * 100) }} %
          <input type="range" min="10" max="100" :value="(o.opacity ?? 1) * 100" @input="editor.set({ opacity: +($event.target as HTMLInputElement).value / 100 })" />
        </label>
      </div>

      <div class="ep-act">
        <button class="btn btn-outline" @click="editor.center()"><Icon name="center" :size="17" />Centrer</button>
        <button class="btn btn-outline" @click="editor.moveToFace(face === 'avant' ? 'arriere' : 'avant')"><Icon name="swap" :size="17" />{{ face === 'avant' ? 'Mettre derrière' : 'Mettre devant' }}</button>
        <button class="btn btn-outline" @click="editor.duplicate()"><Icon name="copy" :size="17" />Dupliquer</button>
        <button class="btn btn-outline del" @click="editor.remove()"><Icon name="trash" :size="17" />Supprimer</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ep{display:flex;flex-direction:column;gap:14px}
.ep-h{margin:0;font-size:21px;font-stretch:112%}
.ep p{margin:0;font-size:15px;line-height:1.6}
.ep-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.small{font-size:13px}
.ep-row{display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap}
.grow{flex:1;min-width:140px}
.ep-tog{display:flex;gap:6px}
.ep-act{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ep-act .btn{padding:0 10px;font-size:14px}
.del{color:var(--danger)}
.del:hover{border-color:var(--danger) !important;color:var(--danger) !important}
input[type=range]{width:100%;accent-color:var(--blue);height:28px}
.sw{display:flex;gap:8px;flex-wrap:wrap}
.sw-b{width:34px;height:34px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px var(--line);position:relative;overflow:hidden;padding:0}
.sw-b.on{box-shadow:0 0 0 2px var(--blue)}
.pick{background:conic-gradient(#f43,#fd2,#4d6,#2bf,#86f,#f43);cursor:pointer}
.pick input{position:absolute;inset:0;opacity:0;cursor:pointer}
</style>
