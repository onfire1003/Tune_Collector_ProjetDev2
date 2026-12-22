<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MusicCard from '../components/MusicCard.vue';
import FilterSelect from '../components/FilterSelect.vue';
import CollectionStats from '../components/CollectionStats.vue';
import ProposeExchangeModal from '../components/ProposeExchangeModal.vue';
import { fetchPlayer, fetchPlayerCollection } from '../services/players.service.js';
import { useAuth } from '../composables/useAuth.js';

const route = useRoute();
const router = useRouter();
const { user } = useAuth();

const profile = ref(null);
const cards = ref([]);
const loading = ref(true);
const error = ref('');
const tab = ref('showcase');
const showPropose = ref(false);

async function load(id) {
  // mon propre profil a sa page (avec la gestion de la vitrine)
  if (user.value?.id === id) {
    router.replace('/profile');
    return;
  }

  loading.value = true;
  error.value = '';
  try {
    const [p, c] = await Promise.all([fetchPlayer(id), fetchPlayerCollection(id)]);
    if (p.status === 401 || c.status === 401) {
      router.push({ name: 'login', query: { redirect: route.fullPath } });
      return;
    }
    if (p.status === 404) {
      error.value = 'Ce joueur n\'existe pas.';
      return;
    }
    if (!p.ok || !c.ok) {
      error.value = p.data?.error ?? c.data?.error ?? 'Impossible de charger ce joueur.';
      return;
    }
    profile.value = p.data;
    cards.value = c.data.cards;
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
}

watch(() => route.params.id, (id) => { if (id) load(id); }, { immediate: true });

const since = computed(() => (profile.value?.createdAt
    ? new Date(profile.value.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : ''));

const openCard = (instance) => router.push({ name: 'card', params: { id: instance.id } });

// ---- filtres de la collection ----
const TYPE_FILTERS = [
  { value: 'track', label: '♫ Titres' },
  { value: 'album', label: '◎ Albums' },
  { value: 'artist', label: '♙ Artistes' },
];
const RARITY_ORDER = ['commun', 'rare', 'or', 'platine', 'diamant'];
const rarityOptions = [
  { value: 'all', label: 'Toutes' },
  { value: 'commun', label: 'Commun' },
  { value: 'rare', label: 'Rare' },
  { value: 'or', label: 'Or' },
  { value: 'platine', label: 'Platine' },
  { value: 'diamant', label: 'Diamant' },
];
const activeTypes = ref([]);
const rarity = ref('all');
const onlyShowcase = ref(false);

const toggleType = (type) => {
  activeTypes.value = activeTypes.value.includes(type)
      ? activeTypes.value.filter((t) => t !== type)
      : [...activeTypes.value, type];
};

const filtered = computed(() => cards.value
    .filter((item) => !activeTypes.value.length || activeTypes.value.includes(item.card.type))
    .filter((item) => rarity.value === 'all' || (item.card.rarity ?? 'commun') === rarity.value)
    .filter((item) => !onlyShowcase.value || item.inShowcase)
    .sort((a, b) => RARITY_ORDER.indexOf(b.card.rarity) - RARITY_ORDER.indexOf(a.card.rarity)
        || String(a.card.title).localeCompare(String(b.card.title))));
</script>

<template>
  <section class="player">
    <RouterLink to="/joueurs" class="back">← Tous les joueurs</RouterLink>

    <p v-if="loading" class="state">Chargement…</p>
    <p v-else-if="error" class="state state--error" role="alert">{{ error }}</p>

    <template v-else-if="profile">
      <header class="head">
        <div>
          <h1>{{ profile.username }}</h1>
          <p v-if="since" class="since">Collectionneur depuis {{ since }}</p>
        </div>
        <button type="button" class="btn-primary" @click="showPropose = true">Proposer un échange</button>
      </header>

      <CollectionStats :stats="profile.stats" />

      <div class="tabs" role="tablist">
        <button type="button" role="tab" :aria-selected="tab === 'showcase'" :class="{ active: tab === 'showcase' }" @click="tab = 'showcase'">
          Vitrine ({{ profile.showcase.length }})
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'collection'" :class="{ active: tab === 'collection' }" @click="tab = 'collection'">
          Collection ({{ cards.length }})
        </button>
      </div>

      <!-- vitrine -->
      <div v-if="tab === 'showcase'">
        <p v-if="!profile.showcase.length" class="state">{{ profile.username }} n'expose aucune carte pour l'instant.</p>
        <div v-else class="grid">
          <div
              v-for="item in profile.showcase"
              :key="item.id"
              class="card-link"
              role="link"
              tabindex="0"
              :aria-label="`Voir le détail de ${item.card.title}`"
              @click="openCard(item)"
              @keydown.enter="openCard(item)"
          >
            <MusicCard :card="item.card" />
          </div>
        </div>
      </div>

      <!-- collection -->
      <div v-else>
        <div class="filters">
          <div class="type-filters" role="group" aria-label="Filtrer par type">
            <button
                v-for="t in TYPE_FILTERS"
                :key="t.value"
                type="button"
                class="chip"
                :class="{ active: activeTypes.includes(t.value) }"
                :aria-pressed="activeTypes.includes(t.value)"
                @click="toggleType(t.value)"
            >{{ t.label }}</button>
          </div>
          <FilterSelect v-model="rarity" label="Rareté" :options="rarityOptions" />
          <label class="check">
            <input v-model="onlyShowcase" type="checkbox" /> En vitrine uniquement
          </label>
        </div>

        <p v-if="!cards.length" class="state">{{ profile.username }} n'a encore aucune carte.</p>
        <p v-else-if="!filtered.length" class="state">Aucune carte ne correspond à ces filtres.</p>
        <div v-else class="grid">
          <div
              v-for="item in filtered"
              :key="item.id"
              class="card-link"
              role="link"
              tabindex="0"
              :aria-label="`Voir le détail de ${item.card.title}`"
              @click="openCard(item)"
              @keydown.enter="openCard(item)"
          >
            <MusicCard :card="item.card" />
            <span v-if="item.inShowcase" class="tag tag--showcase">★ En vitrine</span>
            <span v-else-if="item.locked" class="tag">Aux enchères</span>
          </div>
        </div>
      </div>

      <ProposeExchangeModal
          v-if="showPropose"
          :initial-receiver-id="profile.id"
          @close="showPropose = false"
          @created="showPropose = false; router.push('/echanges')"
          @unauthorized="router.push({ name: 'login', query: { redirect: route.fullPath } })"
      />
    </template>
  </section>
</template>

<style scoped>
.player { width: 100%; max-width: 1200px; align-self: start; display: grid; gap: 24px; }
.back { color: var(--accent); font-size: .78rem; }
.back:hover { text-decoration: underline; }

.head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px; }
h1 { margin: 0; font-size: 2.6rem; font-weight: 800; overflow-wrap: anywhere; }
.since { margin: 8px 0 0; color: var(--muted); font-size: .85rem; }

.btn-primary {
  padding: 10px 22px;
  border: 0;
  border-radius: 999px;
  background: var(--accent);
  color: #12203b;
  font: inherit;
  font-size: .8rem;
  font-weight: 700;
  cursor: pointer;
}

.tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--border); }
.tabs button {
  padding: 10px 16px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: .85rem;
  font-weight: 600;
  cursor: pointer;
}
.tabs button.active { border-bottom-color: var(--accent); color: var(--text); }

.filters { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 18px; }
.type-filters { display: flex; gap: 8px; }
.chip {
  padding: 8px 14px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: .74rem;
  cursor: pointer;
}
.chip.active { border-color: var(--accent); color: var(--accent); }
.check { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: .78rem; }

.grid {
  --card-width: 200px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 28px 22px;
  padding: 16px 8px;
}
.card-link { position: relative; cursor: pointer; border-radius: 16px; }
.card-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
.tag {
  position: absolute;
  left: 50%;
  bottom: -10px;
  transform: translateX(-50%);
  padding: 3px 10px;
  border-radius: 999px;
  background: #2b3850;
  color: var(--muted);
  font-size: .66rem;
  font-weight: 700;
  white-space: nowrap;
}
.tag--showcase { background: var(--accent); color: #12203b; }

.state { margin: 32px 0; color: var(--muted); text-align: center; }
.state--error { color: #ff7a7a; }
</style>
