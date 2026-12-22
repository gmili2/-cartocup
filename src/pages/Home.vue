<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import Cup3D from '../components/Cup3D.vue';
import Icon from '../components/Icon.vue';
import { FAQ, type FormatId, PRICES, qtyFmt, type Qty, SPECS, TESTIMONIALS, TRUST } from '../config';
import { readAsDataURL } from '../design/design';
import { store } from '../store';

const router = useRouter();
const hero = ref<InstanceType<typeof Cup3D>>();
const playing = ref(true);
const togglePlay = () => { playing.value = !playing.value; hero.value?.setAuto(playing.value); };

/* « Créez votre gobelet personnalisé » : logo + texte + quantité, aperçu en direct. */
const logo = ref<string | null>(null);
const logoName = ref('');
const text = ref('');
const qty = ref<Qty>(3000);
const logoErr = ref('');
const quick = computed(() => ({ logo: logo.value, text: text.value.trim() }));
async function pick(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0];
  logoErr.value = '';
  if (!f) return;
  if (!/^image\/(png|jpe?g|svg\+xml|webp)$/.test(f.type)) { logoErr.value = 'Format non pris en charge : choisissez un PNG, JPG ou SVG.'; return; }
  if (f.size > 8 * 1024 * 1024) { logoErr.value = 'Fichier trop lourd (8 Mo maximum).'; return; }
  logo.value = await readAsDataURL(f);
  logoName.value = f.name;
}
function start() {
  store.quick = { logo: logo.value, text: text.value.trim() };
  store.design = null; store.editing = null; store.qty = qty.value;
  router.push('/personnaliser');
}
function customize(f?: FormatId, q?: Qty) {
  if (f) store.format = f;
  if (q) store.qty = q;
  router.push('/personnaliser');
}

/* Carrousel « métiers ». */
const rail = ref<HTMLDivElement>();
const slide = (d: number) => rail.value?.scrollBy({ left: d * (rail.value.clientWidth * 0.8), behavior: 'smooth' });
const METIERS = [
  ['metier-coiffure', 'Salon de coiffure', 'Gobelets personnalisés dans un salon de coiffure'],
  ['metier-cafe', 'Café et restaurant', 'Gobelets personnalisés sur le comptoir d’un café'],
  ['metier-agence', 'Agence immobilière', 'Gobelet personnalisé à l’accueil d’une agence immobilière'],
  ['gobelet-qr', 'Logo et QR code', 'Gobelet avec logo, QR code, téléphone et site web'],
  ['formats', '18 cl et 10 cl', 'Gobelets personnalisés 18 cl et 10 cl'],
];
const open = ref(0);
</script>

<template>
  <!-- Héros -->
  <section class="hero">
    <div class="wrap hero-in">
      <div>
        <p class="eyebrow">Fabrication française · Gobelets pour professionnels</p>
        <h1 class="h-wide">Votre gobelet.<br />Votre image.<br /><span class="nw">Votre <span class="hl">signature</span></span></h1>
        <p class="lead">Transformez chaque pause café en une occasion de valoriser votre image. Des gobelets personnalisés à votre identité, fabriqués en France.</p>
        <div class="row">
          <RouterLink to="/personnaliser" class="btn btn-bright btn-lg">Créer mon gobelet <Icon name="right" :size="18" /></RouterLink>
          <RouterLink to="/#savoir-faire" class="btn btn-ghost-d btn-lg">Découvrir notre savoir-faire</RouterLink>
        </div>
        <ul class="ticks"><li>Qualité premium</li><li>Personnalisation en ligne</li><li>Livraison rapide</li></ul>
      </div>
      <div class="hero-cup">
        <div class="hero-cup-h"><span>Gobelet 18 cl · vue 360°</span><button class="btn btn-ghost-d" :aria-pressed="!playing" @click="togglePlay"><Icon :name="playing ? 'pause' : 'play'" :size="16" />{{ playing ? 'Pause' : 'Lecture' }}</button></div>
        <div class="hero-cup-v"><Cup3D ref="hero" format="18" color="blanc" :auto="true" label="Gobelet 18 cl personnalisé" /></div>
        <p class="hero-cup-f">Faites glisser le gobelet pour le tourner, ou utilisez les flèches du clavier.</p>
      </div>
    </div>
  </section>

  <!-- Création rapide -->
  <section class="quick-sec">
    <div class="wrap">
      <div class="quick card">
        <div class="quick-prev">
          <span class="quick-lbl">Aperçu en direct</span>
          <div class="quick-cup"><Cup3D format="18" color="blanc" :quick="quick" label="Aperçu de votre gobelet" /></div>
        </div>
        <div class="quick-form">
          <h2 class="h-wide">Créez votre gobelet personnalisé</h2>
          <p class="muted">Visualisez votre création en quelques clics.</p>
          <div class="quick-grid">
            <div class="fld">
              <span id="lbl-logo">1. Votre logo</span>
              <label class="btn btn-outline upload" for="quick-logo"><span class="up-name">{{ logoName || 'Importer un logo' }}</span><Icon name="upload" :size="18" /></label>
              <input id="quick-logo" class="sr" type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" aria-labelledby="lbl-logo" @change="pick" />
              <span v-if="logoErr" class="err" role="alert">{{ logoErr }}</span><span v-else class="hint">PNG, JPG ou SVG</span>
            </div>
            <label class="fld">2. Votre texte<input v-model="text" class="inp" maxlength="40" placeholder="Ex. Salon Lumière" /></label>
          </div>
          <div class="quick-foot">
            <div class="fld"><span id="lbl-q">Quantité</span>
              <div class="chips" role="radiogroup" aria-labelledby="lbl-q">
                <button v-for="q in [1000, 3000, 5000] as const" :key="q" role="radio" :aria-checked="qty === q" class="chip" :class="{ on: qty === q }" @click="qty = q">{{ qtyFmt(q) }} gobelets</button>
              </div>
            </div>
            <button class="btn btn-outline btn-lg" @click="start">Voir le résultat <Icon name="right" :size="18" /></button>
          </div>
        </div>
      </div>
      <ul class="feats">
        <li><b>Fabrication française</b><span>Une production de qualité</span></li>
        <li><b>Accompagnement dédié</b><span>Un conseil sur mesure</span></li>
        <li><b>Livraison rapide</b><span>Partout en France</span></li>
        <li><b>Paiement sécurisé</b><span>En toute confiance</span></li>
      </ul>
    </div>
  </section>

  <!-- Métiers -->
  <section id="realisations" class="sec">
    <div class="wrap">
      <div class="sec-h">
        <div><h2 class="h-wide">Des gobelets à l’image<br />de chaque métier</h2><p class="muted">Salons, cafés, agences, garages : votre logo accompagne chaque client.</p></div>
        <div class="row"><button class="btn btn-outline" @click="slide(-1)">Précédent</button><button class="btn btn-outline" @click="slide(1)">Suivant</button></div>
      </div>
      <div ref="rail" class="rail" tabindex="0" aria-label="Réalisations">
        <figure v-for="[img, t, alt] in METIERS" :key="img"><img :src="`/img/${img}.jpg`" :alt="alt" loading="lazy" width="1100" height="825" /><figcaption>{{ t }}</figcaption></figure>
      </div>
    </div>
  </section>

  <!-- QR code -->
  <section class="dark-sec">
    <div class="wrap split">
      <img class="split-img" src="/img/gobelet-qr.jpg" alt="Gobelet personnalisé avec logo et QR code" loading="lazy" width="1100" height="825" />
      <div>
        <p class="eyebrow">Plus d’impact</p>
        <h2 class="h-wide">Un QR code sur vos gobelets, pour aller plus loin</h2>
        <p class="lead">Vos clients scannent leur gobelet et arrivent directement là où vous le souhaitez.</p>
        <ul class="qr-list"><li>Votre site Internet</li><li>Vos offres et actualités</li><li>Votre carte de fidélité</li><li>Vos réseaux sociaux</li></ul>
        <RouterLink to="/personnaliser" class="btn btn-ghost-d">Ajouter mon QR code <Icon name="right" :size="18" /></RouterLink>
      </div>
    </div>
  </section>

  <!-- Savoir-faire -->
  <section id="savoir-faire" class="sec">
    <div class="wrap">
      <p class="eyebrow b">Notre savoir-faire</p>
      <h2 class="h-wide big">Gagnez du <span class="hl">temps</span><br />à chaque commande</h2>
      <p class="muted narrow">Vous commandez, nous fabriquons, nous livrons directement chez vous, sans aucun déplacement.</p>
      <ol class="steps">
        <li class="on"><small>Étape 1</small><b>Créer</b><span>Logo, coordonnées et QR code : faites tourner votre gobelet en 3D pour vérifier chaque face.</span></li>
        <li><small>Étape 2</small><b>Fabriquer</b><span>Vos gobelets sont imprimés et fabriqués en France.</span></li>
        <li><small>Étape 3</small><b>Livrer</b><span>Vous recevez votre commande directement, partout en France.</span></li>
      </ol>
    </div>
  </section>

  <!-- Produits -->
  <section id="produits" class="sec">
    <div class="wrap">
      <p class="eyebrow b">Nos produits</p>
      <h2 class="h-wide">Deux formats, pour chaque café servi</h2>
      <p class="muted">En blanc, kraft ou noir, avec votre logo sur tout le tour du gobelet.</p>
      <div class="prods">
        <article v-for="f in (['18', '10'] as const)" :key="f" class="prod card">
          <svg class="prod-svg" :viewBox="f === '18' ? '0 0 160 100' : '0 0 160 100'" aria-hidden="true">
            <g v-if="f === '18'"><path d="M52 12h56l-7 76H59z" fill="none" stroke="#9AA8C7" stroke-width="2" /><path d="M54.6 32h50.8l-1.8 20H56.4z" fill="none" stroke="#0034AA" stroke-width="4" /><path d="M124 12v76M120 12h8M120 88h8" stroke="#9AA8C7" stroke-width="2" /></g>
            <g v-else><path d="M58 34h44l-5.5 54h-33z" fill="none" stroke="#9AA8C7" stroke-width="2" /><path d="M59.8 48h40.4l-1.5 14H61.3z" fill="none" stroke="#0034AA" stroke-width="4" /><path d="M116 34v54M112 34h8M112 88h8" stroke="#9AA8C7" stroke-width="2" /></g>
            <text :x="f === '18' ? 134 : 126" :y="f === '18' ? 54 : 65" font-size="11" font-weight="700" fill="#0A1F4D">{{ f }} cl</text>
          </svg>
          <h3>{{ f }} cl</h3>
          <p class="muted">{{ f === '18' ? 'Café allongé, thé, boissons.' : 'Expresso, accueil client.' }} À partir de {{ PRICES[f][1000] }} € HT les 1 000.</p>
          <button class="link" @click="customize(f)">Personnaliser le {{ f }} cl</button>
        </article>
      </div>
      <div class="spec-grid">
        <div>
          <h3 class="h3">Fiche technique</h3>
          <div class="spec card">
            <div class="spec-r th"><span>Caractéristique</span><span>18 cl</span><span>10 cl</span></div>
            <div v-for="r in SPECS" :key="r[0]" class="spec-r"><span class="muted">{{ r[0] }}</span><span>{{ r[1] }}</span><span>{{ r[2] }}</span></div>
          </div>
        </div>
        <div>
          <h3 class="h3">Commander en confiance</h3>
          <div class="trust"><div v-for="[t, d] in TRUST" :key="t" class="card"><b>{{ t }}</b><span class="muted">{{ d }}</span></div></div>
        </div>
      </div>
    </div>
  </section>

  <!-- Offre -->
  <section class="dark-sec">
    <div class="wrap offer">
      <div><p class="eyebrow">Offre professionnels</p><h2 class="h-wide">3 000 gobelets personnalisés</h2><p class="lead">Soit huit centimes le gobelet.</p></div>
      <div class="offer-card"><small>Prix de l’offre</small><p><b>{{ PRICES['18'][3000] }} €</b> HT</p><button class="btn btn-bright btn-block" @click="customize('18', 3000)">Profiter de l’offre <Icon name="right" :size="18" /></button></div>
    </div>
  </section>

  <!-- Avis (seulement s'il y a de vrais avis) -->
  <section v-if="TESTIMONIALS.length" class="sec">
    <div class="wrap">
      <p class="eyebrow b">Ils nous font confiance</p><h2 class="h-wide">Ce que disent nos clients</h2>
      <div class="avis"><blockquote v-for="a in TESTIMONIALS" :key="a.name" class="card"><p>« {{ a.text }} »</p><footer><b>{{ a.name }}</b><span class="muted">{{ a.role }}</span></footer></blockquote></div>
    </div>
  </section>

  <section class="sec">
    <div class="wrap">
      <h2 class="h-wide">Idéal pour de nombreux professionnels</h2>
      <ul class="pros"><li v-for="p in ['Coiffeurs', 'Instituts de beauté', 'Avocats et professions libérales', 'Agences immobilières', 'Garages et concessions', 'Commerces et services']" :key="p" class="card">{{ p }}</li></ul>
    </div>
  </section>

  <!-- FAQ -->
  <section id="faq" class="sec">
    <div class="wrap faq">
      <h2 class="h-wide">Questions fréquentes</h2>
      <div>
        <div v-for="([q, a], i) in FAQ" :key="q" class="faq-i">
          <h3><button :aria-expanded="open === i" :aria-controls="`faq-${i}`" @click="open = open === i ? -1 : i">{{ q }}<Icon :name="open === i ? 'minus' : 'plus'" /></button></h3>
          <p v-show="open === i" :id="`faq-${i}`">{{ a }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.row{display:flex;gap:12px;flex-wrap:wrap}
.eyebrow{margin:0 0 14px;font-size:13px;font-weight:700;color:var(--sky)}
.eyebrow.b{color:var(--blue)}
.lead{font-size:17px;color:#C9D5F0;max-width:520px;margin:0 0 28px}
.hero{background:var(--navy);color:#F5F7FC;padding:64px 0 140px}
.hero-in{display:grid;grid-template-columns:1.05fr 1fr;gap:48px;align-items:center}
.hero h1{font-size:clamp(38px,5.2vw,68px);margin:0 0 22px}
.nw{white-space:nowrap}
.ticks{list-style:none;padding:0;margin:26px 0 0;display:flex;gap:22px;flex-wrap:wrap;font-size:14px;font-weight:600;color:#DDE6FA}
.hero-cup{background:#13306E;border-radius:22px;padding:22px;box-shadow:0 30px 60px -30px rgba(0,0,0,.6)}
.hero-cup-h{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#C9D5F0;font-weight:600}
.hero-cup-v{height:440px}
.hero-cup-f{text-align:center;font-size:13px;color:#B8C6E6;margin:4px 0 0}
.quick-sec{background:linear-gradient(var(--navy) 0 90px,var(--bg) 90px);margin-top:-90px;padding-bottom:40px}
.quick{display:grid;grid-template-columns:300px 1fr;overflow:hidden}
.quick-prev{background:#E4EBFA;padding:20px;display:flex;flex-direction:column;align-items:center}
.quick-lbl{font-size:13px;font-weight:600;color:var(--muted)}
.quick-cup{width:100%;height:240px}
.quick-form{padding:28px 32px}
.quick-form h2{margin:0;font-size:26px}
.quick-form>p{margin:6px 0 20px}
.quick-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding-bottom:20px;border-bottom:1px solid var(--line-2)}
.upload{justify-content:space-between;width:100%;cursor:pointer}
.up-name{overflow:hidden;text-overflow:ellipsis}
.hint{font-size:13px;color:var(--muted);font-weight:500}
.quick-foot{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;padding-top:18px}
.feats{list-style:none;padding:0;margin:36px 0 0;display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
.feats li{border-top:1px solid var(--line);padding-top:16px;display:flex;flex-direction:column;gap:4px}
.feats span{color:var(--muted);font-size:14px}
.sec{padding:72px 0}
.sec h2{font-size:clamp(28px,3.4vw,40px);margin:0 0 12px}
.sec h2.big{font-size:clamp(32px,4vw,48px)}
.sec-h{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;margin-bottom:28px}
.sec-h p{margin:0}
.narrow{max-width:520px}
.rail{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - 3 * 20px) / 4);gap:20px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:4px}
.rail::-webkit-scrollbar{display:none}
.rail figure{margin:0;scroll-snap-align:start}
.rail img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:var(--r-lg)}
.rail figcaption{font-weight:700;font-size:14px;margin-top:10px}
.dark-sec{background:var(--navy);color:#F5F7FC;padding:88px 0;border-radius:28px 28px 0 0}
.dark-sec+.sec,.dark-sec+section{border-radius:28px 28px 0 0;margin-top:-28px;background:var(--bg);position:relative}
.dark-sec h2{font-size:clamp(28px,3.4vw,40px);margin:0 0 16px;color:#fff}
.split{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}
.split-img{border-radius:var(--r-lg);aspect-ratio:4/3;object-fit:cover;width:100%}
.qr-list{list-style:none;padding:0;margin:0 0 28px;display:grid;grid-template-columns:1fr 1fr}
.qr-list li{border-top:1px solid rgba(255,255,255,.16);padding:12px 0;font-weight:650;font-size:15px}
.steps{list-style:none;padding:0;margin:40px 0 0;display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.steps li{border-top:3px solid #7C8DB5;padding-top:16px;display:flex;flex-direction:column;gap:6px}
.steps li.on{border-color:var(--blue)}
.steps small{font-size:13px;color:var(--muted)}
.steps b{font-size:20px}
.steps span{color:var(--muted);font-size:15px}
.prods{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:32px 0 64px}
.prod{padding:28px}
.prod-svg{width:180px;height:110px;margin:0 auto 12px;display:block}
.prod h3{margin:0 0 6px;font-size:20px}
.prod p{margin:0 0 14px}
.spec-grid{display:grid;grid-template-columns:1.4fr 1fr;gap:40px}
.h3{font-size:22px;margin:0 0 16px;font-stretch:112%}
.spec{overflow:hidden}
.spec-r{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:12px;padding:14px 18px;border-top:1px solid var(--line-2);font-size:14px}
.spec-r.th{background:#E4EBFA;font-weight:700;border:0;font-size:13px}
.trust{display:flex;flex-direction:column;gap:12px}
.trust .card{padding:16px 18px;display:flex;flex-direction:column;gap:4px;font-size:15px}
.trust span{font-size:14px}
.offer{display:grid;grid-template-columns:1fr 360px;gap:40px;align-items:center}
.offer .lead{margin:0}
.offer-card{background:#163a82;border-radius:var(--r-lg);padding:24px;border:1px solid rgba(255,255,255,.1)}
.offer-card small{color:#C9D5F0;font-weight:600}
.offer-card p{margin:6px 0 18px;font-size:18px;color:#C9D5F0;font-weight:700}
.offer-card p b{font-size:52px;color:#fff;font-stretch:110%;margin-right:6px}
.avis{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:28px}
.avis blockquote{margin:0;padding:22px}
.avis footer{display:flex;flex-direction:column;font-size:14px}
.pros{list-style:none;padding:0;margin:28px 0 0;display:grid;grid-template-columns:repeat(6,1fr);gap:14px}
.pros li{padding:18px;font-weight:700;min-height:96px}
.faq{display:grid;grid-template-columns:1fr 2fr;gap:40px}
.faq-i{border-top:1px solid var(--line)}
.faq-i:last-child{border-bottom:1px solid var(--line)}
.faq-i h3{margin:0}
.faq-i button{width:100%;display:flex;justify-content:space-between;align-items:center;gap:16px;background:none;border:0;padding:18px 0;font-weight:700;font-size:17px;text-align:left;color:var(--navy);min-height:56px}
.faq-i p{margin:0 0 18px;color:var(--muted);max-width:620px}
@media (max-width:1000px){
  .hero-in,.split,.offer,.spec-grid,.faq{grid-template-columns:1fr}
  .hero{padding:40px 0 120px}
  .hero-cup-v{height:340px}
  .quick{grid-template-columns:1fr}
  .rail{grid-auto-columns:72%}
  .pros{grid-template-columns:repeat(3,1fr)}
  .feats{grid-template-columns:1fr 1fr}
}
@media (max-width:640px){
  .quick-grid,.prods,.steps,.avis{grid-template-columns:1fr}
  .quick-form{padding:22px 18px}
  .pros{grid-template-columns:1fr 1fr}
  .qr-list{grid-template-columns:1fr}
  .sec{padding:52px 0}
  .dark-sec{padding:64px 0}
  .quick-foot .btn{width:100%}
}
</style>
