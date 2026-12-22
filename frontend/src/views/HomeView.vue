<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useAuth } from '../composables/useAuth.js';
import { refreshCredits } from '../composables/useCredits.js';
import { fetchMyPacks, openMyPack } from '../services/packs.service.js';
import { fetchEvents, openEventPack } from '../services/events.service.js';
import PackOpening from '../components/PackOpening.vue';

const { user } = useAuth();

// { packs, maxPacks, nextPackInMs, credits, price, cardsPerPack } renvoyé par le serveur
const status = ref(null);
const opening = ref(false);
const openedCards = ref(null);
const openedTitle = ref('');
const error = ref('');

// Catégorie choisie avant l'ouverture (MVP-10)
const CATEGORIES = [
  { value: 'mixed', label: 'Mélangé', className: 'mixed' },
  { value: 'track', label: 'Titres', className: 'titres' },
  { value: 'album', label: 'Albums', className: 'albums' },
  { value: 'artist', label: 'Artistes', className: 'artistes' },
];
const category = ref('mixed');
const showHelp = ref(false);

// Événements spéciaux (V2-04)
const events = ref([]);
const eventBusy = ref('');
const eventError = ref('');

async function loadEvents() {
  if (!user.value) return;
  const res = await fetchEvents().catch(() => null);
  events.value = res?.ok ? res.data : [];
}

const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
const period = (event) => `du ${dayFormat.format(new Date(event.startsAt))} au ${dayFormat.format(new Date(event.endsAt))}`;

async function openEvent(event) {
  if (eventBusy.value) return;
  eventBusy.value = event.id;
  eventError.value = '';
  try {
    const res = await openEventPack(event.id);
    if (!res.ok) {
      eventError.value = res.data?.error ?? 'Impossible d\'ouvrir ce paquet.';
      return;
    }
    openedTitle.value = event.name;
    openedCards.value = res.data.cards;
    refreshCredits();
    await Promise.all([loadEvents(), loadStatus()]);
  } catch {
    eventError.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    eventBusy.value = '';
  }
}

// Prochain paquet gratuit : heure locale calculée à partir du délai donné par le serveur
const nextPackAt = ref(null);
const now = ref(Date.now());
let timer = null;
let refreshing = false;

const canOpen = computed(() => Boolean(status.value)
    && (status.value.packs > 0 || status.value.credits >= status.value.price));

const countdown = computed(() => {
  if (nextPackAt.value === null) return '';
  const seconds = Math.max(0, Math.ceil((nextPackAt.value - now.value) / 1000));
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
});

function applyStatus(data) {
  status.value = data;
  nextPackAt.value = data?.nextPackInMs == null ? null : Date.now() + data.nextPackInMs;
}

async function loadStatus() {
  if (!user.value) return;
  const res = await fetchMyPacks().catch(() => null);
  applyStatus(res?.ok ? res.data : null);
}

async function tick() {
  now.value = Date.now();
  // Le minuteur est écoulé : on redemande au serveur le nouveau nombre de paquets
  if (nextPackAt.value !== null && now.value >= nextPackAt.value && !refreshing && !opening.value) {
    refreshing = true;
    await loadStatus();
    refreshing = false;
  }
}

onMounted(() => {
  loadStatus();
  loadEvents();
  timer = setInterval(tick, 1000);
});

onUnmounted(() => clearInterval(timer));

async function openPack() {
  if (opening.value || !canOpen.value) return;
  opening.value = true;
  error.value = '';

  try {
    const res = await openMyPack(category.value);
    if (!res.ok) {
      error.value = res.data?.error ?? 'Impossible d\'ouvrir le paquet.';
      return;
    }

    const { cards, ...rest } = res.data;
    applyStatus(rest);
    openedTitle.value = '';
    openedCards.value = cards;
    refreshCredits(); // le paquet a peut-être été payé en crédits
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    opening.value = false;
  }
}
</script>

<template>
  <section class="home">
    <h1>Ouvrir un paquet</h1>
    <p class="subtitle">Découvre 5 nouvelles cartes de rap</p>

    <div class="types" role="radiogroup" aria-label="Catégorie du paquet">
      <button
          v-for="c in CATEGORIES"
          :key="c.value"
          type="button"
          role="radio"
          class="chip"
          :class="[c.className, { selected: category === c.value }]"
          :aria-checked="category === c.value"
          @click="category = c.value"
      >
        <svg v-if="c.value === 'track'" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
          <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
        </svg>
        <svg v-else-if="c.value === 'album'" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
        <svg v-else-if="c.value === 'artist'" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
        <span v-else aria-hidden="true">✦</span>
        {{ c.label }}
      </button>
    </div>

    <button type="button" class="how" :aria-expanded="showHelp" @click="showHelp = !showHelp">Comment ça marche ?</button>
    <div v-if="showHelp" class="help">
      <p>Choisis une catégorie (titres, albums, artistes ou un mélange), puis clique sur le paquet : tu obtiens 5 cartes de rap tirées sur Deezer.</p>
      <p>Tu reçois un paquet gratuit toutes les 10 minutes (10 au maximum). Sans paquet gratuit, un paquet coûte 100 crédits.</p>
      <p>Plus un artiste, un album ou un titre est populaire, plus sa carte est rare : Commun, Rare, Or, Platine, Diamant.</p>
    </div>

    <!-- Utilisateur connecté -->
    <button
      v-if="user"
      class="pack-button"
      :disabled="!canOpen || opening"
      :aria-busy="opening"
      @click="openPack"
      aria-label="Ouvrir un paquet"
    >
      <img src="/paquet.png" alt="Paquet de cartes" />
    </button>

    <!-- Utilisateur non connecté -->
    <RouterLink v-else to="/login" class="pack-button">
      <img src="/paquet.png" alt="Se connecter pour ouvrir un paquet" />
    </RouterLink>

    <p v-if="opening" class="info">Ouverture du paquet…</p>
    <p v-else-if="error" class="info info--error" role="alert">{{ error }}</p>

    <div v-if="status" class="stock">
      <span class="count">
        <strong>{{ status.packs }}</strong> / {{ status.maxPacks }}
      </span>
      <span class="stock-label">paquets disponibles</span>
      <span v-if="countdown" class="stock-label">
        Prochain paquet gratuit dans <strong>{{ countdown }}</strong>
      </span>
      <span v-if="status.packs === 0" class="stock-label">
        Paquet suivant : {{ status.price }} crédits
      </span>
    </div>

    <section v-if="user && events.length" class="events" aria-labelledby="events-title">
      <h2 id="events-title">Événements spéciaux</h2>
      <p v-if="eventError" class="info info--error" role="alert">{{ eventError }}</p>
      <article v-for="event in events" :key="event.id" class="event" :class="`event--${event.status}`">
        <header>
          <span class="event__status">{{ event.status === 'active' ? 'En cours' : 'Bientôt' }}</span>
          <h3>{{ event.name }}</h3>
          <p class="event__period">{{ period(event) }}</p>
        </header>
        <p class="event__desc">{{ event.description }}</p>
        <ul class="event__rules">
          <li>{{ event.rules.cardsPerPack }} cartes « édition spéciale » par paquet</li>
          <li>{{ event.rules.freePerDay }} paquet gratuit par 24 h, puis {{ event.rules.price }} crédits</li>
          <li>{{ event.rules.maxPerDay }} paquets maximum par 24 h</li>
          <li>Artistes : {{ event.artists.join(', ') }}</li>
        </ul>
        <div v-if="event.status === 'active'" class="event__actions">
          <button
              type="button"
              class="event__open"
              :disabled="eventBusy !== '' || event.remainingToday === 0"
              @click="openEvent(event)"
          >
            <template v-if="eventBusy === event.id">Ouverture…</template>
            <template v-else-if="event.remainingToday === 0">Limite du jour atteinte</template>
            <template v-else>Ouvrir ({{ event.nextPrice === 0 ? 'gratuit' : `${event.nextPrice} crédits` }})</template>
          </button>
          <span class="stock-label">{{ event.remainingToday }} / {{ event.rules.maxPerDay }} restants aujourd'hui</span>
        </div>
      </article>
    </section>

    <PackOpening v-if="openedCards" :cards="openedCards" :title="openedTitle" @close="openedCards = null" />
  </section>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

h1 {
  margin: 0;
  font-size: 3.2rem;
  font-weight: 800;
}

.subtitle {
  margin: 18px 0 14px;
  color: var(--muted);
  font-size: 1.15rem;
}

.types {
  display: flex;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: .78rem;
  font-weight: 500;
}

.chip {
  border: 1px solid transparent;
  font: inherit;
  font-size: .78rem;
  cursor: pointer;
  opacity: .6;
  transition: opacity .15s, border-color .15s;
}

.chip:hover { opacity: .9; }
.chip.selected { opacity: 1; border-color: currentColor; }

.chip.mixed {
  background: #3a3423;
  color: #ffd27a;
}

.chip.titres {
  background: #28375a;
  color: #a9c4ff;
}

.chip.albums {
  background: #2b2b4e;
  color: #c6b6f6;
}

.chip.artistes {
  background: #1f3a3d;
  color: #90e4b8;
}

.how {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
  margin: 18px 0 30px;
  color: var(--accent);
  font-size: .85rem;
  font-weight: 500;
}

.how:hover {
  text-decoration: underline;
}

.pack-button {
  display: block;
  margin-top: 25px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}

.pack-button img {
  display: block;
  width: 258px;
  height: auto;
  transform: scale(1.4);
  transform-origin: center;
  transition: transform 0.25s ease, filter 0.25s ease;
}

/* Zoom uniquement quand la souris est sur l'image */
.pack-button img:hover {
  transform: scale(1.5);
  filter: brightness(1.03) saturate(1.05);
}

.pack-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pack-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 6px;
  border-radius: 12px;
}

.stock {
  display: grid;
  gap: 4px;
  margin-top: 24px;
  padding: 18px 36px;
  border-radius: 18px;
  background: var(--panel);
  border: 1px solid var(--border);
}

.count {
  font-family: 'Nunito', sans-serif;
  font-size: 1.7rem;
  font-weight: 800;
  color: var(--muted);
}

.count strong {
  color: var(--accent);
  font-weight: 800;
}

.info {
  margin: 28px 0 0;
  color: var(--muted);
  font-size: .9rem;
}

.info--error {
  color: #ff7a7a;
}

.help {
  max-width: 560px;
  margin: -16px 0 24px;
  padding: 12px 18px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
  color: var(--muted);
  font-size: .8rem;
  text-align: left;
}

.help p { margin: 6px 0; }

.events {
  display: grid;
  gap: 14px;
  width: min(760px, 100%);
  margin-top: 44px;
  text-align: left;
}

.events h2 { margin: 0; font-family: 'Nunito', sans-serif; font-size: 1.5rem; text-align: center; }

.event {
  padding: 18px 22px;
  border: 1px solid var(--border);
  border-radius: 18px;
  background: var(--panel);
}

.event--active { border-color: #ffd27a; box-shadow: 0 0 24px rgb(255 210 122 / .12); }
.event--upcoming { opacity: .75; }
.event h3 { margin: 4px 0 0; font-size: 1.1rem; }
.event__status { color: #ffd27a; font-size: .7rem; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; }
.event--upcoming .event__status { color: var(--muted); }
.event__period { margin: 4px 0 0; color: var(--muted); font-size: .78rem; }
.event__desc { margin: 10px 0; font-size: .85rem; }
.event__rules { margin: 0; padding-left: 18px; color: var(--muted); font-size: .75rem; line-height: 1.6; }
.event__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin-top: 14px; }

.event__open {
  padding: 9px 20px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(90deg, #ffd27a, #ffb347);
  color: #2a1c00;
  font: inherit;
  font-size: .8rem;
  font-weight: 800;
  cursor: pointer;
}

.event__open:disabled { opacity: .5; cursor: not-allowed; }

.stock-label {
  color: var(--muted);
  font-size: .85rem;
}
</style>