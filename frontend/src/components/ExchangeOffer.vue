<script setup>
import { computed } from 'vue';

// exchange : { id, state, direction, createdAt, player: { username }, give: [instance], receive: [instance] }
// state : 'pending_me' | 'pending_them' | 'accepted' | 'declined' | 'cancelled'
const props = defineProps({
  exchange: { type: Object, required: true },
  busy: { type: Boolean, default: false }, // une réponse est en cours d'envoi
});
const emit = defineEmits(['accept', 'decline', 'view']);

const STATE_LABELS = {
  pending_me: 'En attente de ta réponse',
  pending_them: 'En attente de sa réponse',
  accepted: 'Accepté',
  declined: 'Refusé',
  cancelled: 'Annulé',
};

const stateLabel = computed(() => STATE_LABELS[props.exchange.state] ?? '');
const initial = computed(() => props.exchange.player?.username?.charAt(0).toUpperCase() ?? '?');
const nf = new Intl.NumberFormat('fr-FR');
const directionLabel = computed(() => (props.exchange.direction === 'sent' ? 'Envoyée' : 'Reçue'));
const dateLabel = computed(() =>
    props.exchange.createdAt
        ? new Date(props.exchange.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
        : '',
);

// Lignes affichées dans une colonne : titres des cartes, puis les pièces s'il y en a
// Chaque ligne a un texte et une infobulle (artiste, rareté) pour bien identifier la carte
function lines(items, coins) {
  const rows = items
      .filter((item) => item.card?.title)
      .map((item) => ({
        text: item.card.title,
        tip: [item.card.title, item.card.artist, item.card.rarity].filter(Boolean).join(' · '),
      }));
  if (coins > 0) rows.push({ text: `◎ ${nf.format(coins)} pièces`, tip: `${nf.format(coins)} pièces` });
  return rows;
}
const giveTitles = computed(() => lines(props.exchange.give, props.exchange.giveCoins ?? 0));
const receiveTitles = computed(() => lines(props.exchange.receive, props.exchange.receiveCoins ?? 0));
</script>

<template>
  <article class="offer">
    <div class="player">
      <span class="avatar" aria-hidden="true">{{ initial }}</span>
      <span class="username">{{ exchange.player.username }}</span>
    </div>

    <div class="meta">
      <span class="tag" :class="`tag--${exchange.direction}`">{{ directionLabel }}</span>
      <span class="date">{{ dateLabel }}</span>
    </div>

    <div class="swap">
      <div class="slot" :class="{ 'slot--empty': !giveTitles.length }">
        <span class="slot__label">Tu donnes</span>
        <ul v-if="giveTitles.length">
          <li v-for="(row, i) in giveTitles" :key="i" :title="row.tip">{{ row.text }}</li>
        </ul>
        <span v-else class="slot__none">Rien</span>
      </div>

      <span class="arrows" aria-hidden="true">⇄</span>

      <div class="slot" :class="{ 'slot--empty': !receiveTitles.length }">
        <span class="slot__label">Tu reçois</span>
        <ul v-if="receiveTitles.length">
          <li v-for="(row, i) in receiveTitles" :key="i" :title="row.tip">{{ row.text }}</li>
        </ul>
        <span v-else class="slot__none">Rien</span>
      </div>
    </div>

    <p class="state" :class="`state--${exchange.state}`">{{ stateLabel }}</p>

    <!-- seul le destinataire peut répondre à une proposition en attente -->
    <div v-if="exchange.state === 'pending_me'" class="answer">
      <button type="button" class="accept" :disabled="busy" @click="emit('accept', exchange.id)">Accepter</button>
      <button type="button" class="decline" :disabled="busy" @click="emit('decline', exchange.id)">Refuser</button>
    </div>

    <button type="button" class="view" @click="emit('view', exchange.id)">Voir</button>
  </article>
</template>

<style scoped>
.offer {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 18px 22px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: var(--panel);
}

.player {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 170px;
  padding: 6px 14px 6px 6px;
  border-radius: 999px;
  background: var(--panel-input);
}
.avatar {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--accent);
  color: #12203b;
  font-size: .7rem;
  font-weight: 700;
}
.username { font-size: .8rem; font-weight: 600; }

.meta { display: grid; gap: 4px; justify-items: start; min-width: 78px; }
.tag {
  padding: 2px 10px;
  border: 1px solid var(--border);
  border-radius: 999px;
  font-size: .65rem;
  font-weight: 700;
}
.tag--sent { color: var(--muted); }
.tag--received { color: var(--accent); border-color: var(--accent); }
.date { color: var(--muted); font-size: .68rem; }

.swap { display: flex; align-items: center; gap: 14px; }

.slot {
  display: grid;
  grid-template-columns: minmax(0, 1fr); /* sans ça, un long titre déborde de la case */
  align-content: center;
  gap: 4px;
  width: 170px;
  min-height: 68px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--panel-input);
  font-size: .75rem;
}
.slot--empty { border-style: dashed; background: transparent; }
.slot__label { color: var(--muted); font-size: .7rem; }
.slot__none { color: var(--muted); font-weight: 600; }
.slot ul { margin: 0; padding: 0; list-style: none; font-weight: 600; }
.slot li { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.arrows { color: var(--muted); font-size: 1.1rem; }

.state { margin: 0 0 0 auto; font-size: .8rem; color: var(--muted); white-space: nowrap; }
.state--pending_me { color: var(--accent); font-weight: 600; }
.state--accepted { color: #9ee6c8; }
.state--declined, .state--cancelled { color: #ff9b9b; }

.answer { display: flex; gap: 8px; }
.accept, .decline {
  padding: 8px 16px;
  border-radius: 999px;
  font: inherit;
  font-size: .75rem;
  font-weight: 700;
  cursor: pointer;
}
.accept { border: 1px solid var(--accent); background: var(--accent); color: #12203b; }
.decline { border: 1px solid var(--border); background: transparent; color: var(--text); }
.accept:disabled, .decline:disabled { opacity: .5; cursor: not-allowed; }

.view {
  padding: 8px 18px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg-header);
  color: var(--text);
  font: inherit;
  font-size: .75rem;
  font-weight: 700;
  cursor: pointer;
}
</style>