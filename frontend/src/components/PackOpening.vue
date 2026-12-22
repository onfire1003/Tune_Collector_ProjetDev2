<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import MusicCard from './MusicCard.vue';

// <PackOpening :cards="instances" @close="..." />
// Les cartes sont déjà dans la collection quand cette fenêtre s'ouvre : l'animation n'est que visuelle
// et peut être passée à tout moment (V2-02).
const props = defineProps({
  cards: { type: Array, required: true }, // instances { id, card, ... }
  title: { type: String, default: '' }, // nom de l'événement, vide pour un paquet normal
});
const emit = defineEmits(['close']);

const INTRO_MS = 1900;
const RARITY_ORDER = ['commun', 'rare', 'or', 'platine', 'diamant'];

// 'intro' : le paquet tremble puis s'ouvre ; 'cards' : les cartes face cachée
const phase = ref('intro');
const revealed = ref(new Set());
let timer = null;

const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// la meilleure rareté du paquet colore l'éclat de l'ouverture
const bestRarity = computed(() => props.cards
    .map((item) => item.card?.rarity)
    .reduce((best, r) => (RARITY_ORDER.indexOf(r) > RARITY_ORDER.indexOf(best) ? r : best), 'commun'));

function startIntro() {
  clearTimeout(timer);
  revealed.value = new Set();
  if (reducedMotion) {
    phase.value = 'cards';
    return;
  }
  phase.value = 'intro';
  timer = setTimeout(skipIntro, INTRO_MS);
}

function skipIntro() {
  clearTimeout(timer);
  phase.value = 'cards';
}

watch(() => props.cards, startIntro);
onMounted(() => {
  startIntro();
  window.addEventListener('keydown', onKey);
});
onUnmounted(() => {
  clearTimeout(timer);
  window.removeEventListener('keydown', onKey);
});

function onKey(event) {
  if (event.key !== 'Escape') return;
  if (phase.value === 'intro') skipIntro();
  else emit('close');
}

function reveal(id) {
  revealed.value = new Set(revealed.value).add(id);
}

function revealAll() {
  revealed.value = new Set(props.cards.map((item) => item.id));
}
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-label="Cartes obtenues">
    <!-- intro : paquet qui tremble, puis éclat -->
    <div v-if="phase === 'intro'" class="intro" :class="`glow-${bestRarity}`">
      <p v-if="title" class="event-title">★ {{ title }}</p>
      <div class="pack" aria-hidden="true">
        <img src="/paquet.png" alt="" draggable="false" />
        <span class="burst"></span>
      </div>
      <button type="button" class="btn skip" @click="skipIntro">Passer l'animation</button>
    </div>

    <template v-else>
      <h2>{{ title ? `Tes cartes ${title}` : 'Tes nouvelles cartes' }}</h2>

      <div class="cards">
        <button
            v-for="(item, index) in cards"
            :key="item.id"
            type="button"
            class="slot"
            :style="{ '--i': index }"
            :aria-label="revealed.has(item.id) ? item.card.title : 'Retourner la carte'"
            @click="reveal(item.id)"
        >
          <span class="flip" :class="{ 'is-revealed': revealed.has(item.id) }">
            <MusicCard v-if="revealed.has(item.id)" :card="item.card" />
            <MusicCard v-else back />
          </span>
        </button>
      </div>

      <div class="actions">
        <button v-if="revealed.size < cards.length" type="button" class="btn" @click="revealAll">Tout retourner</button>
        <button v-else type="button" class="btn primary" @click="$emit('close')">Continuer</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 32px;
  padding: 32px;
  background: rgba(10, 14, 24, .92);
  overflow-y: auto;
}
h2 { margin: 0; font-size: 2rem; text-align: center; }

/* ---- intro ---- */
.intro { display: grid; justify-items: center; gap: 28px; }
.event-title { margin: 0; color: #ffd27a; font-weight: 800; }
.pack { position: relative; width: 260px; }
.pack img {
  display: block;
  width: 100%;
  animation: shake 1.2s ease-in-out both, open .5s ease-in 1.35s forwards;
}
.burst {
  position: absolute;
  inset: 50% auto auto 50%;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  transform: translate(-50%, -50%) scale(0);
  background: radial-gradient(circle, #fff 0%, var(--glow) 40%, transparent 70%);
  animation: burst .6s ease-out 1.3s forwards;
}
.glow-commun { --glow: var(--rarity-commun); }
.glow-rare { --glow: var(--rarity-rare); }
.glow-or { --glow: var(--rarity-or); }
.glow-platine { --glow: var(--rarity-platine); }
.glow-diamant { --glow: var(--rarity-diamant); }

@keyframes shake {
  0%, 100% { transform: rotate(0) scale(1); }
  15% { transform: rotate(-4deg) scale(1.02); }
  30% { transform: rotate(4deg) scale(1.04); }
  45% { transform: rotate(-6deg) scale(1.06); }
  60% { transform: rotate(6deg) scale(1.08); }
  75% { transform: rotate(-3deg) scale(1.1); }
}
@keyframes open {
  to { transform: scale(1.4); opacity: 0; filter: brightness(2); }
}
@keyframes burst {
  to { transform: translate(-50%, -50%) scale(40); opacity: 0; }
}

/* ---- cartes ---- */
.cards {
  --card-width: 200px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 24px;
}
.slot {
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  animation: deal .45s cubic-bezier(.2, .8, .3, 1.2) both;
  animation-delay: calc(var(--i) * 90ms);
}
.flip { display: block; }
.flip.is-revealed { animation: flip .4s ease-out; }

@keyframes deal {
  from { transform: translateY(60px) rotate(-8deg) scale(.6); opacity: 0; }
  to { transform: none; opacity: 1; }
}
@keyframes flip {
  from { transform: rotateY(90deg); }
  to { transform: rotateY(0); }
}

.actions { display: flex; gap: 12px; }
.btn { padding: 10px 22px; border-radius: 999px; border: 1px solid var(--border); background: var(--panel); color: var(--text); font: inherit; font-size: .8rem; font-weight: 700; cursor: pointer; }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #12203b; }
.skip { background: transparent; }

@media (prefers-reduced-motion: reduce) {
  .slot, .flip.is-revealed { animation: none; }
}
</style>
