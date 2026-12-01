<script setup>
import MusicCard from '../components/MusicCard.vue';

// Carte temporaire : ce même composant servira ensuite dans un v-for
// lorsque les cartes viendront de l'API.
const exampleCard = {
  id: 'example-humble',
  type: 'track',
  rarity: 'commun',
  title: 'HUMBLE.',
  artist: 'Kendrick Lamar',
  album: 'DAMN.',
  releaseDate: '2017-03-30',
};
</script>

<template>
  <section class="collection">
    <div class="collection__inner">
      <header class="collection__heading">
        <h1>Ma collection</h1>
        <p>128 cartes · 64 titres · 41 albums · 23 artistes</p>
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
        <span class="card-count">128 cartes</span>
      </div>

      <div class="collection-grid">
        <MusicCard :card="exampleCard" />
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

.collection__inner { max-width: 1220px; margin: 0 auto; }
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
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 22px;
  align-items: start;
  --card-width: 100%;
}
.collection-grid :deep(.card) { min-width: 0; }

@media (max-width: 680px) {
  .collection { padding: 32px 18px 48px; }
  .search-row { align-items: flex-start; flex-direction: column; }
  .card-count { width: 100%; margin: 4px 0 0; }
}
</style>
