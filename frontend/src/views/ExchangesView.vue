<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import ExchangeOffer from '../components/ExchangeOffer.vue';
import ProposeExchangeModal from '../components/ProposeExchangeModal.vue';
import { acceptExchange, declineExchange, fetchMyExchanges } from '../services/exchanges.service.js';
import { refreshCredits } from '../composables/useCredits.js';

const router = useRouter();

const exchanges = ref([]);
const pendingCount = ref(0);
const loading = ref(true);
const error = ref('');

// Filtres par type de carte. Aucun filtre actif = tous les échanges.
const FILTERS = [
  { type: 'track', label: 'Titres', icon: '♫' },
  { type: 'album', label: 'Albums', icon: '◎' },
  { type: 'artist', label: 'Artistes', icon: '♙' },
];
const activeTypes = ref([]);

function toggleFilter(type) {
  activeTypes.value = activeTypes.value.includes(type)
      ? activeTypes.value.filter((t) => t !== type)
      : [...activeTypes.value, type];
}

const visibleExchanges = computed(() => {
  if (!activeTypes.value.length) return exchanges.value;
  return exchanges.value.filter((exchange) =>
      [...exchange.give, ...exchange.receive].some((item) => activeTypes.value.includes(item.card?.type)),
  );
});

const pendingLabel = computed(() => {
  const n = pendingCount.value;
  return `${n} échange${n > 1 ? 's' : ''} en attente`;
});

async function loadExchanges() {
  try {
    const res = await fetchMyExchanges();

    // session expirée entre-temps : retour à la connexion
    if (res.status === 401) {
      goToLogin();
      return;
    }
    if (!res.ok) {
      error.value = res.data?.error ?? 'Impossible de charger les échanges.';
      return;
    }

    error.value = '';
    exchanges.value = res.data.exchanges;
    pendingCount.value = res.data.pendingCount;
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
}

function goToLogin() {
  router.push({ name: 'login', query: { redirect: '/echanges' } });
}

// Fenêtre "Proposer un échange"
const showPropose = ref(false);

async function onCreated() {
  showPropose.value = false;
  await loadExchanges(); // la nouvelle proposition apparaît dans la liste
}

// Réponse à une proposition reçue
const busyId = ref('');
const actionError = ref('');

async function respond(id, action) {
  busyId.value = id;
  actionError.value = '';
  try {
    const res = await (action === 'accept' ? acceptExchange(id) : declineExchange(id));
    if (res.status === 401) return goToLogin();
    if (!res.ok) {
      actionError.value = res.data?.error ?? 'Impossible de répondre à cette proposition.';
    } else if (action === 'accept') {
      await refreshCredits(); // le solde affiché dans l'en-tête a pu changer
    }
    await loadExchanges(); // statut à jour, même après un refus du serveur (échange annulé par exemple)
  } catch {
    actionError.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    busyId.value = '';
  }
}

onMounted(loadExchanges);
</script>

<template>
  <section class="exchanges">
    <header class="exchanges__heading">
      <h1>Échanges</h1>
      <p>Propose des échanges à tes amis</p>
    </header>

    <div class="toolbar">
      <div class="filters" aria-label="Filtrer par type de carte">
        <button
            v-for="filter in FILTERS"
            :key="filter.type"
            type="button"
            class="filter"
            :class="{ active: activeTypes.includes(filter.type) }"
            :aria-pressed="activeTypes.includes(filter.type)"
            @click="toggleFilter(filter.type)"
        >
          <span aria-hidden="true">{{ filter.icon }}</span> {{ filter.label }}
        </button>
      </div>

      <div class="toolbar__actions">
        <span class="pending">{{ pendingLabel }}</span>
        <button type="button" class="propose" @click="showPropose = true">
          Proposer un échange
        </button>
      </div>
    </div>

    <p v-if="actionError" class="state-message state-message--error" role="alert">{{ actionError }}</p>

    <p v-if="loading" class="state-message">Chargement des échanges…</p>
    <p v-else-if="error" class="state-message state-message--error" role="alert">{{ error }}</p>
    <p v-else-if="!exchanges.length" class="state-message">
      Tu n'as encore aucun échange. Propose-en un à un de tes amis !
    </p>
    <p v-else-if="!visibleExchanges.length" class="state-message">
      Aucun échange ne correspond à ces filtres.
    </p>

    <ul v-else class="list">
      <li v-for="exchange in visibleExchanges" :key="exchange.id">
        <ExchangeOffer
            :exchange="exchange"
            :busy="busyId === exchange.id"
            @accept="respond($event, 'accept')"
            @decline="respond($event, 'decline')"
        />
      </li>
    </ul>

    <ProposeExchangeModal
        v-if="showPropose"
        @close="showPropose = false"
        @created="onCreated"
        @unauthorized="goToLogin"
    />
  </section>
</template>

<style scoped>
.exchanges { width: 100%; max-width: 1100px; align-self: start; }

.exchanges__heading h1 { margin: 0; font-size: 2.6rem; font-weight: 800; }
.exchanges__heading p { margin: 10px 0 28px; color: var(--muted); font-size: .9rem; }

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 14px;
  margin-bottom: 20px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--bg-header);
}

.filters { display: flex; gap: 8px; }
.filter {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font: inherit;
  font-size: .78rem;
  font-weight: 500;
  cursor: pointer;
}
.filter.active { background: #2b3850; color: var(--text); border-color: #2b3850; }

.toolbar__actions { display: flex; align-items: center; gap: 16px; }
.pending { color: var(--muted); font-size: .8rem; }

.propose {
  padding: 9px 18px;
  border: none;
  border-radius: 999px;
  background: var(--accent);
  color: #12203b;
  font: inherit;
  font-size: .78rem;
  font-weight: 700;
  cursor: pointer;
}

.list { display: grid; gap: 12px; margin: 0; padding: 0; list-style: none; }

.state-message { color: var(--muted); font-size: .85rem; }
.state-message--error { color: #ff9b9b; }
</style>