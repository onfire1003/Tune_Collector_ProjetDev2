<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MusicCard from '../components/MusicCard.vue';
import { fetchMyCard } from '../services/collection.service.js';

const route = useRoute();
const router = useRouter();

// { id, card, acquiredAt, serialNumber, circulation, extras }
const item = ref(null);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    const res = await fetchMyCard(route.params.id);

    // session expirée entre-temps : retour à la connexion
    if (res.status === 401) {
      router.push({ name: 'login', query: { redirect: route.fullPath } });
      return;
    }
    if (res.status === 404) {
      error.value = 'Cette carte est introuvable dans ta collection.';
      return;
    }
    if (!res.ok) {
      error.value = res.data?.error ?? 'Impossible de charger la carte.';
      return;
    }

    item.value = res.data;
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
});

const TYPE_LABELS = { track: 'Titre', album: 'Album', artist: 'Artiste' };
const RARITY_LABELS = { commun: 'Commun', rare: 'Rare', or: 'Or', platine: 'Platine', diamant: 'Diamant' };
const RECORD_TYPE_LABELS = { album: 'Album', ep: 'EP', single: 'Single' };

const card = computed(() => item.value?.card ?? null);
const type = computed(() => (card.value?.type in TYPE_LABELS ? card.value.type : 'track'));
const rarity = computed(() => (card.value?.rarity in RARITY_LABELS ? card.value.rarity : 'commun'));

// ---- formatage ----
const longDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });

const formatDate = (value, formatter) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : formatter.format(date);
};

const formatDuration = (seconds) => {
  if (typeof seconds !== 'number' || seconds <= 0) return null;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}` : `${minutes}:${secs}`;
};

// ---- textes ----
const subtitle = computed(() => {
  const c = card.value;
  if (!c) return '';
  if (type.value === 'artist') {
    return typeof c.popularity === 'number' ? `${compact.format(c.popularity)} fans sur Deezer` : '';
  }
  return [c.artist, type.value === 'track' ? c.album : null].filter(Boolean).join(' · ');
});

const serialLabel = computed(() => {
  if (!item.value?.serialNumber) return '';
  const n = String(item.value.serialNumber).padStart(3, '0');
  return `Carte n° ${n} / ${item.value.circulation}`;
});

// Les cases du panneau d'infos. Une info absente s'affiche "—" pour garder la grille alignée.
const facts = computed(() => {
  const c = card.value;
  const extras = item.value?.extras ?? {};
  if (!c) return [];

  const circulation = item.value.circulation
      ? `${item.value.circulation} en circulation`
      : null;
  const obtained = formatDate(item.value.acquiredAt, shortDate);
  const popularity = typeof c.popularity === 'number' ? compact.format(c.popularity) : null;

  if (type.value === 'artist') {
    return [
      { label: 'Fans', value: popularity },
      { label: 'Albums', value: extras.albumCount },
      { label: 'Exemplaires', value: circulation },
      { label: 'Obtenue le', value: obtained },
    ];
  }

  const release = formatDate(c.releaseDate, longDate);

  if (type.value === 'album') {
    return [
      { label: 'Date de sortie', value: release },
      { label: 'Type', value: RECORD_TYPE_LABELS[c.recordType] },
      { label: 'Genre', value: extras.genre },
      { label: 'Durée', value: formatDuration(extras.duration) },
      { label: 'Label', value: extras.label },
      { label: 'Titres', value: extras.trackCount },
      { label: 'Exemplaires', value: circulation },
      { label: 'Obtenue le', value: obtained },
    ];
  }

  return [
    { label: 'Date de sortie', value: release },
    { label: 'Album', value: c.album },
    { label: 'Genre', value: extras.genre },
    { label: 'Durée', value: formatDuration(extras.duration) },
    { label: 'Label', value: extras.label },
    { label: 'Popularité', value: popularity },
    { label: 'Exemplaires', value: circulation },
    { label: 'Obtenue le', value: obtained },
  ];
});

// Liens "Écouter sur" : on n'a que le lien Deezer, les autres plateformes ouvrent une recherche
const listenLinks = computed(() => {
  const c = card.value;
  if (!c) return [];
  const query = encodeURIComponent([c.title, type.value === 'artist' ? null : c.artist].filter(Boolean).join(' '));

  return [
    { name: 'Spotify', url: `https://open.spotify.com/search/${query}` },
    { name: 'Apple Music', url: `https://music.apple.com/search?term=${query}` },
    { name: 'YouTube Music', url: `https://music.youtube.com/search?q=${query}` },
    { name: 'Deezer', url: c.deezerUrl || `https://www.deezer.com/search/${query}` },
  ];
});
</script>

<template>
  <section class="detail">
    <div class="detail__inner">
      <RouterLink :to="{ name: 'collection' }" class="back">← Retour à ma collection</RouterLink>

      <p v-if="loading" class="state-message">Chargement de la carte…</p>
      <p v-else-if="error" class="state-message state-message--error" role="alert">{{ error }}</p>

      <div v-else-if="card" class="detail__layout">
        <!-- colonne gauche : la carte -->
        <aside class="showcase">
          <div class="showcase__card">
            <MusicCard :card="card" />
          </div>
          <p v-if="serialLabel" class="serial">{{ serialLabel }}</p>
        </aside>

        <!-- colonne droite : les infos -->
        <div class="info">
          <div class="chips">
            <span class="chip chip--type" :class="`chip--${type}`">{{ TYPE_LABELS[type] }}</span>
            <span class="chip chip--rarity" :class="`chip--${rarity}`">{{ RARITY_LABELS[rarity] }}</span>
          </div>

          <h1 class="title">{{ card.title }}</h1>
          <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>

          <dl class="facts" :class="{ 'facts--short': facts.length <= 4 }">
            <div v-for="fact in facts" :key="fact.label" class="fact">
              <dt>{{ fact.label }}</dt>
              <dd>{{ fact.value ?? '—' }}</dd>
            </div>
          </dl>

          <h2>Écouter sur</h2>
          <ul class="listen">
            <li v-for="link in listenLinks" :key="link.name">
              <a :href="link.url" target="_blank" rel="noopener noreferrer">
                {{ link.name }}
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                </svg>
              </a>
            </li>
          </ul>

          <h2>Que veux-tu faire avec cette carte ?</h2>
          <div class="actions">
            <!-- pas encore branchées : le marché, les enchères et la vitrine n'ont pas de routes côté serveur -->
            <button type="button" class="action action--primary" disabled>Vente rapide</button>
            <button type="button" class="action" disabled>Mettre aux enchères</button>
            <button type="button" class="action" disabled>Mettre en vitrine</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.detail { width: 100%; align-self: start; padding: 8px 32px 64px; }
.detail__inner { max-width: 1120px; margin: 0 auto; }

.back { display: inline-block; margin-bottom: 28px; color: var(--accent); font-size: .78rem; }
.back:hover { text-decoration: underline; }

.detail__layout { display: grid; grid-template-columns: 320px minmax(0, 1fr); gap: 48px; align-items: start; }

/* carte à gauche : plus grande que dans la grille (MusicCard suit --card-width) */
.showcase { display: grid; justify-items: center; gap: 14px; }
.showcase__card { --card-width: 300px; }
.serial { margin: 0; color: var(--muted); font-size: .72rem; }

.chips { display: flex; gap: 8px; margin-bottom: 14px; }
.chip {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: .68rem;
  font-weight: 700;
  background: #29354c;
}
.chip--track { color: var(--type-track); }
.chip--album { color: var(--type-album); }
.chip--artist { color: var(--type-artist); }
.chip--rarity { border: 1px solid currentColor; background: transparent; }
.chip--commun { color: var(--rarity-commun); }
.chip--rare { color: var(--rarity-rare); }
.chip--or { color: var(--rarity-or); }
.chip--platine { color: var(--rarity-platine); }
.chip--diamant { color: var(--rarity-diamant); }

.title { margin: 0; font-size: clamp(2rem, 4.5vw, 3.2rem); line-height: 1.05; overflow-wrap: anywhere; }
.subtitle { margin: 10px 0 0; color: var(--muted); font-size: .95rem; }

h2 { margin: 36px 0 14px; font-family: 'Nunito', sans-serif; font-size: 1.1rem; }

.facts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 22px 20px;
  margin: 28px 0 0;
  padding: 22px 24px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
}
.facts--short { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.fact { min-width: 0; }
.fact dt { margin-bottom: 6px; color: var(--muted); font-size: .66rem; }
.fact dd { margin: 0; font-size: .8rem; font-weight: 700; overflow-wrap: anywhere; }

.listen { display: flex; flex-wrap: wrap; gap: 10px; margin: 0; padding: 0; list-style: none; }
.listen a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--panel);
  font-size: .75rem;
  font-weight: 500;
  transition: border-color .15s, background .15s;
}
.listen a:hover, .listen a:focus-visible { border-color: var(--accent); background: var(--panel-input); }
.listen svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; color: var(--muted); }

.actions { display: flex; flex-wrap: wrap; gap: 10px; }
.action {
  padding: 9px 16px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--panel);
  color: var(--text);
  font: inherit;
  font-size: .75rem;
  font-weight: 500;
}
.action--primary { border-color: transparent; background: var(--accent); color: #14203a; font-weight: 700; }
.action:disabled { opacity: .55; cursor: not-allowed; }
.hint { margin: 10px 0 0; color: var(--muted); font-size: .7rem; }

.state-message { margin: 48px 0; color: var(--muted); text-align: center; font-size: .9rem; }
.state-message--error { color: #ff7a7a; }

@media (max-width: 900px) {
  .detail { padding: 8px 18px 48px; }
  .detail__layout { grid-template-columns: 1fr; gap: 32px; }
  .facts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>