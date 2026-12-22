<script setup>
import { computed, ref, watch } from 'vue';
import backImage from '../assets/cards/dos.png';
import backHoverImage from '../assets/cards/dos-hover.png';

// <MusicCard :card="carte" /> pour la face, <MusicCard back /> pour le dos
const props = defineProps({
  card: { type: Object, default: null },
  back: { type: Boolean, default: false },
});

const TYPE_LABELS = { track: 'Titre', album: 'Album', artist: 'Artiste' };
const RARITY_LABELS = { commun: 'Commun', rare: 'Rare', or: 'Or', platine: 'Platine', diamant: 'Diamant' };
const RECORD_TYPE_LABELS = { album: 'Album', ep: 'EP', single: 'Single' };

// si le type ou la rareté est bizarre on met titre / commun par défaut
const type = computed(() => (props.card?.type in TYPE_LABELS ? props.card.type : 'track'));
const rarity = computed(() => (props.card?.rarity in RARITY_LABELS ? props.card.rarity : 'commun'));
const isArtist = computed(() => type.value === 'artist');

// si l'image charge pas on affiche le vide de la maquette
const imageFailed = ref(false);
watch(() => props.card?.image, () => { imageFailed.value = false; });
const showImage = computed(() => Boolean(props.card?.image) && !imageFailed.value);

const year = computed(() => props.card?.releaseDate?.slice(0, 4) || null);

// ligne du bas : année · truc en couleur
const details = computed(() => {
  const card = props.card;
  if (!card) return { year: null, info: null };

  if (type.value === 'artist') {
    // ex : 1,2 M fans
    const fans = typeof card.popularity === 'number'
      ? new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(card.popularity) + ' fans'
      : null;
    return { year: null, info: fans };
  }

  if (type.value === 'album') {
    return { year: year.value, info: RECORD_TYPE_LABELS[card.recordType] ?? null };
  }

  return { year: year.value, info: card.album ?? null };
});
</script>

<template>
  <!-- dos -->
  <div v-if="back" class="card card-back">
    <img class="back-image" :src="backImage" alt="" draggable="false" />
    <img class="back-image-hover" :src="backHoverImage" alt="" draggable="false" />
  </div>

  <!-- face -->
  <article
    v-else-if="card"
    class="card card-face"
    :class="[`type-${type}`, `rarity-${rarity}`]"
    :aria-label="`Carte ${TYPE_LABELS[type]} ${RARITY_LABELS[rarity]} : ${card.title}`"
  >
    <span v-if="rarity === 'platine' || rarity === 'diamant'" class="shine" aria-hidden="true"></span>
    <span v-if="card.event" class="event-ribbon" :title="card.event.name">★ Édition {{ card.event.name }}</span>

    <header class="badges">
      <span class="type-badge">
        <svg v-if="type === 'track'" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
        </svg>
        <svg v-else-if="type === 'album'" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="2" />
        </svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><path d="M12 19v3" />
        </svg>
        {{ TYPE_LABELS[type] }}
      </span>

      <span class="rarity-badge">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="gem" d="M7 4h10l5 6-10 11L2 10Z" /></svg>
        {{ RARITY_LABELS[rarity] }}
      </span>
    </header>

    <!-- artiste = photo ronde -->
    <div v-if="isArtist" class="photo">
      <img v-if="showImage" :src="card.image" alt="" loading="lazy" @error="imageFailed = true" />
      <span v-else class="empty">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" /></svg>
        Photo
      </span>
    </div>

    <!-- titre / album = pochette + vinyle -->
    <div v-else class="visual">
      <span class="vinyl" aria-hidden="true"><span class="vinyl-label"></span></span>
      <div class="cover">
        <img v-if="showImage" :src="card.image" alt="" loading="lazy" @error="imageFailed = true" />
        <span v-else class="empty">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
          </svg>
          Pochette
        </span>
      </div>
    </div>

    <div class="infos">
      <h3 class="title" :title="card.title">{{ card.title }}</h3>
      <p v-if="!isArtist && card.artist" class="artist">{{ card.artist }}</p>
      <p v-if="details.year || details.info" class="meta">
        <span v-if="details.year">{{ details.year }}</span>
        <span v-if="details.year && details.info" class="dot">·</span>
        <span v-if="details.info" class="info">{{ details.info }}</span>
      </p>
    </div>

    <a
      v-if="card.deezerUrl"
      class="deezer"
      :href="card.deezerUrl"
      target="_blank"
      rel="noopener noreferrer"
      title="Écouter sur Deezer"
      aria-label="Écouter sur Deezer"
      @click.stop
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      </svg>
    </a>
  </article>
</template>

<style scoped>
/* carte d'événement (V2-04) : bandeau doré en bas */
.event-ribbon {
  position: absolute;
  z-index: 3;
  left: 50%;
  bottom: .7em;
  max-width: 90%;
  transform: translateX(-50%);
  padding: .25em .8em;
  border-radius: 999px;
  background: linear-gradient(90deg, #ffd27a, #ffb347);
  color: #2a1c00;
  font-size: .8em;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  box-shadow: 0 4px 12px rgb(0 0 0 / .35);
}

/* tout est en em, comme ça on change --card-width et toute la carte suit */
.card {
  --w: var(--card-width, 240px);
  position: relative;
  width: var(--w);
  aspect-ratio: 240 / 336;
  font-size: calc(var(--w) / 24);
  flex-shrink: 0;
}

/* dos */
.card-back img { display: block; user-select: none; pointer-events: none; }
.back-image { width: 100%; height: 100%; }
/* l'image hover a du halo autour, d'où les valeurs chelou */
.back-image-hover {
  position: absolute;
  left: -14.96%;
  top: -10.67%;
  width: 130.31%;
  height: auto;
  opacity: 0;
  transition: opacity .2s ease;
}
.card-back:hover .back-image-hover { opacity: 1; }

/* face */
.card-face {
  --rarity: var(--rarity-commun);
  --border-width: .2em;
  --border: linear-gradient(var(--rarity), var(--rarity));
  --glow: none;
  --type: var(--type-track);

  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: calc(2.1em - var(--border-width)) calc(1.8em - var(--border-width));
  border: var(--border-width) solid transparent;
  border-radius: 2em;
  background: var(--card-bg) padding-box, var(--border) border-box;
  box-shadow: var(--glow);
  color: var(--text);
  font-family: 'Space Grotesk', system-ui, sans-serif;
  overflow: hidden;
  isolation: isolate;
}

.type-album { --type: var(--type-album); }
.type-artist { --type: var(--type-artist); }

/* contour et halo par rareté (valeurs du figma) */
.rarity-rare { --rarity: var(--rarity-rare); --border-width: .3em; }
.rarity-or {
  --rarity: var(--rarity-or);
  --border-width: .3em;
  --border: linear-gradient(160deg, #fff1c2 0%, #ffd27a 50%, #e8a13c 100%);
  --glow: 0 0 3.2em rgb(255 210 122 / .45);
}
.rarity-platine {
  --rarity: var(--rarity-platine);
  --border-width: .4em;
  --border: linear-gradient(160deg, #fff 0%, #aeb9cc 22%, #f4f7fb 45%, #7e8ba3 68%, #e8edf5 85%, #fff 100%);
  --glow: 0 0 4.4em rgb(229 237 255 / .55), 0 0 1em rgb(255 255 255 / .35);
}
.rarity-diamant {
  --rarity: var(--rarity-diamant);
  --border-width: .4em;
  --border: linear-gradient(160deg, #9ff3ff 0%, #b48cff 25%, #ff9fd8 50%, #fff1c2 70%, #9ff3ff 85%, #b48cff 100%);
  --glow: -.6em -.4em 4.6em rgb(159 243 255 / .6), .6em .6em 4em rgb(255 159 216 / .45), 0 0 .8em rgb(255 255 255 / .35);
}

/* petit reflet pour platine et diamant */
.shine {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: linear-gradient(115deg, transparent 25%, rgb(255 255 255 / .07) 40%, rgb(159 243 255 / .12) 48%, rgb(255 159 216 / .1) 56%, transparent 70%);
}
.rarity-platine .shine { background: linear-gradient(115deg, transparent 25%, rgb(255 255 255 / .1) 45%, transparent 65%); }

/* badges en haut */
.badges { display: flex; justify-content: space-between; align-items: center; height: 2.4em; }
.type-badge, .rarity-badge {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  font-weight: 500;
  white-space: nowrap;
}
.type-badge {
  gap: .4em;
  height: calc(2.4em / 1.3);
  padding: 0 .85em 0 .7em;
  background: color-mix(in srgb, var(--type) 12%, transparent);
  color: var(--type);
  font-size: 1.3em;
}
.type-badge svg { width: 1.1em; height: 1.1em; }
.rarity-badge {
  gap: .35em;
  height: calc(2.2em / 1.05);
  padding: 0 .85em 0 .75em;
  background: color-mix(in srgb, var(--rarity) 16%, transparent);
  color: var(--rarity);
  font-size: 1.05em;
  font-weight: 700;
}
.rarity-badge svg { width: 1.1em; height: 1.1em; }
.rarity-badge, .type-badge { line-height: 1; }
.rarity-diamant .rarity-badge {
  border: .1em solid transparent;
  background: linear-gradient(rgb(159 243 255 / .14), rgb(159 243 255 / .14)) padding-box, linear-gradient(#212c42, #212c42) padding-box, var(--border) border-box;
  color: var(--rarity);
}

svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex-shrink: 0; }
svg .gem { fill: currentColor; stroke: none; }

/* pochette + vinyle */
.visual { position: relative; height: 14.8em; margin-top: 2.8em; }
.cover, .vinyl { position: absolute; top: 0; width: 14.8em; height: 14.8em; }
.cover {
  left: 0;
  z-index: 1;
  border-radius: .8em;
  overflow: hidden;
  background: linear-gradient(145deg, #5d7299 0%, #2f3b57 100%);
  box-shadow: .6em .4em 1.6em rgb(0 0 0 / .45);
}
.type-album .cover { background: linear-gradient(145deg, #7d72a8 0%, #2e3552 100%); }
.vinyl {
  left: 6em;
  border-radius: 50%;
  background:
    radial-gradient(circle, transparent 0 34%, rgb(255 255 255 / .05) 34.5% 35%, transparent 35.5% 44%, rgb(255 255 255 / .05) 44.5% 45%, transparent 45.5% 54%, rgb(255 255 255 / .05) 54.5% 55%, transparent 55.5% 64%, rgb(255 255 255 / .05) 64.5% 65%, transparent 65.5% 74%, rgb(255 255 255 / .05) 74.5% 75%, transparent 75.5% 84%, rgb(255 255 255 / .05) 84.5% 85%, transparent 85.5%),
    #0b0d13;
}
.vinyl-label {
  position: absolute;
  inset: 33%;
  border-radius: 50%;
  background: var(--rarity);
}
.rarity-or .vinyl-label, .rarity-platine .vinyl-label, .rarity-diamant .vinyl-label { background: var(--border); }

/* photo artiste */
.photo {
  align-self: center;
  box-sizing: border-box;
  width: 16.6em;
  height: 16.6em;
  margin-top: 1.9em;
  border: .4em solid transparent;
  border-radius: 50%;
  background: linear-gradient(145deg, #3a4b68, #222d44) padding-box, var(--border) border-box;
  overflow: hidden;
}

.cover img, .photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
.photo img { border-radius: 50%; }

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: .6em;
  height: 100%;
  color: rgb(238 242 248 / .55);
  font-size: 1.15em;
}
.empty svg { width: 3.4em; height: 3.4em; stroke-width: 1.5; }

/* textes */
.infos { margin-top: 2.2em; padding-right: 3em; min-width: 0; }
.type-artist .infos { margin-top: 1.5em; }
.type-artist .infos { padding: 0 3em; text-align: center; }
.title {
  margin: 0;
  font-family: 'Nunito', sans-serif;
  font-size: 1.7em;
  font-weight: 800;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.type-artist .title { font-size: 2em; }
.artist, .meta {
  margin: .35em 0 0;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.artist { font-size: 1.25em; }
.meta { font-size: 1.15em; }
.dot { margin: 0 .45em; }
.info { color: var(--rarity); }
.rarity-commun .info { color: inherit; }

/* bouton deezer */
.deezer {
  position: absolute;
  right: 1.4em;
  bottom: 1.4em;
  display: grid;
  place-items: center;
  width: 2.6em;
  height: 2.6em;
  border-radius: 50%;
  background: rgb(255 255 255 / .06);
  color: var(--muted);
  transition: background .15s, color .15s;
}
.deezer svg { width: 1.3em; height: 1.3em; }
.deezer:hover, .deezer:focus-visible { background: rgb(255 255 255 / .14); color: var(--text); }
</style>
