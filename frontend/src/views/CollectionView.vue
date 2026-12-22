<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MusicCard from '../components/MusicCard.vue';
import FilterSelect from '../components/FilterSelect.vue';
import { fetchMyCollection } from '../services/collection.service.js';

const router = useRouter();
const route = useRoute();

// message après une vente rapide (la page de détail renvoie ici)
const soldMessage = route.query.vendu
    ? `« ${route.query.vendu} » vendue pour ${route.query.credits} crédits.`
    : '';

// Instances de cartes du joueur connecté : { id, playerId, card, acquiredAt }
const items = ref([]);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    const res = await fetchMyCollection();

    // session expirée entre-temps : retour à la connexion
    if (res.status === 401) {
      router.push({ name: 'login', query: { redirect: '/collection' } });
      return;
    }
    if (!res.ok) {
      error.value = res.data?.error ?? 'Impossible de charger la collection.';
      return;
    }

    // plus récentes en premier
    items.value = [...res.data.cards].sort(
        (a, b) => new Date(b.acquiredAt) - new Date(a.acquiredAt),
    );
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
});

// clic sur une carte : page de détail de cette instance
const openCard = (item) => router.push({ name: 'card-detail', params: { id: item.id } });

const countByType = (type) => items.value.filter((item) => item.card.type === type).length;
const summary = computed(
    () => `${items.value.length} cartes · ${countByType('track')} titres · ${countByType('album')} albums · ${countByType('artist')} artistes`,
);

// ---------------------------------------------------------------------------
// Recherche et filtres
// ---------------------------------------------------------------------------
const RARITY_LABELS = { commun: 'Commun', rare: 'Rare', or: 'Or', platine: 'Platine', diamant: 'Diamant' };
const RARITY_ORDER = Object.keys(RARITY_LABELS); // de la moins rare à la plus rare
const TYPE_FILTERS = [
  { value: 'track', label: '♫ Titres' },
  { value: 'album', label: '◎ Albums' },
  { value: 'artist', label: '♙ Artistes' },
];

const search = ref('');
const activeTypes = ref([]); // vide = tous les types
const rarityFilter = ref('all');
const yearFilter = ref('all');
const artistFilter = ref('all');
const genreFilter = ref('all');
const duplicatesFilter = ref('show');
const sortBy = ref('recent');

// minuscules + sans accents, pour que "beyonce" trouve "Beyoncé"
const normalize = (text) =>
    String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// une carte sans rareté (ancienne donnée) est commune, comme dans MusicCard
const rarityOf = (card) => (card.rarity in RARITY_LABELS ? card.rarity : 'commun');
const yearOf = (card) => card.releaseDate?.slice(0, 4) || null;
// pas de genre (artistes, anciennes cartes) : « Inconnu », sans erreur
const NO_GENRE = '__none__';
const genreOf = (card) => card.genre || NO_GENRE;
const cardKey = (item) => `${item.card.type}:${item.card.deezerId}`;

// combien d'exemplaires de chaque carte, et quelle instance est la plus récente (items est trié du plus récent au plus ancien)
const copiesByKey = computed(() => {
  const map = new Map();
  for (const item of items.value) map.set(cardKey(item), (map.get(cardKey(item)) ?? 0) + 1);
  return map;
});
const newestIdByKey = computed(() => {
  const map = new Map();
  for (const item of items.value) if (!map.has(cardKey(item))) map.set(cardKey(item), item.id);
  return map;
});

// ---- options des menus ----
const collator = new Intl.Collator('fr', { sensitivity: 'base' });

const rarityOptions = [
  { value: 'all', label: 'Toutes' },
  ...RARITY_ORDER.map((rarity) => ({ value: rarity, label: RARITY_LABELS[rarity] })),
];

const yearOptions = computed(() => {
  const years = [...new Set(items.value.map((item) => yearOf(item.card)).filter(Boolean))]
      .sort((a, b) => b - a);
  return [{ value: 'all', label: 'Toutes' }, ...years.map((year) => ({ value: year, label: year }))];
});

const artistOptions = computed(() => {
  const names = [...new Set(items.value.map((item) => item.card.artist).filter(Boolean))]
      .sort(collator.compare);
  return [{ value: 'all', label: 'Tous' }, ...names.map((name) => ({ value: name, label: name }))];
});

const genreOptions = computed(() => {
  const genres = [...new Set(items.value.map((item) => item.card.genre).filter(Boolean))].sort(collator.compare);
  const options = [{ value: 'all', label: 'Tous' }, ...genres.map((genre) => ({ value: genre, label: genre }))];
  if (items.value.some((item) => !item.card.genre)) options.push({ value: NO_GENRE, label: 'Inconnu' });
  return options;
});

const duplicateOptions = [
  { value: 'show', label: 'Afficher' },
  { value: 'hide', label: 'Masquer' },
  { value: 'only', label: 'Uniquement' },
];

const sortOptions = [
  { value: 'recent', label: 'Plus récentes' },
  { value: 'oldest', label: 'Plus anciennes' },
  { value: 'title', label: 'Titre (A-Z)' },
  { value: 'artist', label: 'Artiste (A-Z)' },
  { value: 'rarity', label: 'Plus rares' },
];

const sorters = {
  recent: (a, b) => new Date(b.acquiredAt) - new Date(a.acquiredAt),
  oldest: (a, b) => new Date(a.acquiredAt) - new Date(b.acquiredAt),
  title: (a, b) => collator.compare(a.card.title, b.card.title),
  artist: (a, b) =>
      collator.compare(a.card.artist ?? '', b.card.artist ?? '') || collator.compare(a.card.title, b.card.title),
  rarity: (a, b) =>
      RARITY_ORDER.indexOf(rarityOf(b.card)) - RARITY_ORDER.indexOf(rarityOf(a.card))
      || collator.compare(a.card.title, b.card.title),
};

// ---- résultat ----
const filteredItems = computed(() => {
  // chaque mot tapé doit se retrouver dans le titre, l'artiste ou l'album
  const words = normalize(search.value).split(/\s+/).filter(Boolean);

  return items.value
      .filter((item) => {
        const { card } = item;

        if (activeTypes.value.length && !activeTypes.value.includes(card.type)) return false;
        if (rarityFilter.value !== 'all' && rarityOf(card) !== rarityFilter.value) return false;
        if (yearFilter.value !== 'all' && yearOf(card) !== yearFilter.value) return false;
        if (artistFilter.value !== 'all' && card.artist !== artistFilter.value) return false;
        if (genreFilter.value !== 'all' && genreOf(card) !== genreFilter.value) return false;

        if (duplicatesFilter.value === 'hide' && newestIdByKey.value.get(cardKey(item)) !== item.id) return false;
        if (duplicatesFilter.value === 'only' && copiesByKey.value.get(cardKey(item)) < 2) return false;

        if (words.length) {
          const haystack = normalize([card.title, card.artist, card.album].filter(Boolean).join(' '));
          if (!words.every((word) => haystack.includes(word))) return false;
        }

        return true;
      })
      .sort(sorters[sortBy.value]);
});

const toggleType = (type) => {
  activeTypes.value = activeTypes.value.includes(type)
      ? activeTypes.value.filter((t) => t !== type)
      : [...activeTypes.value, type];
};

// le tri n'est pas un filtre : changer l'ordre ne compte pas comme "filtre actif"
const hasActiveFilters = computed(
    () =>
        search.value.trim() !== ''
        || activeTypes.value.length > 0
        || rarityFilter.value !== 'all'
        || yearFilter.value !== 'all'
        || artistFilter.value !== 'all'
        || genreFilter.value !== 'all'
        || duplicatesFilter.value !== 'show',
);

function resetFilters() {
  search.value = '';
  activeTypes.value = [];
  rarityFilter.value = 'all';
  yearFilter.value = 'all';
  artistFilter.value = 'all';
  genreFilter.value = 'all';
  duplicatesFilter.value = 'show';
}

const plural = (count) => `${count} carte${count > 1 ? 's' : ''}`;
const countLabel = computed(() =>
    filteredItems.value.length === items.value.length
        ? plural(items.value.length)
        : `${filteredItems.value.length} sur ${plural(items.value.length)}`,
);
</script>

<template>
  <section class="collection">
    <div class="collection__inner">
      <header class="collection__heading">
        <h1>Ma collection</h1>
        <p>{{ summary }}</p>
      </header>

      <p v-if="soldMessage" class="sold" role="status">{{ soldMessage }}</p>

      <div class="search-area">
        <label for="collection-search">Recherche</label>
        <div class="search-row">
          <input
              id="collection-search"
              v-model="search"
              type="search"
              placeholder="Rechercher un titre, un artiste, un album..."
              autocomplete="off"
              @keydown.esc="search = ''"
          />
          <div class="type-filters" role="group" aria-label="Filtrer par type">
            <button
                v-for="typeFilter in TYPE_FILTERS"
                :key="typeFilter.value"
                type="button"
                class="type-filter"
                :class="{ active: activeTypes.includes(typeFilter.value) }"
                :aria-pressed="activeTypes.includes(typeFilter.value)"
                @click="toggleType(typeFilter.value)"
            >
              {{ typeFilter.label }}
            </button>
          </div>
        </div>
      </div>

      <div class="filter-bar" aria-label="Filtres de collection">
        <FilterSelect v-model="rarityFilter" label="Rareté" :options="rarityOptions" />
        <FilterSelect v-model="yearFilter" label="Année" :options="yearOptions" />
        <FilterSelect v-model="artistFilter" label="Artiste" :options="artistOptions" />
        <FilterSelect v-model="genreFilter" label="Genre" :options="genreOptions" />
        <FilterSelect v-model="duplicatesFilter" label="Doublons" :options="duplicateOptions" />
        <FilterSelect v-model="sortBy" label="Trier" :options="sortOptions" />
        <button v-if="hasActiveFilters" type="button" class="reset-filters" @click="resetFilters">
          Réinitialiser
        </button>
        <span class="card-count">{{ countLabel }}</span>
      </div>

      <p v-if="loading" class="state-message">Chargement de ta collection…</p>
      <p v-else-if="error" class="state-message state-message--error" role="alert">{{ error }}</p>
      <p v-else-if="!items.length" class="state-message">
        Tu n'as encore aucune carte. Ouvre un paquet pour commencer ta collection !
      </p>
      <div v-else-if="!filteredItems.length" class="state-message">
        <p>Aucune carte ne correspond à ta recherche.</p>
        <button type="button" class="reset-filters" @click="resetFilters">Réinitialiser les filtres</button>
      </div>

      <div v-else class="collection-grid">
        <!-- div et pas <a> : MusicCard contient déjà un lien Deezer, on évite les liens imbriqués -->
        <div
            v-for="item in filteredItems"
            :key="item.id"
            class="card-link"
            role="link"
            tabindex="0"
            :aria-label="`Voir le détail de ${item.card.title}`"
            @click="openCard(item)"
            @keydown.enter="openCard(item)"
        >
          <MusicCard :card="item.card" />
          <span v-if="item.locked" class="tag">Aux enchères</span>
          <span v-else-if="item.inShowcase" class="tag tag--showcase">★ En vitrine</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.sold {
  margin: 0 0 20px;
  padding: 12px 16px;
  border: 1px solid var(--rarity-or);
  border-radius: 12px;
  background: var(--panel);
  color: var(--rarity-or);
  font-size: .85rem;
}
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
  pointer-events: none;
}
.tag--showcase { background: var(--accent); color: #12203b; }

.collection {
  width: 100%;
  min-height: 100%;
  padding: 48px 32px 64px;
}

.collection__inner { max-width: 1680px; margin: 0 auto; }
.collection__heading h1 { margin: 0; font-size: clamp(2rem, 4vw, 3rem); line-height: 1; }
.collection__heading p { margin: 12px 0 32px; color: var(--muted); font-size: .9rem; }

.search-area { display: grid; gap: 8px; }
.search-area label { font-size: .68rem; font-weight: 700; }
.search-row { display: flex; align-items: center; gap: 12px; }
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
.type-filters, .filter-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
button {
  border: 0;
  color: var(--muted);
  font: inherit;
  cursor: pointer;
}
.type-filter { padding: 6px 10px; border-radius: 999px; background: #29354c; font-size: .7rem; }
.type-filter.active { background: #33466e; color: var(--type-track); }
.type-filter:nth-child(2) { color: var(--type-album); }
.type-filter:nth-child(3) { color: var(--type-artist); }
.type-filter.active { box-shadow: inset 0 0 0 1px currentColor; }
.filter-bar { margin: 16px 0 24px; }
.reset-filters {
  padding: 8px 10px;
  border-radius: 7px;
  background: transparent;
  color: var(--accent);
  font-size: .68rem;
}
.reset-filters:hover { text-decoration: underline; }
.card-count { margin-left: auto; color: var(--muted); font-size: .72rem; }
.collection-grid {
  display: grid;
  /* MusicCard est dimensionnée en em à partir de sa largeur : il lui faut une largeur fixe en px
     (240px = taille de la maquette), pas un pourcentage, sinon la police tombe à ~6px. */
  --card-width: 240px;
  grid-template-columns: repeat(auto-fill, var(--card-width));
  justify-content: center;
  gap: 32px;
  align-items: start;
}
.card-link {
  position: relative;
  border-radius: 20px;
  cursor: pointer;
  transition: transform .18s ease;
}
.card-link:hover { transform: translateY(-6px); }
.card-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
.state-message { margin: 48px 0; color: var(--muted); text-align: center; font-size: .9rem; }
.state-message p { margin: 0 0 8px; }
.state-message--error { color: #ff7a7a; }

@media (max-width: 680px) {
  .collection { padding: 32px 18px 48px; }
  .search-row { align-items: flex-start; flex-direction: column; }
  .card-count { width: 100%; margin: 4px 0 0; }
}
</style>