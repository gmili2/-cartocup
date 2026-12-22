<script setup lang="ts">
import { ref } from 'vue';
import { COLORS, type ColorId, FLAT_COLORS, FLAT_PRICE_HT, FORMATS, type FormatId } from '../../config';
import type { Editor } from '../../design/editor';
import { STICKERS } from '../../design/stickers';
import { store } from '../../store';
import Icon from '../Icon.vue';
import { toast } from '../Toast.vue';

export type Tool = 'texte' | 'image' | 'qr' | 'stickers' | 'gobelet' | 'calques';
const props = defineProps<{ editor: Editor; tool: Tool; compact?: boolean }>();
const emit = defineEmits<{ added: [] }>();

const qrText = ref('https://www.votre-site.fr');
const qrColor = ref('#0A2A22');
const busy = ref(false);
const imgErr = ref('');
const run = async (fn: () => unknown) => { busy.value = true; try { await fn(); emit('added'); } finally { busy.value = false; } };

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const f = input.files?.[0];
  input.value = '';
  imgErr.value = '';
  if (!f) return;
  if (!/^image\/(png|jpe?g|svg\+xml|webp)$/.test(f.type) && !f.name.toLowerCase().endsWith('.svg')) { imgErr.value = 'Format non pris en charge : PNG, JPG, WebP ou SVG.'; return; }
  if (f.size > 10 * 1024 * 1024) { imgErr.value = 'Fichier trop lourd (10 Mo maximum).'; return; }
  await run(async () => { await props.editor.addImage(f); toast('Image ajoutée'); });
}
const setColor = (c: ColorId) => { store.color = c; props.editor.setCupColor(c); };
const setFormat = (f: FormatId) => { store.format = f; };
const setFlat = (c: string | null) => { store.flat = c; if (c) toast(`Aplat de couleur ajouté : +${FLAT_PRICE_HT} € HT`); };
const flatPick = ref('#1046D8');
async function resetModel() {
  await props.editor.resetDefault(); toast('Modèle par défaut rétabli · « Annuler » pour revenir en arrière');
}
const SWATCH_QR = ['#0A2A22', '#0A1F4D', '#0034AA', '#1C1C1E', '#B42318', '#FFFFFF'];
</script>

<template>
  <div class="tp" :class="{ compact }">
    <template v-if="tool === 'texte'">
      <h2 v-if="!compact" class="tp-h">Ajouter du texte</h2>
      <div class="tp-grid">
        <button class="btn btn-outline" @click="run(() => editor.addTitle())">Ajouter un titre</button>
        <button class="btn btn-outline" @click="run(() => editor.addText())">Ajouter un texte</button>
      </div>
      <p v-if="!compact" class="tp-sub">Raccourcis</p>
      <div class="tp-grid">
        <button class="btn btn-outline sc" @click="run(() => editor.addShortcut('tel'))">Ajouter {{ compact ? '' : 'mon' }} téléphone<Icon v-if="!compact" name="plus" :size="18" /></button>
        <button class="btn btn-outline sc" @click="run(() => editor.addShortcut('mail'))">Ajouter {{ compact ? '' : 'mon' }} e-mail<Icon v-if="!compact" name="plus" :size="18" /></button>
        <button class="btn btn-outline sc" @click="run(() => editor.addShortcut('web'))">Ajouter {{ compact ? '' : 'mon' }} site web<Icon v-if="!compact" name="plus" :size="18" /></button>
      </div>
    </template>

    <template v-else-if="tool === 'image'">
      <h2 v-if="!compact" class="tp-h">Ajouter une image</h2>
      <label class="drop" for="tp-file"><Icon name="upload" :size="26" /><b>Importer mon logo ou une image</b><span>PNG, JPG ou SVG · 10 Mo max.</span></label>
      <input id="tp-file" class="sr" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg" @change="onFile" />
      <p v-if="imgErr" class="err" role="alert">{{ imgErr }}</p>
      <p class="tp-note">Conseil : un PNG sur fond transparent ou un SVG donne le rendu le plus net à l’impression.</p>
    </template>

    <template v-else-if="tool === 'qr'">
      <h2 v-if="!compact" class="tp-h">Ajouter un QR code</h2>
      <label class="fld">Lien ou texte du QR code<input v-model="qrText" class="inp" inputmode="url" placeholder="https://www.votre-site.fr" /></label>
      <div class="fld"><span id="qr-c">Couleur</span>
        <div class="sw" role="radiogroup" aria-labelledby="qr-c"><button v-for="c in SWATCH_QR" :key="c" role="radio" :aria-checked="qrColor === c" :aria-label="c" class="sw-b" :class="{ on: qrColor === c }" :style="{ background: c }" @click="qrColor = c" /></div>
      </div>
      <button class="btn btn-primary btn-block" :disabled="busy || !qrText.trim()" @click="run(() => editor.addQR(qrText.trim(), qrColor))"><Icon name="qr" :size="18" />Ajouter le QR code</button>
      <p class="tp-note">Vos clients scannent le gobelet et arrivent sur votre site, votre carte de fidélité ou vos réseaux. Testez-le avec votre téléphone sur l’aperçu.</p>
    </template>

    <template v-else-if="tool === 'stickers'">
      <h2 v-if="!compact" class="tp-h">Stickers</h2>
      <div class="stk">
        <button v-for="s in STICKERS" :key="s.id" class="stk-b" :aria-label="`Ajouter : ${s.label}`" :title="s.label" @click="run(() => editor.addSticker(s.id))"><span v-html="s.svg" /></button>
      </div>
    </template>

    <template v-else-if="tool === 'gobelet'">
      <h2 v-if="!compact" class="tp-h">Votre gobelet</h2>
      <div class="fld"><span id="g-f">Format</span>
        <div class="chips" role="radiogroup" aria-labelledby="g-f"><button v-for="(f, id) in FORMATS" :key="id" role="radio" :aria-checked="store.format === id" class="chip" :class="{ on: store.format === id }" @click="setFormat(id)">{{ f.label }}</button></div>
        <span class="tp-note">{{ FORMATS[store.format].usage }}</span>
      </div>
      <div class="fld"><span id="g-c">Carton du gobelet</span>
        <div class="colors" role="radiogroup" aria-labelledby="g-c">
          <button v-for="(c, id) in COLORS" :key="id" role="radio" :aria-checked="store.color === id" class="col-b" :class="{ on: store.color === id }" @click="setColor(id)"><span :style="{ background: c.hex }" />{{ c.label }}</button>
        </div>
      </div>
      <div class="fld flat"><span id="g-a">Aplat de couleur <em>+{{ FLAT_PRICE_HT }} € HT</em></span>
        <span class="tp-note">Une couleur de fond imprimée sur tout le tour du gobelet.</span>
        <div class="sw" role="radiogroup" aria-labelledby="g-a">
          <button role="radio" :aria-checked="!store.flat" class="sw-b none" :class="{ on: !store.flat }" aria-label="Sans aplat" title="Sans aplat" @click="setFlat(null)" />
          <button v-for="c in FLAT_COLORS" :key="c" role="radio" :aria-checked="store.flat === c" class="sw-b" :class="{ on: store.flat === c }" :style="{ background: c }" :aria-label="`Aplat ${c}`" :title="c" @click="setFlat(c)" />
          <label class="sw-b pick" title="Autre couleur"><input v-model="flatPick" type="color" aria-label="Choisir une autre couleur d’aplat" @change="setFlat(flatPick)" /></label>
        </div>
      </div>
      <div class="fld"><span>Modèle</span>
        <button class="btn btn-outline" @click="resetModel"><Icon name="undo" :size="17" />Modèle par défaut</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.tp{display:flex;flex-direction:column;gap:14px}
.tp-h{margin:0 0 4px;font-size:21px;font-stretch:112%}
.tp-sub{margin:6px 0 -4px;font-size:13px;color:var(--muted);font-weight:600}
.tp-grid{display:flex;flex-direction:column;gap:10px}
.sc{justify-content:space-between}
.tp-note{font-size:13px;color:var(--muted);margin:0}
.drop{border:1.5px dashed #9AAAD0;border-radius:var(--r);padding:26px 16px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;cursor:pointer;background:var(--soft-2);color:var(--ink)}
.drop:hover{border-color:var(--blue);background:#E6EDFC}
.drop span{font-size:13px;color:var(--muted)}
.sw{display:flex;gap:8px;flex-wrap:wrap}
.sw-b{width:36px;height:36px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px var(--line)}
.sw-b.on{box-shadow:0 0 0 2px var(--blue)}
.sw-b.none{background:linear-gradient(135deg,#fff 46%,#B42318 46% 54%,#fff 54%)}
.sw-b.pick{position:relative;overflow:hidden;background:conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);cursor:pointer}
.sw-b.pick input{position:absolute;inset:0;opacity:0;cursor:pointer}
.flat em{font-style:normal;color:var(--blue);margin-left:4px}
.stk{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.stk-b{aspect-ratio:1;border:1px solid var(--line);border-radius:var(--r);background:#fff;padding:14px;display:flex}
.stk-b:hover{border-color:var(--blue)}
.stk-b span{width:100%;display:flex}
.stk-b :deep(svg){width:100%;height:100%}
.colors{display:flex;flex-direction:column;gap:8px}
.col-b{display:flex;align-items:center;gap:12px;min-height:48px;padding:0 14px;border:1px solid var(--line);border-radius:var(--r-sm);background:#fff;font-weight:650;text-align:left}
.col-b span{width:26px;height:26px;border-radius:50%;border:1px solid rgba(0,0,0,.15)}
.col-b.on{border-color:var(--blue);box-shadow:inset 0 0 0 1px var(--blue)}
.compact .tp-grid{display:grid;grid-template-columns:1fr 1fr}
.compact .stk{grid-template-columns:repeat(6,1fr)}
.compact .colors{flex-direction:row;flex-wrap:wrap}
@media (max-width:420px){.compact .stk{grid-template-columns:repeat(4,1fr)}}
</style>
