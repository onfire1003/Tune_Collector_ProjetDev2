<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import MusicCard from './MusicCard.vue';
import { createAuction, fetchSellableCards } from '../services/auctions.service.js';

const emit = defineEmits(['close', 'created']);
// exemplaire déjà choisi (ouvert depuis la page de détail d'une carte)
const props = defineProps({
  initialInstanceId: { type: String, default: '' },
});

const DURATIONS = [
  { hours: 1, label: '1 h' },
  { hours: 12, label: '12 h' },
  { hours: 24, label: '24 h' },
  { hours: 72, label: '3 jours' },
];

const groups = ref([]);
const loading = ref(true);
const error = ref('');
const search = ref('');

const selected = ref(null); // un groupe { card, instanceIds }
const startPrice = ref(100);
const duration = ref(24);
const sending = ref(false);

onMounted(async () => {
  try {
    const res = await fetchSellableCards();
    if (res.ok) {
      groups.value = res.data;
      const group = res.data.find((g) => g.instanceIds.includes(props.initialInstanceId));
      if (group) {
        // l'exemplaire choisi passe en premier : c'est lui qui sera mis en vente
        group.instanceIds = [props.initialInstanceId, ...group.instanceIds.filter((id) => id !== props.initialInstanceId)];
        selected.value = group;
      }
    }
    else error.value = res.data?.error || 'Impossible de charger ta collection.';
  } catch {
    error.value = 'Serveur injoignable. Réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
});

// échap pour fermer
const onKey = (e) => { if (e.key === 'Escape') emit('close'); };
onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => window.removeEventListener('keydown', onKey));

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return groups.value;
  return groups.value.filter(({ card }) =>
    [card.title, card.artist, card.album].some((text) => text?.toLowerCase().includes(q)));
});

async function submit() {
  error.value = '';
  const price = Number(startPrice.value);

  if (!selected.value) {
    error.value = 'Choisis une carte.';
    return;
  }
  if (!Number.isInteger(price) || price <= 0) {
    error.value = 'Le prix de départ doit être un nombre entier plus grand que 0.';
    return;
  }

  sending.value = true;
  try {
    // on vend le premier exemplaire libre, les doublons restent dans la collection
    const res = await createAuction(selected.value.instanceIds[0], price, duration.value);
    if (res.ok) emit('created', res.data);
    else error.value = res.data?.error || 'La mise en vente a échoué.';
  } catch {
    error.value = 'Serveur injoignable. Réessaie dans un instant.';
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="sell-title">
      <header class="modal__head">
        <h2 id="sell-title">Vendre une carte</h2>
        <button type="button" class="close" aria-label="Fermer" @click="emit('close')">✕</button>
      </header>

      <p v-if="loading" class="state">Chargement de ta collection…</p>
      <p v-else-if="groups.length === 0 && !error" class="state">Tu n'as aucune carte à vendre pour l'instant.</p>

      <form v-else-if="groups.length" @submit.prevent="submit">
        <label class="field-label" for="sell-search">1. Choisis une carte</label>
        <input id="sell-search" v-model="search" type="search" class="input" placeholder="Rechercher dans ma collection…" />

        <div class="cards">
          <button
            v-for="group in filtered"
            :key="`${group.card.type}-${group.card.deezerId}`"
            type="button"
            class="pick"
            :class="{ selected: selected === group }"
            @click="selected = group"
          >
            <MusicCard :card="group.card" style="--card-width: 130px" />
            <span v-if="group.instanceIds.length > 1" class="copies">×{{ group.instanceIds.length }}</span>
          </button>
          <p v-if="filtered.length === 0" class="state small">Aucune carte trouvée.</p>
        </div>

        <div class="row">
          <div>
            <label class="field-label" for="sell-price">2. Prix de départ</label>
            <input id="sell-price" v-model.number="startPrice" type="number" min="1" step="1" class="input price" />
          </div>
          <div>
            <span class="field-label">3. Durée</span>
            <div class="durations">
              <button
                v-for="d in DURATIONS"
                :key="d.hours"
                type="button"
                class="chip"
                :class="{ active: duration === d.hours }"
                @click="duration = d.hours"
              >
                {{ d.label }}
              </button>
            </div>
          </div>
        </div>

        <p v-if="selected && selected.instanceIds.length > 1" class="hint">
          Tu as {{ selected.instanceIds.length }} exemplaires, un seul sera mis en vente.
        </p>
        <p class="hint">La carte sera bloquée pendant l'enchère (pas de vente ni d'échange ailleurs).</p>

        <div class="actions">
          <button type="button" class="btn" @click="emit('close')">Annuler</button>
          <button type="submit" class="btn-primary" :disabled="sending">{{ sending ? 'Envoi…' : 'Mettre aux enchères' }}</button>
        </div>
      </form>

      <p v-if="error" class="state error">{{ error }}</p>
    </div>
  </div>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 24px; background: rgb(8 12 20 / .7); }
.modal { width: min(760px, 100%); max-height: 90vh; overflow-y: auto; padding: 24px 28px; border: 1px solid var(--border); border-radius: 18px; background: var(--panel); box-shadow: 0 30px 80px rgb(0 0 0 / .5); }
.modal__head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.modal__head h2 { margin: 0; font-size: 1.3rem; }
button { border: 0; font: inherit; cursor: pointer; }
.close { background: none; color: var(--muted); font-size: 1rem; }

.field-label { display: block; margin: 14px 0 8px; font-size: .72rem; font-weight: 700; }
.input { width: 100%; padding: 11px 14px; border: 1px solid transparent; border-radius: 10px; background: var(--panel-input); color: var(--text); font: inherit; font-size: .8rem; outline: none; box-sizing: border-box; }
.input:focus { border-color: var(--accent); }
.input.price { width: 180px; }

.cards { display: flex; gap: 14px; overflow-x: auto; padding: 14px 4px; }
.pick { position: relative; flex-shrink: 0; padding: 4px; border-radius: 16px; background: none; opacity: .75; transition: opacity .15s, box-shadow .15s; }
.pick:hover { opacity: 1; }
.pick.selected { opacity: 1; box-shadow: 0 0 0 2px var(--accent); }
.copies { position: absolute; right: 8px; bottom: 8px; padding: 2px 8px; border-radius: 999px; background: var(--accent); color: #12203b; font-size: .7rem; font-weight: 700; }

.row { display: flex; gap: 32px; flex-wrap: wrap; }
.durations { display: flex; gap: 8px; }
.chip { padding: 9px 14px; border: 1px solid var(--border); border-radius: 999px; background: transparent; color: var(--text); font-size: .74rem; font-weight: 600; }
.chip.active { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent); }

.hint { margin: 12px 0 0; color: var(--muted); font-size: .72rem; }
.actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 22px; }
.btn { padding: 10px 20px; border: 1px solid var(--border); border-radius: 999px; background: transparent; color: var(--text); font-size: .78rem; font-weight: 600; }
.btn-primary { padding: 10px 22px; border-radius: 999px; background: var(--accent); color: #12203b; font-size: .78rem; font-weight: 700; }
.btn-primary:disabled { opacity: .6; cursor: wait; }

.state { margin: 24px 0; color: var(--muted); text-align: center; }
.state.small { margin: 12px; font-size: .78rem; }
.state.error { color: #ff7b7b; }
</style>
