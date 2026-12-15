<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue';
import MusicCard from './MusicCard.vue';

// exchange : un échange tel que renvoyé par /api/exchanges/me (vue du joueur connecté)
const props = defineProps({
  exchange: { type: Object, required: true },
  myUsername: { type: String, default: 'Moi' },
  busy: { type: Boolean, default: false },
});
const emit = defineEmits(['close', 'accept', 'decline']);

const nf = new Intl.NumberFormat('fr-FR');
const otherName = computed(() => props.exchange.player?.username ?? 'Joueur inconnu');

const state = computed(() => props.exchange.state);
const isPendingMe = computed(() => state.value === 'pending_me');
const isPendingThem = computed(() => state.value === 'pending_them');
const isDone = computed(() => state.value === 'accepted');

const STATE_LABELS = {
  pending_me: 'En attente de ta réponse',
  pending_them: 'En attente de sa réponse',
  accepted: 'Accepté',
  declined: 'Refusé',
  cancelled: 'Annulé',
};

const fmtDate = (iso) =>
    iso
        ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '';

// Les deux colonnes : ce que moi je donne (give) et ce que l'autre donne (receive).
// « donne » tant que rien n'est décidé, « a donné » une fois le transfert fait.
const columns = computed(() => [
  {
    key: 'me',
    title: isDone.value ? `${props.myUsername} a donné` : `${props.myUsername} donne`,
    cards: props.exchange.give ?? [],
    coins: props.exchange.giveCoins ?? 0,
  },
  {
    key: 'other',
    title: isDone.value ? `${otherName.value} a donné` : `${otherName.value} donne`,
    cards: props.exchange.receive ?? [],
    coins: props.exchange.receiveCoins ?? 0,
  },
]);

const endNote = computed(() => {
  switch (state.value) {
    case 'accepted':
      return `Transfert effectué le ${fmtDate(props.exchange.respondedAt)} : les cartes et les pièces ont changé de collection.`;
    case 'declined':
      return `Proposition refusée le ${fmtDate(props.exchange.respondedAt)}. Aucune carte ni aucune pièce n'a bougé.`;
    case 'cancelled':
      return props.exchange.cancelReason === 'CARD_NOT_AVAILABLE'
          ? "Échange annulé : une des cartes n'était plus disponible. Aucune carte ni aucune pièce n'a bougé."
          : "Échange annulé. Aucune carte ni aucune pièce n'a bougé.";
    default:
      return '';
  }
});

function onKey(event) {
  if (event.key === 'Escape') emit('close');
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <div class="backdrop" @click.self="emit('close')">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <header class="modal__head">
        <div>
          <h2 id="detail-title">Échange avec {{ otherName }}</h2>
          <p>
            <span class="status" :class="`status--${state}`">{{ STATE_LABELS[state] }}</span>
            · {{ exchange.direction === 'sent' ? 'Proposition envoyée' : 'Proposition reçue' }}
            le {{ fmtDate(exchange.createdAt) }}
          </p>
        </div>
        <button type="button" class="close" aria-label="Fermer" @click="emit('close')">✕</button>
      </header>

      <div class="panels">
        <template v-for="(col, index) in columns" :key="col.key">
          <section class="panel">
            <div class="panel__head">
              <h3>{{ col.title }}</h3>
              <span class="count">{{ col.cards.length }} carte{{ col.cards.length > 1 ? 's' : '' }}</span>
            </div>

            <ul v-if="col.cards.length" class="grid">
              <li v-for="item in col.cards" :key="item.id">
                <MusicCard :card="item.card" />
              </li>
            </ul>
            <p v-else class="none">Aucune carte</p>

            <p v-if="col.coins > 0" class="coins">
              <span class="coins__icon" aria-hidden="true">◎</span>
              {{ nf.format(col.coins) }} pièces
            </p>
          </section>

          <span v-if="index === 0" class="arrows" aria-hidden="true">⇄</span>
        </template>
      </div>

      <p v-if="exchange.message" class="message"><strong>Message :</strong> {{ exchange.message }}</p>

      <p v-if="endNote" class="note" :class="`note--${state}`">{{ endNote }}</p>
      <p v-else-if="isPendingThem" class="note">
        En attente de la réponse de {{ otherName }}. Voici ce que tu lui proposes.
      </p>
      <p v-else-if="isPendingMe" class="note">
        {{ otherName }} te fait cette proposition. Tu peux l'accepter ou la refuser.
      </p>

      <footer class="modal__foot">
        <template v-if="isPendingMe">
          <button type="button" class="btn" :disabled="busy" @click="emit('decline', exchange.id)">Refuser</button>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="emit('accept', exchange.id)">
            Accepter l'échange
          </button>
        </template>
        <button v-else type="button" class="btn" @click="emit('close')">Fermer</button>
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
  max-width: 1080px;
  max-height: 100%;
  padding: 24px 28px;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: var(--bg);
  overflow-y: auto;
}

.modal__head { display: flex; justify-content: space-between; gap: 16px; }
.modal__head h2 { margin: 0; font-family: 'Nunito', sans-serif; font-size: 1.8rem; font-weight: 800; }
.modal__head p { margin: 6px 0 0; color: var(--muted); font-size: .85rem; }
.status { font-weight: 700; }
.status--pending_me, .status--pending_them { color: var(--accent); }
.status--accepted { color: #9ee6c8; }
.status--declined, .status--cancelled { color: #ff9b9b; }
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

.panels { display: flex; align-items: stretch; gap: 14px; }
.panel {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: var(--panel);
}
.panel__head { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.panel__head h3 { margin: 0; margin-right: auto; font-family: 'Nunito', sans-serif; font-size: 1.3rem; font-weight: 800; }
.count { color: var(--muted); font-size: .78rem; }
.arrows { align-self: center; color: var(--muted); font-size: 1.6rem; }

.grid {
  --card-width: 120px;
  display: flex;
  flex-wrap: wrap;
  gap: 18px 14px;
  margin: 0;
  padding: 6px 4px 10px;
  list-style: none;
}
.none { margin: 0; color: var(--muted); font-size: .85rem; }

.coins {
  display: flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  margin: auto 0 0;
  padding: 8px 16px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--panel-input);
  font-size: .85rem;
  font-weight: 700;
}
.coins__icon { color: var(--rarity-or); }

.message { margin: 0; color: var(--muted); font-size: .85rem; overflow-wrap: anywhere; }
.note { margin: 0; padding: 10px 14px; border: 1px solid var(--border); border-radius: 12px; color: var(--muted); font-size: .85rem; }
.note--accepted { border-color: #9ee6c8; color: #9ee6c8; }
.note--declined, .note--cancelled { border-color: #ff9b9b; color: #ff9b9b; }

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

@media (max-width: 760px) {
  .panels { flex-direction: column; }
  .arrows { transform: rotate(90deg); }
}
</style>