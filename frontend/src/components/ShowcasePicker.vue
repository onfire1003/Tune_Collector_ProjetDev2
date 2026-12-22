<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import MusicCard from './MusicCard.vue';
import { fetchMyCollection } from '../services/collection.service.js';

// <ShowcasePicker :selected="ids" :max="6" @save="ids => ..." @close="..." />
const props = defineProps({
  selected: { type: Array, required: true }, // ids d'exemplaires déjà en vitrine
  max: { type: Number, default: 6 },
  saving: { type: Boolean, default: false },
});
const emit = defineEmits(['save', 'close']);

const cards = ref([]);
const loading = ref(true);
const error = ref('');
const search = ref('');
const picked = ref([...props.selected]);

onMounted(async () => {
  window.addEventListener('keydown', onKey);
  try {
    const res = await fetchMyCollection();
    if (res.ok) cards.value = res.data.cards;
    else error.value = res.data?.error ?? 'Impossible de charger ta collection.';
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
});
onUnmounted(() => window.removeEventListener('keydown', onKey));
function onKey(e) { if (e.key === 'Escape') emit('close'); }

const normalize = (text) =>
    String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const RARITY_ORDER = ['commun', 'rare', 'or', 'platine', 'diamant'];
const visible = computed(() => {
  const q = normalize(search.value.trim());
  return cards.value
      .filter((item) => !q || normalize([item.card.title, item.card.artist].join(' ')).includes(q))
      .sort((a, b) => RARITY_ORDER.indexOf(b.card.rarity) - RARITY_ORDER.indexOf(a.card.rarity));
});

function toggle(id) {
  if (picked.value.includes(id)) {
    picked.value = picked.value.filter((x) => x !== id);
  } else if (picked.value.length < props.max) {
    picked.value = [...picked.value, id];
  }
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="picker-title">
      <header class="head">
        <h2 id="picker-title">Choisir les cartes de ma vitrine</h2>
        <button type="button" class="close" aria-label="Fermer" @click="emit('close')">✕</button>
      </header>
      <p class="hint">{{ picked.length }} / {{ max }} cartes sélectionnées. Clique sur une carte pour l'ajouter ou la retirer.</p>

      <input v-model="search" type="search" class="input" placeholder="Rechercher dans ma collection…" aria-label="Rechercher" />

      <p v-if="loading" class="state">Chargement…</p>
      <p v-else-if="error" class="state state--error">{{ error }}</p>
      <p v-else-if="!cards.length" class="state">Ta collection est vide : ouvre un paquet d'abord.</p>
      <div v-else class="cards">
        <button
            v-for="item in visible"
            :key="item.id"
            type="button"
            class="pick"
            :class="{ selected: picked.includes(item.id), full: !picked.includes(item.id) && picked.length >= max }"
            :aria-pressed="picked.includes(item.id)"
            @click="toggle(item.id)"
        >
          <MusicCard :card="item.card" />
          <span v-if="picked.includes(item.id)" class="order">{{ picked.indexOf(item.id) + 1 }}</span>
        </button>
      </div>

      <div class="actions">
        <button type="button" class="btn" @click="emit('close')">Annuler</button>
        <button type="button" class="btn-primary" :disabled="saving" @click="emit('save', picked)">
          {{ saving ? 'Enregistrement…' : 'Enregistrer' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 24px; background: rgb(8 12 20 / .7); }
.modal { width: min(980px, 100%); max-height: 90vh; overflow-y: auto; padding: 24px 28px; border: 1px solid var(--border); border-radius: 18px; background: var(--panel); }
.head { display: flex; justify-content: space-between; align-items: center; }
.head h2 { margin: 0; font-size: 1.3rem; }
.close { border: 0; background: none; color: var(--muted); font-size: 1rem; cursor: pointer; }
.hint { margin: 8px 0 14px; color: var(--muted); font-size: .78rem; }
.input { width: 100%; padding: 11px 14px; border: 1px solid transparent; border-radius: 10px; background: var(--panel-input); color: var(--text); font: inherit; font-size: .8rem; outline: none; }
.input:focus { border-color: var(--accent); }
.cards { --card-width: 150px; display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; padding: 18px 4px; }
.pick { position: relative; padding: 4px; border: 0; border-radius: 16px; background: none; cursor: pointer; opacity: .7; transition: opacity .15s, box-shadow .15s; }
.pick:hover { opacity: 1; }
.pick.selected { opacity: 1; box-shadow: 0 0 0 2px var(--accent); }
.pick.full { cursor: not-allowed; }
.order { position: absolute; top: -6px; right: -6px; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--accent); color: #12203b; font-size: .72rem; font-weight: 800; }
.actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px; }
.btn { padding: 10px 20px; border: 1px solid var(--border); border-radius: 999px; background: transparent; color: var(--text); font: inherit; font-size: .78rem; cursor: pointer; }
.btn-primary { padding: 10px 22px; border: 0; border-radius: 999px; background: var(--accent); color: #12203b; font: inherit; font-size: .78rem; font-weight: 700; cursor: pointer; }
.btn-primary:disabled { opacity: .6; cursor: wait; }
.state { margin: 24px 0; color: var(--muted); text-align: center; }
.state--error { color: #ff7a7a; }
</style>
