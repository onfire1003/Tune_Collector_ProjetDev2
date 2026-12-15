<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import FilterSelect from '../components/FilterSelect.vue';
import {
  fetchPlayers, sendFriendRequest, acceptFriendRequest, removeFriend,
} from '../services/players.service.js';

const route = useRoute();
const router = useRouter();

// { id, username, cardCount, level, favoriteArtist, relation }
const players = ref([]);
const loading = ref(true);
const error = ref('');
const actionError = ref('');
const busyId = ref(null); // joueur dont une action est en cours

onMounted(async () => {
  try {
    const res = await fetchPlayers();

    // session expirée entre-temps : retour à la connexion
    if (res.status === 401) {
      router.push({ name: 'login', query: { redirect: route.fullPath } });
      return;
    }
    if (!res.ok) {
      error.value = res.data?.error ?? 'Impossible de charger les joueurs.';
      return;
    }

    players.value = res.data.players;
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
});

// ---------------------------------------------------------------------------
// Onglets (dans l'URL pour que le lien "Mes amis" du pied de page fonctionne)
// ---------------------------------------------------------------------------
const TABS = ['rechercher', 'amis', 'demandes'];
const tab = computed(() => (TABS.includes(route.query.onglet) ? route.query.onglet : 'rechercher'));
const selectTab = (name) => router.replace({ query: name === 'rechercher' ? {} : { onglet: name } });

const friends = computed(() => players.value.filter((player) => player.relation === 'friend'));
const received = computed(() => players.value.filter((player) => player.relation === 'received'));
const sent = computed(() => players.value.filter((player) => player.relation === 'sent'));

// ---------------------------------------------------------------------------
// Recherche et filtres
// ---------------------------------------------------------------------------
const search = ref('');
const sortBy = ref('cards-desc');
const levelFilter = ref('all');
const statusFilter = ref('all');
const artistFilter = ref('all');

const collator = new Intl.Collator('fr', { sensitivity: 'base' });
const normalize = (text) =>
    String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const sortOptions = [
  { value: 'cards-desc', label: 'Plus de cartes' },
  { value: 'cards-asc', label: 'Moins de cartes' },
  { value: 'level', label: 'Niveau le plus haut' },
  { value: 'name', label: 'Pseudo (A-Z)' },
];
const LEVEL_RANGES = {
  '1-9': [1, 9],
  '10-19': [10, 19],
  '20+': [20, Infinity],
};
const levelOptions = [
  { value: 'all', label: 'Tous' },
  ...Object.keys(LEVEL_RANGES).map((range) => ({ value: range, label: range })),
];
const statusOptions = [
  { value: 'all', label: 'Tous' },
  { value: 'friend', label: 'Amis' },
  { value: 'none', label: 'Pas encore amis' },
  { value: 'sent', label: 'Demande envoyée' },
  { value: 'received', label: 'Demande reçue' },
];
const artistOptions = computed(() => {
  const names = [...new Set(players.value.map((player) => player.favoriteArtist).filter(Boolean))]
      .sort(collator.compare);
  return [{ value: 'all', label: 'Tous' }, ...names.map((name) => ({ value: name, label: name }))];
});

const sorters = {
  'cards-desc': (a, b) => b.cardCount - a.cardCount || collator.compare(a.username, b.username),
  'cards-asc': (a, b) => a.cardCount - b.cardCount || collator.compare(a.username, b.username),
  level: (a, b) => b.level - a.level || collator.compare(a.username, b.username),
  name: (a, b) => collator.compare(a.username, b.username),
};

// "Rechercher" montre tout le monde, "Mes amis" seulement les amis
const visiblePlayers = computed(() => {
  const base = tab.value === 'amis' ? friends.value : players.value;
  const query = normalize(search.value.trim());

  return base
      .filter((player) => {
        if (query && !normalize(player.username).includes(query)) return false;
        if (levelFilter.value !== 'all') {
          const [min, max] = LEVEL_RANGES[levelFilter.value];
          if (player.level < min || player.level > max) return false;
        }
        if (tab.value === 'rechercher' && statusFilter.value !== 'all'
            && player.relation !== statusFilter.value) return false;
        if (artistFilter.value !== 'all' && player.favoriteArtist !== artistFilter.value) return false;
        return true;
      })
      .sort(sorters[sortBy.value]);
});

const hasActiveFilters = computed(
    () => search.value.trim() !== '' || levelFilter.value !== 'all'
        || statusFilter.value !== 'all' || artistFilter.value !== 'all',
);

function resetFilters() {
  search.value = '';
  levelFilter.value = 'all';
  statusFilter.value = 'all';
  artistFilter.value = 'all';
}

watch(tab, () => { actionError.value = ''; });

// ---------------------------------------------------------------------------
// Actions d'amitié
// ---------------------------------------------------------------------------
const ACTIONS = {
  add: sendFriendRequest,
  accept: acceptFriendRequest,
  remove: removeFriend,
};

async function act(player, action) {
  if (busyId.value) return;
  busyId.value = player.id;
  actionError.value = '';

  try {
    const res = await ACTIONS[action](player.id);
    if (!res.ok) {
      actionError.value = res.data?.error ?? 'Action impossible pour le moment.';
      return;
    }
    player.relation = res.data.relation;
  } catch {
    actionError.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    busyId.value = null;
  }
}

const initial = (username) => username.charAt(0).toUpperCase();
const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;
</script>

<template>
  <section class="players">
    <div class="players__inner">
      <header class="players__heading">
        <h1>Joueurs</h1>
        <p>Trouve d'autres collectionneurs, ajoute-les en ami et propose des échanges</p>
      </header>

      <div class="tabs" role="tablist" aria-label="Joueurs">
        <button
            type="button" role="tab" class="tab"
            :class="{ active: tab === 'rechercher' }" :aria-selected="tab === 'rechercher'"
            @click="selectTab('rechercher')"
        >Rechercher</button>
        <button
            type="button" role="tab" class="tab"
            :class="{ active: tab === 'amis' }" :aria-selected="tab === 'amis'"
            @click="selectTab('amis')"
        >Mes amis ({{ friends.length }})</button>
        <button
            type="button" role="tab" class="tab"
            :class="{ active: tab === 'demandes' }" :aria-selected="tab === 'demandes'"
            @click="selectTab('demandes')"
        >Demandes ({{ received.length }})</button>
      </div>

      <template v-if="tab !== 'demandes'">
        <div class="search-area">
          <label for="players-search">Rechercher un joueur</label>
          <div class="filter-bar">
            <input
                id="players-search"
                v-model="search"
                type="search"
                placeholder="Pseudo..."
                autocomplete="off"
                @keydown.esc="search = ''"
            />
            <FilterSelect v-model="sortBy" label="Trier" :options="sortOptions" />
            <FilterSelect v-model="levelFilter" label="Niveau" :options="levelOptions" />
            <FilterSelect v-if="tab === 'rechercher'" v-model="statusFilter" label="Statut" :options="statusOptions" />
            <FilterSelect v-model="artistFilter" label="Artiste favori" :options="artistOptions" />
            <button v-if="hasActiveFilters" type="button" class="reset-filters" @click="resetFilters">
              Réinitialiser
            </button>
          </div>
        </div>
      </template>

      <p v-if="actionError" class="state-message state-message--error" role="alert">{{ actionError }}</p>

      <p v-if="loading" class="state-message">Chargement des joueurs…</p>
      <p v-else-if="error" class="state-message state-message--error" role="alert">{{ error }}</p>

      <!-- Onglet Demandes : reçues puis envoyées -->
      <template v-else-if="tab === 'demandes'">
        <h2 class="section-title">Demandes reçues</h2>
        <p v-if="!received.length" class="state-message">Aucune demande reçue pour le moment.</p>
        <ul v-else class="player-grid">
          <li v-for="player in received" :key="player.id" class="player-card">
            <span class="avatar" aria-hidden="true">{{ initial(player.username) }}</span>
            <strong class="name">{{ player.username }}</strong>
            <span class="stats">{{ plural(player.cardCount, 'carte') }} · Niveau {{ player.level }}</span>
            <div class="buttons">
              <button type="button" class="btn primary" :disabled="busyId === player.id" @click="act(player, 'accept')">Accepter</button>
              <button type="button" class="btn" :disabled="busyId === player.id" @click="act(player, 'remove')">Refuser</button>
            </div>
          </li>
        </ul>

        <template v-if="sent.length">
          <h2 class="section-title">Demandes envoyées</h2>
          <ul class="player-grid">
            <li v-for="player in sent" :key="player.id" class="player-card">
              <span class="avatar" aria-hidden="true">{{ initial(player.username) }}</span>
              <strong class="name">{{ player.username }}</strong>
              <span class="stats">{{ plural(player.cardCount, 'carte') }} · Niveau {{ player.level }}</span>
              <div class="buttons">
                <button type="button" class="btn" :disabled="busyId === player.id" @click="act(player, 'remove')">Annuler</button>
              </div>
            </li>
          </ul>
        </template>
      </template>

      <!-- Onglets Rechercher et Mes amis -->
      <p v-else-if="tab === 'amis' && !friends.length" class="state-message">
        Tu n'as pas encore d'amis. Cherche des joueurs dans l'onglet Rechercher !
      </p>
      <p v-else-if="!players.length" class="state-message">Aucun autre joueur pour le moment.</p>
      <div v-else-if="!visiblePlayers.length" class="state-message">
        <p>Aucun joueur ne correspond à ta recherche.</p>
        <button type="button" class="reset-filters" @click="resetFilters">Réinitialiser les filtres</button>
      </div>

      <ul v-else class="player-grid">
        <li v-for="player in visiblePlayers" :key="player.id" class="player-card">
          <span class="avatar" aria-hidden="true">{{ initial(player.username) }}</span>
          <strong class="name">{{ player.username }}</strong>
          <span class="stats">{{ plural(player.cardCount, 'carte') }} · Niveau {{ player.level }}</span>
          <span v-if="player.favoriteArtist" class="favorite">♫ {{ player.favoriteArtist }}</span>

          <div class="buttons">
            <button
                v-if="player.relation === 'none'"
                type="button" class="btn primary" :disabled="busyId === player.id"
                @click="act(player, 'add')"
            >Ajouter en ami</button>

            <button
                v-else-if="player.relation === 'sent'"
                type="button" class="btn" :disabled="busyId === player.id"
                :title="`Annuler la demande envoyée à ${player.username}`"
                @click="act(player, 'remove')"
            >Demande envoyée</button>

            <template v-else-if="player.relation === 'received'">
              <button type="button" class="btn primary" :disabled="busyId === player.id" @click="act(player, 'accept')">Accepter</button>
              <button type="button" class="btn" :disabled="busyId === player.id" @click="act(player, 'remove')">Refuser</button>
            </template>

            <template v-else>
              <span class="btn friend">Amis ✓</span>
              <button
                  v-if="tab === 'amis'"
                  type="button" class="btn ghost" :disabled="busyId === player.id"
                  @click="act(player, 'remove')"
              >Retirer</button>
            </template>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.players {
  width: 100%;
  min-height: 100%;
  padding: 48px 32px 64px;
}
.players__inner { max-width: 1120px; margin: 0 auto; }
.players__heading h1 { margin: 0; font-size: clamp(2rem, 4vw, 3rem); line-height: 1; }
.players__heading p { margin: 12px 0 24px; color: var(--muted); font-size: .9rem; }

.tabs { display: flex; gap: 6px; margin-bottom: 24px; }
.tab {
  padding: 6px 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font: inherit;
  font-size: .75rem;
  font-weight: 500;
  cursor: pointer;
}
.tab:hover { color: var(--text); }
.tab.active { background: #2b3850; color: var(--text); }

.search-area { display: grid; gap: 8px; margin-bottom: 24px; }
.search-area label { font-size: .68rem; font-weight: 700; }
.filter-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
input {
  width: min(360px, 100%);
  padding: 11px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  outline: none;
  background: var(--panel-input);
  color: var(--text);
  font: inherit;
  font-size: .78rem;
}
input::placeholder { color: var(--muted); }
input:focus { border-color: var(--accent); }
.reset-filters {
  padding: 8px 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--accent);
  font: inherit;
  font-size: .68rem;
  cursor: pointer;
}
.reset-filters:hover { text-decoration: underline; }

.section-title { margin: 8px 0 16px; font-size: 1rem; }

.player-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 16px;
  margin: 0 0 32px;
  padding: 0;
  list-style: none;
}
.player-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 20px 12px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
  text-align: center;
}
.avatar {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-bottom: 4px;
  border-radius: 50%;
  background: var(--accent);
  color: #12203b;
  font-family: 'Nunito', sans-serif;
  font-size: 1.2rem;
  font-weight: 800;
}
.name { font-size: .95rem; overflow-wrap: anywhere; }
.stats, .favorite { color: var(--muted); font-size: .65rem; }
.favorite { color: var(--type-artist); }

.buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 8px; }
.btn {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--panel-input);
  color: var(--text);
  font: inherit;
  font-size: .68rem;
  font-weight: 700;
  cursor: pointer;
}
.btn:disabled { opacity: .6; cursor: wait; }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #12203b; }
.btn.friend { cursor: default; }
.btn.ghost { border-color: transparent; background: transparent; color: var(--muted); }
.btn.ghost:hover { color: #ff7a7a; }

.state-message { margin: 48px 0; color: var(--muted); text-align: center; font-size: .9rem; }
.state-message p { margin: 0 0 8px; }
.state-message--error { margin: 0 0 16px; color: #ff7a7a; }

@media (max-width: 680px) {
  .players { padding: 32px 18px 48px; }
}
</style>
