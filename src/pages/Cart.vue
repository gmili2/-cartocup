<script setup lang="ts">
/* Panier → Livraison → Paiement (démo, aucun paiement réel) → Confirmation. */
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import Icon from '../components/Icon.vue';
import { toast } from '../components/Toast.vue';
import { COLORS, euro2, FLAT_PRICE_HT, FORMATS, PROMO, qtyFmt, SHIPPING, type ShippingId, TVA, type FormatId } from '../config';
import { renderDesign } from '../design/design';
import { type CartItem, priceOf, store } from '../store';

const router = useRouter();
const step = ref(1);
const STEPS = ['Panier', 'Livraison', 'Paiement', 'Confirmation'];
const promoIn = ref(store.promo);
const promoErr = ref('');

const subtotal = computed(() => store.cart.reduce((s, i) => s + priceOf(i), 0));
const discount = computed(() => (store.promo === PROMO.code ? Math.round(subtotal.value * PROMO.rate * 100) / 100 : 0));
const shipHT = computed(() => SHIPPING[store.shipping].ht);
const ht = computed(() => subtotal.value - discount.value + shipHT.value);
const tva = computed(() => Math.round(ht.value * TVA * 100) / 100);
const ttc = computed(() => ht.value + tva.value);
const hasOffer = computed(() => store.cart.some((i) => i.format === '18' && i.qty === 3000));

function applyPromo() {
  promoErr.value = '';
  const c = promoIn.value.trim().toUpperCase();
  if (!c) { store.promo = ''; return; }
  if (c !== PROMO.code) { promoErr.value = 'Ce code n’est pas valable. Vérifiez l’orthographe.'; return; }
  store.promo = c; toast(`Code ${c} appliqué : ${PROMO.label}`);
}
const setFormat = (i: CartItem, f: FormatId) => { i.format = f; };
function edit(i: CartItem) {
  store.editing = i.id; store.format = i.format; store.color = i.color; store.qty = i.qty; store.flat = i.flat ?? null; store.design = i.design;
  router.push('/personnaliser');
}
function removeItem(i: CartItem) {
  const at = store.cart.indexOf(i);
  store.cart.splice(at, 1);
  toast('Article retiré du panier');
}

/* Livraison : validation à la sortie du champ, erreur effacée dès la correction. */
const ship = reactive({ company: '', name: '', email: '', phone: '', address: '', zip: '', city: '' });
const touched = reactive<Record<string, boolean>>({});
const RULES: Record<keyof typeof ship, (v: string) => string> = {
  company: () => '',
  name: (v) => (v.trim().length < 2 ? 'Indiquez votre nom et prénom.' : ''),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Adresse e-mail incomplète (ex. nom@entreprise.fr).'),
  phone: (v) => (v.replace(/[\s.+-]/g, '').length >= 9 ? '' : 'Numéro de téléphone incomplet.'),
  address: (v) => (v.trim().length < 4 ? 'Indiquez l’adresse de livraison.' : ''),
  zip: (v) => (/^\d{5}$/.test(v.trim()) ? '' : 'Code postal à 5 chiffres.'),
  city: (v) => (v.trim().length < 2 ? 'Indiquez la ville.' : ''),
};
const errOf = (k: keyof typeof ship) => (touched[k] ? RULES[k](ship[k]) : '');
const shipOk = computed(() => (Object.keys(RULES) as (keyof typeof ship)[]).every((k) => !RULES[k](ship[k])));
function toPayment() {
  (Object.keys(RULES) as string[]).forEach((k) => (touched[k] = true));
  if (!shipOk.value) { document.querySelector<HTMLInputElement>('.inp.bad')?.focus(); return; }
  step.value = 3; window.scrollTo({ top: 0, behavior: 'smooth' });
}

const method = ref<'carte' | 'virement'>('carte');
const order = ref<{ number: string; items: CartItem[]; ttc: number; email: string } | null>(null);
function confirm() {
  order.value = { number: 'CC-' + new Date().getFullYear() + '-' + String(Math.floor(1000 + Math.random() * 9000)), items: [...store.cart], ttc: ttc.value, email: ship.email };
  store.cart = []; store.promo = ''; store.editing = null;
  step.value = 4; window.scrollTo({ top: 0, behavior: 'smooth' });
}
/** Fichier d'impression haute définition (3 600 × 1 560 px) du design. */
async function downloadPrint(i: CartItem, n: number) {
  const c = await renderDesign(i.design, i.color, 3, null, i.flat);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `cartocup-${order.value?.number ?? 'design'}-${n + 1}-impression.png`;
  a.click();
}
const go = (s: number) => { step.value = s; window.scrollTo({ top: 0, behavior: 'smooth' }); };
</script>

<template>
  <div class="wrap ck">
    <ol class="ck-steps" aria-label="Étapes de la commande">
      <li v-for="(s, i) in STEPS" :key="s" :class="{ on: step >= i + 1 }" :aria-current="step === i + 1 ? 'step' : undefined"><small>Étape {{ i + 1 }}</small><b>{{ s }}</b></li>
    </ol>

    <div v-if="step < 4 && !store.cart.length" class="empty card">
      <Icon name="cart" :size="34" />
      <h1 class="h-wide">Votre panier est vide</h1>
      <p class="muted">Créez votre gobelet en quelques clics : logo, coordonnées et QR code, avec l’aperçu en 3D.</p>
      <RouterLink to="/personnaliser" class="btn btn-primary btn-lg">Créer mon gobelet <Icon name="right" :size="18" /></RouterLink>
    </div>

    <div v-else-if="step < 4" class="ck-grid">
      <div>
        <!-- 1. Panier -->
        <template v-if="step === 1">
          <h1 class="h-wide">Votre panier</h1>
          <article v-for="i in store.cart" :key="i.id" class="item card">
            <img class="item-img" :src="i.thumb || '/img/gobelet-qr.jpg'" :alt="`Aperçu du gobelet ${FORMATS[i.format].label} personnalisé`" width="160" height="160" />
            <div class="item-body">
              <h2>Gobelet {{ FORMATS[i.format].label }} personnalisé</h2>
              <p class="muted">{{ i.summary }}</p>
              <div class="fld"><span :id="`f-${i.id}`">Format</span>
                <div class="chips" role="radiogroup" :aria-labelledby="`f-${i.id}`"><button v-for="(f, id) in FORMATS" :key="id" role="radio" :aria-checked="i.format === id" class="chip" :class="{ on: i.format === id }" @click="setFormat(i, id)">{{ f.label }}</button></div>
              </div>
              <div class="item-links"><button class="link" @click="edit(i)">Modifier mon design</button><button class="link danger" @click="removeItem(i)">Retirer du panier</button></div>
            </div>
            <div class="item-q">
              <span class="item-qty">Lot de {{ qtyFmt(i.qty) }} gobelets</span>
              <span v-if="i.flat" class="item-flat"><span class="dot" :style="{ background: i.flat }" />Aplat de couleur +{{ FLAT_PRICE_HT }} € HT</span>
              <b class="item-price">{{ euro2(priceOf(i)) }} HT</b>
            </div>
          </article>
          <div class="promo">
            <label class="fld grow">Code promo<input v-model="promoIn" class="inp" :class="{ bad: promoErr }" placeholder="Ex. PRO2027" autocomplete="off" @input="promoErr = ''" @keydown.enter="applyPromo" /></label>
            <button class="btn btn-outline btn-lg" @click="applyPromo">Appliquer le code</button>
          </div>
          <p v-if="promoErr" class="err" role="alert">{{ promoErr }}</p>
          <div class="next"><RouterLink to="/personnaliser" class="btn btn-outline btn-lg" @click="store.editing = null; store.design = null">Créer un autre gobelet</RouterLink><button class="btn btn-primary btn-lg" @click="go(2)">Passer à la livraison</button></div>
        </template>

        <!-- 2. Livraison -->
        <template v-else-if="step === 2">
          <h1 class="h-wide">Livraison</h1>
          <form class="card form" novalidate @submit.prevent="toPayment">
            <label class="fld full"><span>Société <span class="opt">(facultatif)</span></span><input v-model="ship.company" class="inp" autocomplete="organization" /></label>
            <label class="fld">Nom et prénom<input v-model="ship.name" class="inp" :class="{ bad: errOf('name') }" autocomplete="name" @blur="touched.name = true" /><span v-if="errOf('name')" class="err">{{ errOf('name') }}</span></label>
            <label class="fld">Téléphone<input v-model="ship.phone" class="inp" :class="{ bad: errOf('phone') }" type="tel" autocomplete="tel" @blur="touched.phone = true" /><span v-if="errOf('phone')" class="err">{{ errOf('phone') }}</span></label>
            <label class="fld full">E-mail<input v-model="ship.email" class="inp" :class="{ bad: errOf('email') }" type="email" autocomplete="email" @blur="touched.email = true" /><span v-if="errOf('email')" class="err">{{ errOf('email') }}</span><span v-else class="hint">Le BAT de votre gobelet vous sera envoyé à cette adresse.</span></label>
            <label class="fld full">Adresse<input v-model="ship.address" class="inp" :class="{ bad: errOf('address') }" autocomplete="street-address" @blur="touched.address = true" /><span v-if="errOf('address')" class="err">{{ errOf('address') }}</span></label>
            <label class="fld">Code postal<input v-model="ship.zip" class="inp" :class="{ bad: errOf('zip') }" inputmode="numeric" autocomplete="postal-code" maxlength="5" @blur="touched.zip = true" /><span v-if="errOf('zip')" class="err">{{ errOf('zip') }}</span></label>
            <label class="fld">Ville<input v-model="ship.city" class="inp" :class="{ bad: errOf('city') }" autocomplete="address-level2" @blur="touched.city = true" /><span v-if="errOf('city')" class="err">{{ errOf('city') }}</span></label>
            <fieldset class="full ship-opts">
              <legend>Mode de livraison</legend>
              <label v-for="(o, id) in SHIPPING" :key="id" class="pay-o" :class="{ on: store.shipping === id }"><input v-model="store.shipping" type="radio" :value="(id as ShippingId)" /><span><b>{{ o.label }}</b><small>{{ o.delay }}</small></span><strong>{{ o.ht ? '+' + euro2(o.ht) + ' HT' : 'Offerte' }}</strong></label>
            </fieldset>
            <div class="next full"><button type="button" class="btn btn-outline btn-lg" @click="go(1)">Retour au panier</button><button class="btn btn-primary btn-lg">Passer au paiement</button></div>
          </form>
        </template>

        <!-- 3. Paiement (démo) -->
        <template v-else>
          <h1 class="h-wide">Paiement</h1>
          <div class="demo card" role="note"><Icon name="lock" :size="20" /><p><b>Site de démonstration.</b> Aucun paiement n’est effectué et aucune donnée bancaire n’est demandée : la commande est simulée.</p></div>
          <fieldset class="card pay">
            <legend>Mode de paiement</legend>
            <label class="pay-o" :class="{ on: method === 'carte' }"><input v-model="method" type="radio" value="carte" /><span><b>Carte bancaire</b><small>Paiement sécurisé à la validation du BAT</small></span></label>
            <label class="pay-o" :class="{ on: method === 'virement' }"><input v-model="method" type="radio" value="virement" /><span><b>Virement bancaire</b><small>Coordonnées bancaires envoyées avec le BAT</small></span></label>
          </fieldset>
          <p class="muted ship-sum">{{ SHIPPING[store.shipping].label }} ({{ SHIPPING[store.shipping].delay.toLowerCase() }}) à {{ ship.name }}, {{ ship.address }}, {{ ship.zip }} {{ ship.city }} · <button class="link" @click="go(2)">modifier</button></p>
          <div class="next"><button class="btn btn-outline btn-lg" @click="go(2)">Retour</button><button class="btn btn-primary btn-lg" @click="confirm">Valider la commande (démo) · {{ euro2(ttc) }}</button></div>
        </template>
      </div>

      <aside class="recap-col">
        <section class="card recap">
          <h2>Récapitulatif</h2>
          <div v-for="i in store.cart" :key="i.id" class="recap-i">
            <img :src="i.thumb || '/img/gobelet-qr.jpg'" alt="" width="52" height="52" />
            <span><b>Gobelet {{ FORMATS[i.format].label }} personnalisé</b><small>{{ qtyFmt(i.qty) }} gobelets · {{ i.flat ? 'aplat de couleur' : 'carton ' + COLORS[i.color].label.toLowerCase() }}</small></span>
          </div>
          <dl>
            <div><dt>Sous-total HT</dt><dd>{{ euro2(subtotal) }} HT</dd></div>
            <div v-if="discount"><dt>Code {{ store.promo }}</dt><dd>− {{ euro2(discount) }}</dd></div>
            <div><dt>TVA (20 %)</dt><dd>{{ euro2(tva) }}</dd></div>
            <div><dt>{{ SHIPPING[store.shipping].label }}<small>{{ SHIPPING[store.shipping].delay }}</small></dt><dd>{{ shipHT ? euro2(shipHT) + ' HT' : 'Offerte' }}</dd></div>
          </dl>
          <div class="recap-tot"><span>Total TTC</span><b>{{ euro2(ttc) }}</b></div>
          <span v-if="hasOffer" class="badge">Offre pro · huit centimes le gobelet</span>
        </section>
        <section class="card reass"><b>Paiement sécurisé</b><b>Fabrication française</b><b>Livraison partout en France</b><b>BAT envoyé avant impression</b></section>
      </aside>
    </div>

    <!-- 4. Confirmation -->
    <div v-else-if="order" class="done card">
      <span class="done-ic"><Icon name="check" :size="30" /></span>
      <h1 class="h-wide">Merci, votre commande est enregistrée</h1>
      <p class="muted">Commande <b>{{ order.number }}</b> · {{ euro2(order.ttc) }} TTC. Dans la version réelle, le BAT de votre gobelet serait envoyé à <b>{{ order.email }}</b> avant impression.</p>
      <p class="demo-tag">Démo : aucune commande n’a été transmise et aucun paiement n’a été effectué.</p>
      <div class="done-items">
        <div v-for="(i, n) in order.items" :key="i.id" class="done-i">
          <img :src="i.thumb" alt="" width="96" height="96" />
          <span><b>Gobelet {{ FORMATS[i.format].label }} · {{ qtyFmt(i.qty) }}</b><small>{{ COLORS[i.color].label }}</small></span>
          <button class="btn btn-outline" @click="downloadPrint(i, n)"><Icon name="download" :size="18" />Fichier d’impression</button>
        </div>
      </div>
      <RouterLink to="/" class="btn btn-primary btn-lg">Retour à l’accueil</RouterLink>
    </div>
    <div v-else class="empty card"><h1 class="h-wide">Commande introuvable</h1><RouterLink to="/" class="btn btn-primary">Retour à l’accueil</RouterLink></div>
  </div>
</template>

<style scoped>
.ck{padding:40px 0 80px}
.ck-steps{list-style:none;padding:0;margin:0 0 44px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
.ck-steps li{border-top:3px solid #7C8DB5;padding-top:14px;display:flex;flex-direction:column}
.ck-steps li.on{border-color:var(--blue)}
.ck-steps small{font-size:13px;color:var(--muted)}
.ck-steps b{font-size:17px}
.ck-grid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:24px;align-items:start}
h1{font-size:clamp(30px,4vw,44px);margin:0 0 24px}
.item{display:grid;grid-template-columns:140px minmax(0,1fr) 252px;gap:24px;padding:28px;margin-bottom:16px}
.item-img{width:140px;height:140px;object-fit:cover;border-radius:var(--r);border:1px solid var(--line-2);background:#EEF2FB}
.item-body h2{margin:0 0 6px;font-size:21px;font-stretch:112%}
.item-body p{margin:0 0 14px;font-size:14px}
.item-links{display:flex;flex-wrap:wrap;gap:8px 24px;margin-top:16px;white-space:nowrap}
.item-q{display:flex;flex-direction:column;align-items:flex-end;gap:16px}
.item-q .chips{justify-content:flex-end}
.item-price{font-size:22px}
.promo{display:flex;gap:10px;align-items:flex-end;margin-top:28px}
.grow{flex:1}
.next{display:flex;justify-content:flex-end;gap:12px;margin-top:24px;flex-wrap:wrap}
.form{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:28px}
.full{grid-column:1/-1}
.opt,.hint{font-weight:500;color:var(--muted);font-size:13px}
.demo{display:flex;gap:12px;align-items:flex-start;padding:16px 18px;margin-bottom:16px;background:#FFF8E6;border-color:#F2D58A;color:#5A4300}
.demo p{margin:0;font-size:14.5px}
.pay{border:1px solid var(--line-2);padding:20px;margin:0;display:flex;flex-direction:column;gap:10px}
.pay legend{font-weight:700;padding:0 6px}
.pay-o{display:flex;gap:14px;align-items:center;border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;cursor:pointer;min-height:64px}
.pay-o.on{border-color:var(--blue);box-shadow:inset 0 0 0 1px var(--blue)}
.pay-o input{accent-color:var(--blue);width:20px;height:20px}
.pay-o span{display:flex;flex-direction:column;flex:1}
.pay-o strong{font-size:15px;white-space:nowrap}
.ship-opts{border:0;padding:0;margin:4px 0 0;display:flex;flex-direction:column;gap:10px}
.ship-opts legend{font-weight:700;margin-bottom:8px;padding:0}
.item-qty{font-weight:650}
.item-flat{display:flex;align-items:center;gap:6px;font-size:14px;color:var(--muted)}
.dot{width:14px;height:14px;border-radius:50%;border:1px solid rgba(0,0,0,.15)}
dt small{display:block;font-size:12.5px}
.pay-o small{color:var(--muted);font-size:13.5px}
.ship-sum{font-size:14px;margin:16px 0 0}
.recap-col{display:flex;flex-direction:column;gap:16px;position:sticky;top:96px}
.recap{padding:26px}
.recap h2{margin:0 0 16px;font-size:21px;font-stretch:112%}
.recap-i{display:flex;gap:12px;align-items:center;padding-bottom:16px;border-bottom:1px solid var(--line-2);margin-bottom:12px}
.recap-i img{width:52px;height:52px;object-fit:cover;border-radius:8px;background:#EEF2FB}
.recap-i span{display:flex;flex-direction:column;font-size:14.5px}
.recap-i small{color:var(--muted);font-size:13px}
dl{margin:0;display:flex;flex-direction:column;gap:8px;padding-bottom:16px;border-bottom:1px solid var(--line-2)}
dl div{display:flex;justify-content:space-between;font-size:14.5px}
dt{color:var(--muted)}dd{margin:0}
.recap-tot{display:flex;justify-content:space-between;align-items:baseline;padding:16px 0 10px}
.recap-tot span{font-weight:700}
.recap-tot b{font-size:30px;font-stretch:112%}
.badge{display:inline-block;background:var(--blue);color:#fff;font-size:12.5px;font-weight:700;padding:3px 9px;border-radius:5px}
.reass{padding:22px 24px;display:flex;flex-direction:column;gap:12px;font-size:15px}
.empty,.done{padding:48px 32px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;max-width:720px;margin:0 auto}
.empty h1,.done h1{margin:8px 0 0;font-size:clamp(26px,3.4vw,36px)}
.empty p,.done p{margin:0 0 8px;max-width:520px}
.done-ic{width:64px;height:64px;border-radius:50%;background:#DCF5E6;color:var(--ok);display:flex;align-items:center;justify-content:center}
.demo-tag{font-size:13.5px;background:#FFF8E6;border:1px solid #F2D58A;color:#5A4300;border-radius:8px;padding:8px 12px}
.done-items{width:100%;display:flex;flex-direction:column;gap:10px;margin:8px 0 16px}
.done-i{display:flex;align-items:center;gap:14px;border:1px solid var(--line-2);border-radius:var(--r);padding:10px 14px;text-align:left}
.done-i img{width:64px;height:64px;object-fit:cover;border-radius:8px}
.done-i span{flex:1;display:flex;flex-direction:column}
.done-i small{color:var(--muted)}
@media (max-width:980px){.ck-grid{grid-template-columns:1fr}.recap-col{position:static}.item{grid-template-columns:110px minmax(0,1fr)}.item-img{width:110px;height:110px}.item-q{grid-column:1/-1;align-items:flex-start;max-width:none}.item-q .chips{justify-content:flex-start}}
@media (max-width:640px){
  .ck{padding:24px 0 60px}
  .ck-steps{gap:8px;margin-bottom:28px}.ck-steps b{font-size:13px}.ck-steps small{font-size:11px}
  .item{grid-template-columns:1fr;padding:18px}.item-img{width:100%;height:180px}
  .form{grid-template-columns:1fr;padding:18px}
  .promo{flex-direction:column;align-items:stretch}
  .next .btn{width:100%}
  .done-i{flex-wrap:wrap}.done-i .btn{width:100%}
}
</style>
