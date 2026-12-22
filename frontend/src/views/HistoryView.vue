<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { fetchHistory } from '../services/history.service.js';

const router = useRouter();

const history = ref(null);
const loading = ref(true);
const error = ref('');
const filter = ref('all');

onMounted(async () => {
  try {
    const res = await fetchHistory();
    if (res.status === 401) {
      router.push({ name: 'login', query: { redirect: '/historique' } });
      return;
    }
    if (!res.ok) {
      error.value = res.data?.error ?? 'Impossible de charger l\'historique.';
      return;
    }
    history.value = res.data;
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
});

const FILTERS = [
  { value: 'all', label: 'Tout' },
  { value: 'sale', label: 'Ventes rapides' },
  { value: 'auction', label: 'Enchères' },
  { value: 'exchange', label: 'Échanges' },
];

const entries = computed(() => (history.value?.entries ?? [])
    .filter((e) => filter.value === 'all' || e.type === filter.value));

const nf = new Intl.NumberFormat('fr-FR');
const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
const formatDate = (value) => dateFormat.format(new Date(value));
const signed = (n) => (n > 0 ? `+${nf.format(n)}` : n < 0 ? `−${nf.format(-n)}` : '0');
const cardLabel = (card) => [card?.title, card?.artist && card.type !== 'artist' ? card.artist : null].filter(Boolean).join(' · ');
</script>

<template>
  <section class="history">
    <RouterLink to="/profile" class="back">← Mon profil</RouterLink>
    <header class="heading">
      <h1>Historique</h1>
      <p>Tes ventes, achats aux enchères et échanges. Consultation uniquement.</p>
    </header>

    <p v-if="loading" class="state">Chargement…</p>
    <p v-else-if="error" class="state state--error" role="alert">{{ error }}</p>

    <template v-else-if="history">
      <ul class="summary">
        <li><strong>{{ nf.format(history.total) }}</strong><span>transactions</span></li>
        <li><strong class="plus">+{{ nf.format(history.creditsIn) }}</strong><span>crédits gagnés</span></li>
        <li><strong class="minus">−{{ nf.format(history.creditsOut) }}</strong><span>crédits dépensés</span></li>
      </ul>

      <div class="filters" role="group" aria-label="Filtrer l'historique">
        <button
            v-for="f in FILTERS"
            :key="f.value"
            type="button"
            class="chip"
            :class="{ active: filter === f.value }"
            :aria-pressed="filter === f.value"
            @click="filter = f.value"
        >{{ f.label }}</button>
      </div>

      <p v-if="!history.total" class="state">Aucune transaction pour l'instant.</p>
      <p v-else-if="!entries.length" class="state">Aucune transaction de ce type.</p>

      <ol v-else class="list">
        <li v-for="entry in entries" :key="entry.id" class="entry" :class="`entry--${entry.type}`">
          <div class="entry__head">
            <span class="type">{{ entry.label }}</span>
            <span v-if="entry.otherPlayer" class="with">avec {{ entry.otherPlayer }}</span>
            <time :datetime="entry.createdAt">{{ formatDate(entry.createdAt) }}</time>
          </div>
          <div class="entry__body">
            <div class="col">
              <span class="col__label">Donné</span>
              <ul v-if="entry.given.length"><li v-for="(card, i) in entry.given" :key="i">{{ cardLabel(card) }}</li></ul>
              <span v-else class="none">—</span>
            </div>
            <div class="col">
              <span class="col__label">Reçu</span>
              <ul v-if="entry.received.length"><li v-for="(card, i) in entry.received" :key="i">{{ cardLabel(card) }}</li></ul>
              <span v-else class="none">—</span>
            </div>
            <div class="credits" :class="{ plus: entry.credits > 0, minus: entry.credits < 0 }">
              {{ signed(entry.credits) }} <small>crédits</small>
            </div>
          </div>
        </li>
      </ol>
    </template>
  </section>
</template>

<style scoped>
.history { width: 100%; max-width: 1000px; align-self: start; display: grid; gap: 18px; }
.back { color: var(--accent); font-size: .78rem; }
.back:hover { text-decoration: underline; }
.heading h1 { margin: 0; font-size: 2.6rem; font-weight: 800; }
.heading p { margin: 10px 0 0; color: var(--muted); font-size: .9rem; }

.summary { display: flex; flex-wrap: wrap; gap: 14px; margin: 0; padding: 0; list-style: none; }
.summary li { display: grid; gap: 4px; min-width: 130px; padding: 14px 18px; border: 1px solid var(--border); border-radius: 14px; background: var(--panel); }
.summary strong { font-family: 'Nunito', sans-serif; font-size: 1.3rem; font-weight: 800; }
.summary span { color: var(--muted); font-size: .75rem; }
.plus { color: #7be0a8; }
.minus { color: #ff9a9a; }

.filters { display: flex; flex-wrap: wrap; gap: 8px; }
.chip { padding: 8px 14px; border: 1px solid var(--border); border-radius: 999px; background: transparent; color: var(--text); font: inherit; font-size: .74rem; cursor: pointer; }
.chip.active { border-color: var(--accent); color: var(--accent); }

.list { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.entry { padding: 14px 18px; border: 1px solid var(--border); border-left-width: 4px; border-radius: 12px; background: var(--panel); }
.entry--sale { border-left-color: var(--rarity-or); }
.entry--auction { border-left-color: var(--type-album); }
.entry--exchange { border-left-color: var(--type-artist); }
.entry__head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; margin-bottom: 10px; }
.type { font-weight: 800; }
.with { color: var(--muted); font-size: .8rem; }
time { margin-left: auto; color: var(--muted); font-size: .75rem; }
.entry__body { display: grid; grid-template-columns: 1fr 1fr auto; gap: 16px; align-items: start; font-size: .8rem; }
.col__label { display: block; margin-bottom: 4px; color: var(--muted); font-size: .68rem; text-transform: uppercase; letter-spacing: .04em; }
.col ul { margin: 0; padding-left: 16px; }
.none { color: var(--muted); }
.credits { font-family: 'Nunito', sans-serif; font-size: 1.1rem; font-weight: 800; white-space: nowrap; }
.credits small { color: var(--muted); font-size: .7rem; font-weight: 500; }

.state { margin: 32px 0; color: var(--muted); text-align: center; }
.state--error { color: #ff7a7a; }

@media (max-width: 700px) {
  .entry__body { grid-template-columns: 1fr; }
}
</style>
