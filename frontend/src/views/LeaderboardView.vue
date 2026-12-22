<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { fetchLeaderboard } from '../services/players.service.js';
import { useAuth } from '../composables/useAuth.js';

const router = useRouter();
const { user } = useAuth();

const board = ref(null);
const loading = ref(true);
const error = ref('');

async function load() {
  loading.value = true;
  try {
    const res = await fetchLeaderboard();
    if (res.status === 401) {
      router.push({ name: 'login', query: { redirect: '/classement' } });
      return;
    }
    if (!res.ok) {
      error.value = res.data?.error ?? 'Impossible de charger le classement.';
      return;
    }
    error.value = '';
    board.value = res.data;
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
}
onMounted(load);

const nf = new Intl.NumberFormat('fr-FR');
const RARITY_LABELS = { commun: 'Commun', rare: 'Rare', or: 'Or', platine: 'Platine', diamant: 'Diamant' };

const points = computed(() => Object.entries(board.value?.criteria?.points ?? {})
    .map(([key, value]) => ({ key, label: RARITY_LABELS[key] ?? key, value })));

// les rangs partagés s'affichent « 2e ex æquo »
const tied = computed(() => {
  const counts = new Map();
  for (const p of board.value?.players ?? []) counts.set(p.rank, (counts.get(p.rank) ?? 0) + 1);
  return counts;
});

const updatedAt = computed(() => (board.value?.updatedAt
    ? new Date(board.value.updatedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : ''));

const medal = (rank) => ({ 1: '🥇', 2: '🥈', 3: '🥉' }[rank] ?? '');
</script>

<template>
  <section class="board">
    <header class="heading">
      <h1>Classement</h1>
      <p>Compare ta collection à celle des autres joueurs.</p>
    </header>

    <p v-if="loading && !board" class="state">Chargement du classement…</p>
    <p v-else-if="error" class="state state--error" role="alert">{{ error }}</p>

    <template v-else-if="board">
      <aside class="rules">
        <h2>Comment sont calculés les points ?</h2>
        <ul class="points">
          <li v-for="p in points" :key="p.key" :class="`rarity-${p.key}`">
            <span>{{ p.label }}</span><strong>{{ p.value }} pt{{ p.value > 1 ? 's' : '' }}</strong>
          </li>
        </ul>
        <p>{{ board.criteria.description }}</p>
        <p class="updated">
          Mis à jour à {{ updatedAt }}
          <button type="button" class="refresh" :disabled="loading" @click="load">Actualiser</button>
        </p>
      </aside>

      <p v-if="!board.players.length" class="state">Aucun joueur pour l'instant.</p>
      <table v-else class="table">
        <thead>
          <tr>
            <th scope="col">Rang</th>
            <th scope="col">Joueur</th>
            <th scope="col" class="num">Points</th>
            <th scope="col" class="num">Cartes différentes</th>
            <th scope="col" class="num">Cartes</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="player in board.players" :key="player.id" :class="{ me: player.id === user?.id }">
            <td class="rank">
              <span aria-hidden="true">{{ medal(player.rank) }}</span>
              {{ player.rank }}<sup>{{ player.rank === 1 ? 'er' : 'e' }}</sup>
              <small v-if="tied.get(player.rank) > 1">ex æquo</small>
            </td>
            <td>
              <RouterLink :to="player.id === user?.id ? '/profile' : { name: 'player', params: { id: player.id } }" class="name">
                {{ player.username }}
              </RouterLink>
              <em v-if="player.id === user?.id"> (toi)</em>
            </td>
            <td class="num strong">{{ nf.format(player.score) }}</td>
            <td class="num">{{ nf.format(player.uniqueCards) }}</td>
            <td class="num">{{ nf.format(player.totalCards) }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </section>
</template>

<style scoped>
.board { width: 100%; max-width: 1000px; align-self: start; display: grid; gap: 20px; }
.heading h1 { margin: 0; font-size: 2.6rem; font-weight: 800; }
.heading p { margin: 10px 0 0; color: var(--muted); font-size: .9rem; }

.rules { padding: 16px 20px; border: 1px solid var(--border); border-radius: 14px; background: var(--panel); font-size: .8rem; }
.rules h2 { margin: 0 0 10px; font-size: .95rem; }
.rules p { margin: 10px 0 0; color: var(--muted); }
.points { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
.points li { display: flex; gap: 8px; padding: 5px 12px; border: 1px solid currentColor; border-radius: 999px; font-size: .72rem; }
.points strong { color: var(--text); }
.rarity-commun { color: var(--rarity-commun); }
.rarity-rare { color: var(--rarity-rare); }
.rarity-or { color: var(--rarity-or); }
.rarity-platine { color: var(--rarity-platine); }
.rarity-diamant { color: var(--rarity-diamant); }
.updated { display: flex; align-items: center; gap: 10px; }
.refresh { padding: 4px 12px; border: 1px solid var(--border); border-radius: 999px; background: none; color: var(--text); font: inherit; font-size: .7rem; cursor: pointer; }

.table { width: 100%; border-collapse: collapse; border: 1px solid var(--border); border-radius: 14px; overflow: hidden; background: var(--panel); font-size: .85rem; }
th, td { padding: 12px 16px; text-align: left; border-bottom: 1px solid var(--border); }
th { color: var(--muted); font-size: .7rem; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
tbody tr:last-child td { border-bottom: 0; }
tr.me { background: #26344d; }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.strong { font-weight: 800; color: var(--accent); }
.rank { white-space: nowrap; font-weight: 700; }
.rank small { margin-left: 6px; color: var(--muted); font-weight: 400; font-size: .7rem; }
.name { font-weight: 700; }
.name:hover { text-decoration: underline; }
td em { color: var(--muted); font-style: normal; font-size: .78rem; }

.state { margin: 40px 0; color: var(--muted); text-align: center; }
.state--error { color: #ff7a7a; }
</style>
