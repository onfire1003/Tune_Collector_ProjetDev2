<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import MusicCard from '../components/MusicCard.vue';
import { fetchMyCollection } from '../services/collection.service.js';

const router = useRouter();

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
</script>

<template>
  <section class="collection">
    <div class="collection__inner">
      <header class="collection__heading">
        <h1>Ma collection</h1>
        <p>{{ summary }}</p>
      </header>

      <div class="search-area">
        <label for="collection-search">Recherche</label>
        <div class="search-row">
          <input id="collection-search" type="search" placeholder="Rechercher dans ma collection..." />
          <div class="type-filters" aria-label="Filtrer par type">
            <button type="button" class="type-filter active">♫ Titres</button>
            <button type="button" class="type-filter">◎ Albums</button>
            <button type="button" class="type-filter">♙ Artistes</button>
          </div>
        </div>
      </div>

      <div class="filter-bar" aria-label="Filtres de collection">
        <button type="button">Rareté <strong>Toutes</strong><span>⌄</span></button>
        <button type="button">Genre <strong>Tous</strong><span>⌄</span></button>
        <button type="button">Année <strong>Toutes</strong><span>⌄</span></button>
        <button type="button">Artiste <strong>Tous</strong><span>⌄</span></button>
        <button type="button">Doublons <strong>Afficher</strong><span>⌄</span></button>
        <button type="button">Trier <strong>Plus récentes</strong><span>⌄</span></button>
        <span class="card-count">{{ items.length }} cartes</span>
      </div>

      <p v-if="loading" class="state-message">Chargement de ta collection…</p>
      <p v-else-if="error" class="state-message state-message--error" role="alert">{{ error }}</p>
      <p v-else-if="!items.length" class="state-message">
        Tu n'as encore aucune carte. Ouvre un paquet pour commencer ta collection !
      </p>

      <div v-else class="collection-grid">
        <div
            v-for="item in items"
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
  </section>
</template>

<style scoped>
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
.filter-bar { margin: 16px 0 24px; }
.filter-bar button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--panel);
  font-size: .68rem;
}
.filter-bar strong { color: var(--text); font-weight: 500; }
.filter-bar span { color: var(--muted); }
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
  border-radius: 20px;
  cursor: pointer;
  transition: transform .18s ease;
}
.card-link:hover { transform: translateY(-6px); }
.card-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
.state-message { margin: 48px 0; color: var(--muted); text-align: center; font-size: .9rem; }
.state-message--error { color: #ff7a7a; }

@media (max-width: 680px) {
  .collection { padding: 32px 18px 48px; }
  .search-row { align-items: flex-start; flex-direction: column; }
  .card-count { width: 100%; margin: 4px 0 0; }
}
</style>