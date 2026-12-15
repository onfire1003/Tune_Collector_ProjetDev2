<script setup>
import { computed, onMounted, ref } from 'vue';
import MusicCard from '../components/MusicCard.vue';
import { fetchProfile } from '../services/profile.service.js';

const profile = ref(null);
const error = ref(false);

onMounted(async () => {
  try {
    const res = await fetchProfile();
    if (res.ok) profile.value = res.data;
    else error.value = true;
  } catch {
    error.value = true; // serveur injoignable
  }
});

const nf = new Intl.NumberFormat('fr-FR');


const since = computed(() => {
  if (!profile.value?.createdAt) return '';
  return new Date(profile.value.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
});

const STATS = [
  { key: 'cards', label: 'Cartes' },
  { key: 'tracks', label: 'Titres' },
  { key: 'albums', label: 'Albums' },
  { key: 'artists', label: 'Artistes' },
  { key: 'credits', label: 'Pièces' },
];
const stats = computed(() =>
  STATS.map(({ key, label }) => ({ label, value: nf.format(profile.value?.stats?.[key] ?? 0) })),
);
</script>

<template>
  <section class="profile">
    <p v-if="error" class="state" role="alert">Impossible de charger le profil pour le moment.</p>
    <p v-else-if="!profile" class="state" aria-live="polite">Chargement…</p>

    <template v-else>
      <h1>{{ profile.username }}</h1>
      <p class="since">Collectionneur depuis {{ since }}</p>

      <ul class="stats">
        <li v-for="s in stats" :key="s.label" class="stat">
          <strong>{{ s.value }}</strong>
          <span>{{ s.label }}</span>
        </li>
      </ul>

      <h2>Vitrine</h2>
      <p v-if="!profile.showcase?.length" class="state">Aucune carte exposée pour l'instant.</p>
      <div v-else class="showcase">
        <MusicCard v-for="card in profile.showcase" :key="card.id" :card="card" />
      </div>
    </template>
  </section>
</template>

<style scoped>
.profile { width: 100%; max-width: 1200px; align-self: start; }

h1 { margin: 0; font-size: 2.6rem; font-weight: 800; }
.since { margin: 10px 0 28px; color: var(--muted); font-size: .85rem; }

.stats { display: flex; flex-wrap: wrap; gap: 14px; margin: 0 0 44px; padding: 0; list-style: none; }
.stat {
  display: grid;
  gap: 4px;
  min-width: 108px;
  padding: 14px 18px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
}
.stat strong { font-family: 'Nunito', sans-serif; font-size: 1.3rem; font-weight: 800; color: var(--accent); }
.stat span { font-size: .75rem; color: var(--muted); }

h2 { margin: 0 0 28px; font-family: 'Nunito', sans-serif; font-size: 1.5rem; font-weight: 800; }

/* padding : laisse la place au halo des cartes Or / Platine / Diamant */
.showcase {
  --card-width: 176px; /* MusicCard se redimensionne avec cette variable */
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 28px 22px;
  padding: 20px 12px 28px;
}

.state { color: var(--muted); font-size: .85rem; }
</style>