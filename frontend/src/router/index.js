import { createRouter, createWebHistory } from 'vue-router';
import { loadUser } from '../composables/useAuth.js';

import HomeView from '../views/HomeView.vue';
import LoginView from '../views/LoginView.vue';
import RegisterView from '../views/RegisterView.vue';
import ProfileView from '../views/ProfileView.vue';
import CollectionView from '../views/CollectionView.vue';
import ExchangesView from '../views/ExchangesView.vue';
import CardDetailView from '../views/CardDetailView.vue';
import MarketView from '../views/MarketView.vue';
import AuctionsView from '../views/AuctionsView.vue';
import PlayersView from '../views/PlayersView.vue';
import PlayerProfileView from '../views/PlayerProfileView.vue';
import LeaderboardView from '../views/LeaderboardView.vue';
import HistoryView from '../views/HistoryView.vue';
import NotFoundView from '../views/NotFoundView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: RegisterView, meta: { guestOnly: true } },
    { path: '/profile', name: 'profile', component: ProfileView, meta: { requiresAuth: true } },
    { path: '/marche', name: 'market', component: MarketView, meta: { requiresAuth: true } },
    { path: '/marche/:id', name: 'auction', component: AuctionsView, meta: { requiresAuth: true } },
    { path: '/collection', name: 'collection', component: CollectionView, meta: { requiresAuth: true } },
    { path: '/echanges', name: 'exchanges', component: ExchangesView, meta: { requiresAuth: true } },
    { path: '/collection/:id', name: 'card-detail', component: CardDetailView, meta: { requiresAuth: true } },
    // même page pour une carte d'un autre joueur (vitrines, collections publiques)
    { path: '/carte/:id', name: 'card', component: CardDetailView, meta: { requiresAuth: true } },
    { path: '/joueurs', name: 'players', component: PlayersView, meta: { requiresAuth: true } },
    { path: '/joueurs/:id', name: 'player', component: PlayerProfileView, meta: { requiresAuth: true } },
    { path: '/classement', name: 'leaderboard', component: LeaderboardView, meta: { requiresAuth: true } },
    { path: '/historique', name: 'history', component: HistoryView, meta: { requiresAuth: true } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
  ],
});

router.beforeEach(async (to) => {
  const user = await loadUser();

  if (to.meta.requiresAuth && !user) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (to.meta.guestOnly && user) {
    return { name: 'home' };
  }
});

export default router;