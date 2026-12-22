import { createRouter, createWebHistory } from 'vue-router';
import Home from './pages/Home.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home, meta: { title: 'CartoCup — Gobelets personnalisés pour professionnels' } },
    { path: '/personnaliser', component: () => import('./pages/Configurator.vue'), meta: { title: 'Créez votre gobelet — CartoCup', bare: true } },
    { path: '/studio', component: () => import('./pages/Configurator.vue'), props: { studio: true }, meta: { title: 'Studio — CartoCup', bare: true, noHeader: true } },
    { path: '/panier', component: () => import('./pages/Cart.vue'), meta: { title: 'Votre panier — CartoCup', bare: true, checkout: true } },
    { path: '/:p(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, _from, saved) {
    if (saved) return saved;
    if (to.hash) return { el: to.hash, top: 84, behavior: 'smooth' };
    return { top: 0 };
  },
});
router.afterEach((to) => { document.title = String(to.meta.title ?? 'CartoCup'); });
