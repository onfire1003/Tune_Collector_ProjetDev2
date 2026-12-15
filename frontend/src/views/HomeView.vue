<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useAuth } from '../composables/useAuth.js';
import { refreshCredits } from '../composables/useCredits.js';
import { fetchMyPacks, openMyPack } from '../services/packs.service.js';
import PackOpening from '../components/PackOpening.vue';

const { user } = useAuth();

// { packs, maxPacks, nextPackInMs, credits, price, cardsPerPack } renvoyé par le serveur
const status = ref(null);
const opening = ref(false);
const openedCards = ref(null);
const error = ref('');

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
  timer = setInterval(tick, 1000);
});

onUnmounted(() => clearInterval(timer));

async function openPack() {
  if (opening.value || !canOpen.value) return;
  opening.value = true;
  error.value = '';

  try {
    const res = await openMyPack();
    if (!res.ok) {
      error.value = res.data?.error ?? 'Impossible d\'ouvrir le paquet.';
      return;
    }

    const { cards, ...rest } = res.data;
    applyStatus(rest);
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
    <p class="subtitle">Découvrez 5 nouvelles cartes de rap US</p>

    <ul class="types">
      <li class="chip titres">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
          <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
        </svg>
        Titres
      </li>

      <li class="chip albums">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
        Albums
      </li>

      <li class="chip artistes">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
        Artistes
      </li>
    </ul>

    <a href="#" class="how">Comment ça marche ?</a>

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

    <PackOpening v-if="openedCards" :cards="openedCards" @close="openedCards = null" />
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

.stock-label {
  color: var(--muted);
  font-size: .85rem;
}
</style>