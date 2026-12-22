<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { fetchPlayers } from '../services/players.service.js';

const router = useRouter();

const players = ref([]);
const loading = ref(true);
const error = ref('');
const search = ref('');

onMounted(async () => {
  try {
    const res = await fetchPlayers();
    if (res.status === 401) {
      router.push({ name: 'login', query: { redirect: '/joueurs' } });
      return;
    }
    if (!res.ok) {
      error.value = res.data?.error ?? 'Impossible de charger les joueurs.';
      return;
    }
    players.value = res.data;
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
});

const normalize = (text) =>
    String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const visible = computed(() => {
  const q = normalize(search.value.trim());
  return q ? players.value.filter((p) => normalize(p.username).includes(q)) : players.value;
});

const nf = new Intl.NumberFormat('fr-FR');
const since = (date) => (date
    ? new Date(date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : null);
</script>

<template>
  <section class="players">
    <header class="heading">
      <h1>Joueurs</h1>
      <p>Découvre les vitrines et les collections des autres collectionneurs.</p>
    </header>

    <input
        v-model="search"
        type="search"
        class="search"
        placeholder="Rechercher un joueur…"
        aria-label="Rechercher un joueur"
        @keydown.esc="search = ''"
    />

    <p v-if="loading" class="state">Chargement des joueurs…</p>
    <p v-else-if="error" class="state state--error" role="alert">{{ error }}</p>
    <p v-else-if="!visible.length" class="state">Aucun joueur trouvé.</p>

    <ul v-else class="list">
      <li v-for="player in visible" :key="player.id">
        <RouterLink :to="player.isMe ? '/profile' : { name: 'player', params: { id: player.id } }" class="player">
          <span class="avatar" aria-hidden="true">{{ player.username.charAt(0).toUpperCase() }}</span>
          <span class="who">
            <strong>{{ player.username }} <em v-if="player.isMe">(toi)</em></strong>
            <small v-if="since(player.createdAt)">Depuis {{ since(player.createdAt) }}</small>
          </span>
          <span class="numbers">
            <span><strong>{{ nf.format(player.totalCards) }}</strong> cartes</span>
            <span><strong>{{ nf.format(player.score) }}</strong> pts</span>
          </span>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.players { width: 100%; max-width: 900px; align-self: start; }
.heading h1 { margin: 0; font-size: 2.6rem; font-weight: 800; }
.heading p { margin: 10px 0 24px; color: var(--muted); font-size: .9rem; }

.search {
  width: 100%;
  padding: 12px 16px;
  margin-bottom: 20px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: var(--panel-input);
  color: var(--text);
  font: inherit;
  font-size: .85rem;
  outline: none;
}
.search:focus { border-color: var(--accent); }

.list { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.player {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
  transition: border-color .15s, background .15s;
}
.player:hover, .player:focus-visible { border-color: var(--accent); background: var(--panel-input); }
.avatar {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #2b3850;
  color: var(--accent);
  font-weight: 800;
}
.who { display: grid; gap: 2px; flex: 1; min-width: 0; }
.who strong { font-size: .95rem; overflow-wrap: anywhere; }
.who em { color: var(--muted); font-style: normal; font-weight: 500; font-size: .8rem; }
.who small { color: var(--muted); font-size: .72rem; }
.numbers { display: flex; gap: 18px; color: var(--muted); font-size: .78rem; }
.numbers strong { color: var(--text); }

.state { margin: 40px 0; color: var(--muted); text-align: center; }
.state--error { color: #ff7a7a; }
</style>
