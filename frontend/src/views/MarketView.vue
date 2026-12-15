<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import MusicCard from '../components/MusicCard.vue';
import SellCardModal from '../components/SellCardModal.vue';
import FilterSelect from '../components/FilterSelect.vue';
import { fetchAuctions } from '../services/auctions.service.js';
import { formatPrice, formatTimeLeft } from '../composables/useAuctionFormat.js';

const router = useRouter();

const auctions = ref([]);
const loading = ref(true);
const error = ref('');
const sellOpen = ref(false);

const search = ref('');
const type = ref(null); // null = tous
const rarity = ref('all');
const sort = ref('ending');
const showEnded = ref(true);

const TYPES = [
  { value: 'track', label: 'Titres' },
  { value: 'album', label: 'Albums' },
  { value: 'artist', label: 'Artistes' },
];
const RARITIES = [
  { value: 'commun', label: 'Commun' },
  { value: 'rare', label: 'Rare' },
  { value: 'or', label: 'Or' },
  { value: 'platine', label: 'Platine' },
  { value: 'diamant', label: 'Diamant' },
];

const rarityOptions = [{ value: 'all', label: 'Toutes' }, ...RARITIES];
const sortOptions = [
  { value: 'ending', label: 'Fin la plus proche' },
  { value: 'priceAsc', label: 'Prix croissant' },
  { value: 'priceDesc', label: 'Prix décroissant' },
];

// minuscules + sans accents, pour que "beyonce" trouve "Beyoncé"
const normalize = (text) =>
    String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

async function load() {
  try {
    const res = await fetchAuctions();
    if (res.ok) {
      auctions.value = res.data;
      error.value = '';
    } else {
      error.value = res.data?.error || 'Impossible de charger le marché.';
    }
  } catch {
    error.value = 'Serveur injoignable. Réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
}

// on recharge toutes les 5 s, comme le reste du jeu
let timer = null;
onMounted(() => {
  load();
  timer = setInterval(load, 5000);
});
onUnmounted(() => clearInterval(timer));

// recherche + filtres + tri, tout côté front
const filtered = computed(() => {
  // chaque mot tapé doit se retrouver dans le titre, l'artiste, l'album ou le vendeur
  const words = normalize(search.value).split(/\s+/).filter(Boolean);

  const list = auctions.value.filter((auction) => {
    const card = auction.card ?? {};
    if (!showEnded.value && auction.ended) return false;
    if (type.value && card.type !== type.value) return false;
    if (rarity.value !== 'all' && (card.rarity ?? 'commun') !== rarity.value) return false;
    if (!words.length) return true;

    const haystack = normalize([card.title, card.artist, card.album, auction.sellerName].filter(Boolean).join(' '));
    return words.every((word) => haystack.includes(word));
  });

  const byPrice = (a, b) => a.currentPrice - b.currentPrice;
  const sorters = {
    ending: (a, b) => a.ended - b.ended || new Date(a.endsAt) - new Date(b.endsAt),
    priceAsc: (a, b) => a.ended - b.ended || byPrice(a, b),
    priceDesc: (a, b) => a.ended - b.ended || byPrice(b, a),
  };
  return [...list].sort(sorters[sort.value]);
});

const countLabel = computed(() => `${filtered.value.length} annonce${filtered.value.length > 1 ? 's' : ''}`);

function open(auction) {
  router.push({ name: 'auction', params: { id: auction.id } });
}

// une fois en vente on file direct sur l'enchère
function onCreated(auction) {
  sellOpen.value = false;
  open(auction);
}
</script>

<template>
  <section class="market">
    <div class="market__inner">
      <header class="heading">
        <h1>Marché</h1>
        <p>Achète et vends des cartes avec les autres joueurs</p>
      </header>

      <div class="search-area">
        <label for="market-search">Recherche</label>
        <div class="search-row">
          <input id="market-search" v-model="search" type="search" placeholder="Titre, album, artiste ou vendeur…" />
          <div class="type-filters" aria-label="Filtrer par type">
            <button
                v-for="t in TYPES"
                :key="t.value"
                type="button"
                class="type-filter"
                :class="[`tf-${t.value}`, { active: type === t.value }]"
                @click="type = type === t.value ? null : t.value"
            >
              {{ t.label }}
            </button>
          </div>
          <button type="button" class="btn-primary" @click="sellOpen = true">Vendre une carte</button>
        </div>
      </div>

      <div class="filter-bar">
        <FilterSelect v-model="rarity" label="Rareté" :options="rarityOptions" />
        <FilterSelect v-model="sort" label="Trier" :options="sortOptions" />
        <label class="filter check">
          <input v-model="showEnded" type="checkbox" />
          Terminées
        </label>
        <span class="count">{{ countLabel }}</span>
      </div>

      <p v-if="loading" class="state">Chargement du marché…</p>
      <p v-else-if="error" class="state error">{{ error }}</p>
      <p v-else-if="auctions.length === 0" class="state">Aucune carte en vente pour l'instant. Sois le premier !</p>
      <p v-else-if="filtered.length === 0" class="state">Aucune annonce ne correspond à ta recherche.</p>

      <div v-else class="grid">
        <button
            v-for="auction in filtered"
            :key="auction.id"
            type="button"
            class="listing"
            :class="{ ended: auction.ended }"
            @click="open(auction)"
        >
          <span v-if="auction.ended" class="ended-badge">Terminée</span>
          <MusicCard :card="auction.card" />
          <span class="listing__info">
            <span class="price">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg>
              {{ formatPrice(auction.currentPrice) }}
            </span>
            <span class="seller">{{ auction.sellerName }}</span>
          </span>
          <span class="time">{{ auction.ended ? 'Enchère terminée' : formatTimeLeft(auction.endsAt) }}</span>
        </button>
      </div>
    </div>

    <SellCardModal v-if="sellOpen" @close="sellOpen = false" @created="onCreated" />
  </section>
</template>

<style scoped>
.market { width: 100%; align-self: start; padding: 8px 16px 64px; }
.market__inner { max-width: 1220px; margin: 0 auto; }
.heading h1 { margin: 0; font-size: clamp(2rem, 4vw, 3rem); line-height: 1; }
.heading p { margin: 12px 0 32px; color: var(--muted); font-size: .9rem; }

.search-area { display: grid; gap: 8px; }
.search-area label { font-size: .68rem; font-weight: 700; }
.search-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
input[type='search'] {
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
input[type='search']::placeholder { color: var(--muted); }
input[type='search']:focus { border-color: var(--accent); }

button { border: 0; font: inherit; cursor: pointer; }
.type-filters { display: flex; gap: 8px; }
.type-filter { padding: 6px 10px; border-radius: 999px; background: #29354c; font-size: .7rem; opacity: .7; }
.type-filter.active { opacity: 1; box-shadow: inset 0 0 0 1px currentColor; }
.tf-track { color: var(--type-track); }
.tf-album { color: var(--type-album); }
.tf-artist { color: var(--type-artist); }
.btn-primary {
  margin-left: auto;
  padding: 10px 20px;
  border-radius: 999px;
  background: var(--accent);
  color: #12203b;
  font-size: .78rem;
  font-weight: 700;
}

.filter-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 16px 0 28px; }
.filter {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--panel);
  color: var(--muted);
  font-size: .68rem;
}
.check { cursor: pointer; }
.check input { accent-color: var(--accent); }
.count { margin-left: auto; color: var(--muted); font-size: .72rem; }

.state { margin: 48px 0; color: var(--muted); text-align: center; }
.state.error { color: #ff7b7b; }

/* annonce = carte + prix + vendeur (composant Annonce du figma) */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, 190px);
  justify-content: space-between;
  gap: 28px 22px;
  /* largeur fixe, MusicCard calcule tout depuis --card-width */
  --card-width: 190px;
}
.listing {
  position: relative;
  display: grid;
  gap: 10px;
  padding: 0;
  background: none;
  color: var(--text);
  text-align: left;
  transition: transform .15s ease;
}
.listing:hover { transform: translateY(-4px); }
.listing:focus-visible { outline: 2px solid var(--accent); outline-offset: 6px; border-radius: 20px; }
.listing__info { display: flex; justify-content: space-between; align-items: center; padding: 0 4px; font-size: .78rem; }
.price { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; }
.price svg { width: 14px; height: 14px; fill: none; stroke: var(--accent); stroke-width: 2.4; }
.seller { color: var(--muted); }
.time { padding: 0 4px; margin-top: -6px; color: var(--muted); font-size: .7rem; }

/* terminée = grisée + badge */
.listing.ended :deep(.card) { filter: grayscale(.7) brightness(.7); }
.ended-badge {
  position: absolute;
  z-index: 2;
  top: 38%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-8deg);
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: rgb(23 32 47 / .9);
  color: var(--text);
  font-size: .78rem;
  font-weight: 700;
  letter-spacing: .04em;
  text-transform: uppercase;
}

@media (max-width: 680px) {
  .btn-primary { margin-left: 0; }
  .count { width: 100%; margin: 4px 0 0; }
}
</style>