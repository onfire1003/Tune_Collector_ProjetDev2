<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import MusicCard from './MusicCard.vue';
import { fetchMyCollection } from '../services/collection.service.js';
import { createExchange, fetchPlayerCollection, fetchPlayers } from '../services/exchanges.service.js';

const emit = defineEmits(['close', 'created', 'unauthorized']);
// joueur déjà choisi quand la fenêtre est ouverte depuis son profil
const props = defineProps({
  initialReceiverId: { type: String, default: '' },
});

const MAX_PER_SIDE = 6;
const MAX_MESSAGE = 200;

const players = ref([]);
const receiverId = ref('');
const myCards = ref([]);
const theirCards = ref([]);
const giveIds = ref([]);
const receiveIds = ref([]);
const giveCoins = ref(0);
const receiveCoins = ref(0);
const message = ref('');

const loading = ref(true);
const loadingTheirs = ref(false);
const sending = ref(false);
const error = ref('');

const receiver = computed(() => players.value.find((p) => p.id === receiverId.value) ?? null);
// Un montant vide ou négatif compte pour 0 ; on garde un entier
const toCoins = (value) => Math.max(0, Math.floor(Number(value) || 0));
const giveAmount = computed(() => toCoins(giveCoins.value));
const receiveAmount = computed(() => toCoins(receiveCoins.value));

// Tu donnes toujours quelque chose. Le côté « Tu reçois » peut rester vide (cadeau)
// ou ne contenir que des pièces (vente).
const canSend = computed(
    () => Boolean(receiverId.value) && (giveIds.value.length > 0 || giveAmount.value > 0) && !sending.value,
);

// Sert à afficher l'avertissement « cadeau »
const isGift = computed(() => receiveIds.value.length === 0 && receiveAmount.value === 0);

function failFromResponse(res, fallback) {
  if (res.status === 401) emit('unauthorized');
  error.value = res.data?.error ?? fallback;
}

onMounted(async () => {
  document.addEventListener('keydown', onKeydown);
  try {
    const [mine, others] = await Promise.all([fetchMyCollection(), fetchPlayers()]);
    if (!mine.ok) return failFromResponse(mine, 'Impossible de charger ta collection.');
    if (!others.ok) return failFromResponse(others, 'Impossible de charger les joueurs.');

    myCards.value = mine.data.cards;
    players.value = others.data;
    const preselected = others.data.find((p) => p.id === props.initialReceiverId);
    receiverId.value = preselected?.id ?? others.data[0]?.id ?? '';
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
});
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));

function onKeydown(event) {
  if (event.key === 'Escape' && !sending.value) emit('close');
}

// Changer de joueur recharge sa collection et vide la sélection de ses cartes
watch(receiverId, async (id) => {
  receiveIds.value = [];
  theirCards.value = [];
  if (!id) return;

  loadingTheirs.value = true;
  error.value = '';
  try {
    const res = await fetchPlayerCollection(id);
    if (receiverId.value !== id) return; // l'utilisateur a changé de joueur entre-temps
    if (!res.ok) return failFromResponse(res, 'Impossible de charger sa collection.');
    theirCards.value = res.data.cards;
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    if (receiverId.value === id) loadingTheirs.value = false;
  }
});

// side : 'give' ou 'receive'. (On ne passe pas la ref depuis le template : Vue la « déballe » et
// la fonction recevrait un simple tableau, ce qui empêchait de sélectionner les cartes.)
function toggle(side, id) {
  const list = side === 'give' ? giveIds : receiveIds;
  const i = list.value.indexOf(id);
  if (i !== -1) {
    list.value.splice(i, 1);
  } else if (list.value.length < MAX_PER_SIDE) {
    list.value.push(id);
  }
}

async function send() {
  if (!canSend.value) return;
  sending.value = true;
  error.value = '';
  try {
    const res = await createExchange({
      receiverId: receiverId.value,
      giveIds: giveIds.value,
      receiveIds: receiveIds.value,
      giveCoins: giveAmount.value,
      receiveCoins: receiveAmount.value,
      message: message.value,
    });
    if (!res.ok) return failFromResponse(res, "Impossible d'envoyer la proposition.");
    emit('created', res.data);
  } catch {
    error.value = 'Serveur injoignable, réessaie dans un instant.';
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <div class="backdrop" @click.self="!sending && emit('close')">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="propose-title">
      <header class="modal__head">
        <div>
          <h2 id="propose-title">Proposer un échange</h2>
          <p>Choisis jusqu'à {{ MAX_PER_SIDE }} cartes de chaque côté. Tu peux ajouter des pièces, ou ne rien demander en retour (cadeau).</p>
        </div>
        <button type="button" class="close" aria-label="Fermer" @click="emit('close')">✕</button>
      </header>

      <p v-if="loading" class="msg">Chargement…</p>
      <p v-else-if="!players.length && !error" class="msg">Aucun autre joueur avec qui échanger pour l'instant.</p>

      <div v-else-if="players.length" class="panels">
        <!-- Tu donnes -->
        <section class="panel">
          <div class="panel__head">
            <h3>Tu donnes</h3>
            <span class="count">{{ giveIds.length }} / {{ MAX_PER_SIDE }}</span>
          </div>
          <p v-if="!myCards.length" class="msg">Tu n'as aucune carte à proposer.</p>
          <ul v-else class="grid">
            <li v-for="item in myCards" :key="item.id">
              <button
                  type="button"
                  class="pick"
                  :class="{ selected: giveIds.includes(item.id) }"
                  :aria-pressed="giveIds.includes(item.id)"
                  @click="toggle('give', item.id)"
              >
                <MusicCard :card="item.card" />
              </button>
            </li>
          </ul>

          <label class="coins">
            <span class="coins__icon" aria-hidden="true">◎</span>
            <span class="coins__label">Pièces à donner</span>
            <input v-model.number="giveCoins" type="number" min="0" step="1" inputmode="numeric" placeholder="0" />
          </label>
        </section>

        <span class="arrows" aria-hidden="true">⇄</span>

        <!-- Tu reçois -->
        <section class="panel">
          <div class="panel__head">
            <h3>Tu reçois</h3>
            <label class="player">
              <span class="sr-only">Joueur</span>
              <select v-model="receiverId">
                <option v-for="p in players" :key="p.id" :value="p.id">{{ p.username }}</option>
              </select>
            </label>
            <span class="count">{{ receiveIds.length }} / {{ MAX_PER_SIDE }}</span>
          </div>
          <p v-if="loadingTheirs" class="msg">Chargement de sa collection…</p>
          <p v-else-if="!theirCards.length" class="msg">{{ receiver?.username }} n'a aucune carte.</p>
          <ul v-else class="grid">
            <li v-for="item in theirCards" :key="item.id">
              <button
                  type="button"
                  class="pick"
                  :class="{ selected: receiveIds.includes(item.id) }"
                  :aria-pressed="receiveIds.includes(item.id)"
                  @click="toggle('receive', item.id)"
              >
                <MusicCard :card="item.card" />
              </button>
            </li>
          </ul>

          <label class="coins">
            <span class="coins__icon" aria-hidden="true">◎</span>
            <span class="coins__label">Pièces à recevoir</span>
            <input v-model.number="receiveCoins" type="number" min="0" step="1" inputmode="numeric" placeholder="0" />
          </label>
        </section>
      </div>

      <p v-if="players.length && canSend && isGift" class="hint">
        Tu ne demandes rien en retour : {{ receiver?.username }} recevra ton offre en cadeau.
      </p>

      <div v-if="players.length" class="note">
        <label for="exchange-message">Message (optionnel)</label>
        <input
            id="exchange-message"
            v-model="message"
            type="text"
            :maxlength="MAX_MESSAGE"
            placeholder="Salut ! Je complète ma collection, ça te dit ?"
        />
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <footer class="modal__foot">
        <button type="button" class="btn" :disabled="sending" @click="emit('close')">Annuler</button>
        <button type="button" class="btn btn--primary" :disabled="!canSend" @click="send">
          {{ sending ? 'Envoi…' : 'Envoyer la proposition' }}
        </button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 24px 16px;
  background: rgba(8, 12, 20, .72);
}
.modal {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  max-width: 1180px;
  max-height: 100%;
  padding: 24px 28px;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: var(--bg);
  overflow: hidden;
}

.modal__head { display: flex; justify-content: space-between; gap: 16px; }
.modal__head h2 { margin: 0; font-family: 'Nunito', sans-serif; font-size: 1.8rem; font-weight: 800; }
.modal__head p { margin: 6px 0 0; color: var(--muted); font-size: .85rem; }
.close {
  align-self: flex-start;
  width: 32px;
  height: 32px;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: var(--panel);
  color: var(--text);
  cursor: pointer;
}

.panels { display: flex; align-items: stretch; gap: 14px; min-height: 0; flex: 1; }
.panel {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: var(--panel);
}
.panel__head { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.panel__head h3 { margin: 0; margin-right: auto; font-family: 'Nunito', sans-serif; font-size: 1.3rem; font-weight: 800; }
.count { color: var(--muted); font-size: .78rem; }
.player select {
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--panel-input);
  color: var(--text);
  font: inherit;
  font-size: .8rem;
}
.arrows { align-self: center; color: var(--muted); font-size: 1.6rem; }

/* zone défilante : les cartes sont réduites avec --card-width */
.grid {
  --card-width: 120px;
  display: flex;
  flex-wrap: wrap;
  gap: 18px 14px;
  margin: 0;
  padding: 10px 6px 14px;
  list-style: none;
  overflow-y: auto;
  min-height: 0;
  max-height: 46vh;
}
.pick {
  padding: 0;
  border: 2px solid transparent;
  border-radius: 14px;
  background: none;
  color: inherit;
  cursor: pointer;
  transition: transform .15s, border-color .15s;
}
.pick:hover { transform: translateY(-3px); }
.pick.selected { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(169, 196, 255, .25); }
.pick:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }

/* bulle de saisie des pièces, en bas de chaque panneau */
.coins {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: auto;
  padding: 8px 8px 8px 14px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--panel-input);
}
.coins__icon { color: var(--rarity-or); font-size: 1rem; }
.coins__label { margin-right: auto; color: var(--muted); font-size: .8rem; }
.coins input {
  width: 110px;
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg);
  color: var(--text);
  font: inherit;
  font-size: .85rem;
  font-weight: 700;
  text-align: right;
}
.coins:focus-within { border-color: var(--accent); }

.note { display: grid; gap: 6px; }
.note label { color: var(--muted); font-size: .75rem; }
.note input {
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--panel-input);
  color: var(--text);
  font: inherit;
  font-size: .85rem;
}

.hint { margin: 0; color: var(--accent); font-size: .85rem; }
.msg { margin: 0; color: var(--muted); font-size: .85rem; }
.error { margin: 0; color: #ff9b9b; font-size: .85rem; }

.modal__foot { display: flex; justify-content: flex-end; gap: 10px; }
.btn {
  padding: 10px 20px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--panel);
  color: var(--text);
  font: inherit;
  font-size: .8rem;
  font-weight: 700;
  cursor: pointer;
}
.btn--primary { border-color: var(--accent); background: var(--accent); color: #12203b; }
.btn:disabled { opacity: .5; cursor: not-allowed; }

.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

@media (max-width: 800px) {
  .panels { flex-direction: column; overflow-y: auto; }
  .arrows { transform: rotate(90deg); }
}
</style>