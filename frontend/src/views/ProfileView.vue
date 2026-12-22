<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import MusicCard from '../components/MusicCard.vue';
import CollectionStats from '../components/CollectionStats.vue';
import ShowcasePicker from '../components/ShowcasePicker.vue';
import { fetchProfile, updateShowcase } from '../services/profile.service.js';

const router = useRouter();

const profile = ref(null);
const error = ref('');
const showcaseError = ref('');
const picking = ref(false);
const saving = ref(false);

async function load() {
  try {
    const res = await fetchProfile();
    if (res.status === 401) {
      router.push({ name: 'login', query: { redirect: '/profile' } });
      return;
    }
    if (res.ok) profile.value = res.data;
    else error.value = res.data?.error ?? 'Impossible de charger le profil pour le moment.';
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  }
}
onMounted(load);

const nf = new Intl.NumberFormat('fr-FR');

const since = computed(() => {
  if (!profile.value?.createdAt) return '';
  return new Date(profile.value.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
});

async function saveShowcase(ids) {
  saving.value = true;
  showcaseError.value = '';
  try {
    const res = await updateShowcase(ids);
    if (res.ok) {
      profile.value = { ...profile.value, showcase: res.data.showcase };
      picking.value = false;
    } else {
      showcaseError.value = res.data?.error ?? 'Impossible d\'enregistrer la vitrine.';
    }
  } catch {
    showcaseError.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    saving.value = false;
  }
}

const removeFromShowcase = (id) =>
  saveShowcase(profile.value.showcase.map((item) => item.id).filter((x) => x !== id));

const openCard = (item) => router.push({ name: 'card-detail', params: { id: item.id } });
</script>

<template>
  <section class="profile">
    <p v-if="error" class="state state--error" role="alert">{{ error }}</p>
    <p v-else-if="!profile" class="state" aria-live="polite">Chargement…</p>

    <template v-else>
      <header class="head">
        <div>
          <h1>{{ profile.username }}</h1>
          <p class="since">Collectionneur depuis {{ since }}</p>
        </div>
        <div class="head__side">
          <span class="credits"><strong>{{ nf.format(profile.credits) }}</strong> crédits</span>
          <RouterLink to="/historique" class="btn">Historique</RouterLink>
        </div>
      </header>

      <h2>Statistiques</h2>
      <CollectionStats :stats="profile.stats" />

      <div class="showcase-head">
        <h2>Vitrine <small>{{ profile.showcase.length }} / {{ profile.maxShowcase }}</small></h2>
        <button type="button" class="btn-primary" @click="picking = true">Modifier la vitrine</button>
      </div>
      <p class="hint">Ta vitrine est visible par les autres joueurs. Une carte vendue ou échangée la quitte automatiquement.</p>
      <p v-if="showcaseError" class="state state--error" role="alert">{{ showcaseError }}</p>

      <p v-if="!profile.showcase.length" class="state">Aucune carte exposée pour l'instant.</p>
      <div v-else class="showcase">
        <div v-for="item in profile.showcase" :key="item.id" class="slot">
          <div
              class="card-link"
              role="link"
              tabindex="0"
              :aria-label="`Voir le détail de ${item.card.title}`"
              @click="openCard(item)"
              @keydown.enter="openCard(item)"
          >
            <MusicCard :card="item.card" />
          </div>
          <button type="button" class="remove" :disabled="saving" @click="removeFromShowcase(item.id)">Retirer</button>
        </div>
      </div>

      <ShowcasePicker
          v-if="picking"
          :selected="profile.showcase.map((item) => item.id)"
          :max="profile.maxShowcase"
          :saving="saving"
          @save="saveShowcase"
          @close="picking = false"
      />
    </template>
  </section>
</template>

<style scoped>
.profile { width: 100%; max-width: 1200px; align-self: start; }

.head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 28px; }
h1 { margin: 0; font-size: 2.6rem; font-weight: 800; }
.since { margin: 10px 0 0; color: var(--muted); font-size: .85rem; }
.head__side { display: flex; align-items: center; gap: 14px; }
.credits { color: var(--muted); font-size: .85rem; }
.credits strong { color: var(--accent); font-size: 1.1rem; }

h2 { margin: 36px 0 16px; font-family: 'Nunito', sans-serif; font-size: 1.5rem; font-weight: 800; }
h2 small { color: var(--muted); font-size: .9rem; font-weight: 600; }
.showcase-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.showcase-head h2 { margin-bottom: 0; }
.hint { margin: 8px 0 0; color: var(--muted); font-size: .75rem; }

.btn { padding: 8px 18px; border: 1px solid var(--border); border-radius: 999px; background: var(--panel); font-size: .78rem; font-weight: 700; }
.btn-primary { margin-top: 36px; padding: 9px 18px; border: 0; border-radius: 999px; background: var(--accent); color: #12203b; font: inherit; font-size: .78rem; font-weight: 700; cursor: pointer; }

/* padding : laisse la place au halo des cartes Or / Platine / Diamant */
.showcase {
  --card-width: 176px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 28px 22px;
  padding: 20px 12px 28px;
}
.slot { display: grid; justify-items: center; gap: 10px; }
.card-link { cursor: pointer; border-radius: 16px; }
.card-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
.remove { padding: 5px 14px; border: 1px solid var(--border); border-radius: 999px; background: transparent; color: var(--muted); font: inherit; font-size: .7rem; cursor: pointer; }
.remove:hover { border-color: #ff7a7a; color: #ff7a7a; }

.state { margin: 24px 0; color: var(--muted); font-size: .85rem; text-align: center; }
.state--error { color: #ff7a7a; }
</style>
