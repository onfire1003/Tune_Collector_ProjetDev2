<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import MusicCard from '../components/MusicCard.vue';
import { fetchAuction, placeBid } from '../services/auctions.service.js';
import { useAuth } from '../composables/useAuth.js';
import { useCredits } from '../composables/useCredits.js';
import { formatDate, formatPrice, formatTimeLeft } from '../composables/useAuctionFormat.js';

const route = useRoute();
const { user } = useAuth();
const { credits, refreshCredits } = useCredits();

const auction = ref(null);
const loading = ref(true);
const error = ref('');

const amount = ref(null);
const bidError = ref('');
const bidSuccess = ref('');
const sending = ref(false);

const TYPE_LABELS = { track: 'Titre', album: 'Album', artist: 'Artiste' };
const RARITY_LABELS = { commun: 'Commun', rare: 'Rare', or: 'Or', platine: 'Platine', diamant: 'Diamant' };

async function load() {
  try {
    const res = await fetchAuction(route.params.id);
    if (res.ok) {
      auction.value = res.data;
      error.value = '';
    } else {
      error.value = res.status === 404 ? "Cette enchère n'existe pas." : res.data?.error || "Impossible de charger l'enchère.";
    }
  } catch {
    error.value = 'Serveur injoignable. Réessaie dans un instant.';
  } finally {
    loading.value = false;
  }
}

// rechargement toutes les 5 s pour voir les mises des autres
let timer = null;
onMounted(() => {
  load();
  refreshCredits();
  timer = setInterval(load, 5000);
});
onUnmounted(() => clearInterval(timer));
watch(() => route.params.id, () => {
  loading.value = true;
  bidError.value = '';
  bidSuccess.value = '';
  load();
});

const minBid = computed(() => (auction.value ? auction.value.currentPrice + 1 : 1));
const isSeller = computed(() => auction.value && user.value?.id === auction.value.sellerId);
const isLeader = computed(() => auction.value && user.value?.id === auction.value.highestBidderId);
const canBid = computed(() => auction.value && !auction.value.ended && !isSeller.value && !isLeader.value);

// dernière mise en haut
const bids = computed(() => [...(auction.value?.bids ?? [])].reverse());
const bidders = computed(() => new Set(bids.value.map((bid) => bid.playerId)).size);

// le champ démarre à la mise minimale
watch(minBid, (value) => {
  if (!amount.value || amount.value < value) amount.value = value;
}, { immediate: true });

function add(step) {
  amount.value = Math.max(Number(amount.value) || 0, auction.value.currentPrice) + step;
}

async function submit() {
  bidError.value = '';
  bidSuccess.value = '';
  const value = Number(amount.value);

  // mêmes vérifs que le back, juste pour un message plus rapide
  if (!Number.isInteger(value) || value < minBid.value) {
    bidError.value = `La mise doit être d'au moins ${formatPrice(minBid.value)} crédits.`;
    return;
  }
  if (credits.value !== null && value > credits.value) {
    bidError.value = "Tu n'as pas assez de crédits.";
    return;
  }

  sending.value = true;
  try {
    const res = await placeBid(auction.value.id, value);
    if (res.ok) {
      auction.value = res.data.auction;
      bidSuccess.value = `Mise de ${formatPrice(value)} crédits placée, tu es en tête !`;
      refreshCredits();
    } else {
      bidError.value = res.data?.error || 'La mise a échoué.';
      load();
    }
  } catch {
    bidError.value = 'Serveur injoignable. Réessaie dans un instant.';
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <section class="auction-page">
    <RouterLink to="/marche" class="back">← Retour au marché</RouterLink>

    <p v-if="loading" class="state">Chargement de l'enchère…</p>
    <p v-else-if="error" class="state error">{{ error }}</p>

    <template v-else>
      <div class="layout">
        <div class="card-col" :class="{ ended: auction.ended }">
          <MusicCard :card="auction.card" style="--card-width: 360px" />
        </div>

        <div class="panel-col">
          <header class="title">
            <h1>{{ auction.card.title }}</h1>
            <p>Mis en vente par <strong>{{ auction.sellerName }}</strong></p>
            <div class="badges">
              <span class="pill" :class="`pill-${auction.card.type}`">{{ TYPE_LABELS[auction.card.type] }}</span>
              <span class="pill" :class="`pill-${auction.card.rarity}`">{{ RARITY_LABELS[auction.card.rarity] ?? 'Commun' }}</span>
              <span v-if="auction.ended" class="pill ended-pill">Terminée</span>
            </div>
          </header>

          <!-- mise actuelle -->
          <div class="box">
            <div class="current">
              <span class="label">{{ auction.ended ? 'Prix final' : 'Mise actuelle' }}</span>
              <span class="big-price">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg>
                {{ formatPrice(auction.currentPrice) }}
              </span>
            </div>
            <dl class="rows">
              <div><dt>{{ auction.ended ? 'Gagnant' : 'Meneur' }}</dt><dd>{{ auction.highestBidderName ?? 'Personne pour l’instant' }}</dd></div>
              <div><dt>Fin de l'enchère</dt><dd>{{ auction.ended ? formatDate(auction.closedAt ?? auction.endsAt) : formatTimeLeft(auction.endsAt) }}</dd></div>
              <div><dt>Prix de départ</dt><dd>{{ formatPrice(auction.startPrice) }} crédits</dd></div>
              <div><dt>Mises</dt><dd>{{ bids.length }} · {{ bidders }} joueur{{ bidders > 1 ? 's' : '' }}</dd></div>
            </dl>
          </div>

          <!-- placer une mise -->
          <div class="box">
            <h2>Placer une mise</h2>

            <p v-if="auction.ended" class="info">
              Enchère terminée{{ auction.highestBidderName ? ` : ${auction.highestBidderName} remporte la carte.` : ', personne n’a misé.' }}
            </p>
            <p v-else-if="isSeller" class="info">C'est ta carte, tu peux pas miser dessus.</p>
            <p v-else-if="isLeader" class="info success">Tu es en tête ! Attends de voir si quelqu'un surenchérit.</p>

            <form v-if="canBid" class="bid-form" @submit.prevent="submit">
              <label for="bid">Ta mise</label>
              <div class="bid-row">
                <input id="bid" v-model.number="amount" type="number" :min="minBid" step="1" inputmode="numeric" />
                <button type="button" class="step" @click="add(50)">+50</button>
                <button type="button" class="step" @click="add(100)">+100</button>
                <button type="button" class="step" @click="add(250)">+250</button>
                <button type="submit" class="btn-primary" :disabled="sending">{{ sending ? 'Envoi…' : 'Enchérir' }}</button>
              </div>
            </form>

            <p v-if="canBid" class="hint">
              Mise minimale : {{ formatPrice(minBid) }} crédits · Ton solde : {{ credits === null ? '–' : formatPrice(credits) }} crédits
            </p>
            <p v-if="bidError" class="info error">{{ bidError }}</p>
            <p v-if="bidSuccess" class="info success">{{ bidSuccess }}</p>
          </div>
        </div>
      </div>

      <!-- historique -->
      <h3 class="history-title">Historique des mises ({{ bids.length }})</h3>
      <p v-if="bids.length === 0" class="empty">Aucune mise pour l'instant.</p>
      <ul v-else class="history">
        <li v-for="(bid, i) in bids" :key="bid.createdAt + bid.playerId" :class="{ top: i === 0 }">
          <span class="who">
            {{ bid.playerName }}
            <span v-if="i === 0" class="leader">{{ auction.ended ? 'Gagnant' : 'Meneur' }}</span>
          </span>
          <span class="when">{{ formatDate(bid.createdAt) }}</span>
          <span class="amount">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg>
            {{ formatPrice(bid.amount) }}
          </span>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.auction-page { width: 100%; max-width: 1220px; align-self: start; margin: 0 auto; padding: 0 16px 64px; }
.back { display: inline-block; margin-bottom: 24px; color: var(--accent); font-size: .78rem; }
.state { margin: 48px 0; color: var(--muted); text-align: center; }
.state.error { color: #ff7b7b; }

.layout { display: grid; grid-template-columns: auto 1fr; gap: 48px; align-items: start; }
.card-col.ended :deep(.card) { filter: grayscale(.6) brightness(.75); }

.title h1 { margin: 0; font-size: clamp(2rem, 4vw, 2.8rem); line-height: 1.1; }
.title p { margin: 10px 0 14px; color: var(--muted); }
.title strong { color: var(--accent); font-weight: 500; }
.badges { display: flex; gap: 8px; margin-bottom: 24px; }
.pill { padding: 4px 10px; border-radius: 999px; font-size: .68rem; font-weight: 600; background: color-mix(in srgb, currentColor 14%, transparent); }
.pill-track { color: var(--type-track); }
.pill-album { color: var(--type-album); }
.pill-artist { color: var(--type-artist); }
.pill-commun { color: var(--rarity-commun); }
.pill-rare { color: var(--rarity-rare); }
.pill-or { color: var(--rarity-or); }
.pill-platine { color: var(--rarity-platine); }
.pill-diamant { color: var(--rarity-diamant); }
.ended-pill { color: #ff9f9f; }

.box { margin-bottom: 16px; padding: 22px 24px; border: 1px solid var(--border); border-radius: 16px; background: var(--panel); }
.box h2 { margin: 0 0 14px; font-size: 1.15rem; }
.current { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.label { color: var(--muted); font-size: .68rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.big-price { display: inline-flex; align-items: center; gap: 8px; color: var(--accent); font-size: 1.8rem; font-weight: 700; }
.big-price svg { width: 22px; height: 22px; }
svg { fill: none; stroke: currentColor; stroke-width: 2.4; }
.rows { display: grid; gap: 10px; margin: 0; font-size: .78rem; }
.rows div { display: flex; justify-content: space-between; }
.rows dt { color: var(--muted); }
.rows dd { margin: 0; font-weight: 600; }

.bid-form label { display: block; margin-bottom: 8px; font-size: .72rem; font-weight: 700; }
.bid-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.bid-row input {
  width: 180px;
  padding: 11px 14px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: var(--panel-input);
  color: var(--text);
  font: inherit;
  font-size: .8rem;
  outline: none;
}
.bid-row input:focus { border-color: var(--accent); }
button { border: 0; font: inherit; cursor: pointer; }
.step { padding: 9px 14px; border: 1px solid var(--border); border-radius: 999px; background: transparent; color: var(--text); font-size: .74rem; font-weight: 700; }
.step:hover { border-color: var(--accent); }
.btn-primary { margin-left: auto; padding: 10px 22px; border-radius: 999px; background: var(--accent); color: #12203b; font-size: .78rem; font-weight: 700; }
.btn-primary:disabled { opacity: .6; cursor: wait; }
.hint { margin: 12px 0 0; color: var(--muted); font-size: .72rem; }
.info { margin: 0; color: var(--muted); font-size: .8rem; }
.info + .info, .hint + .info { margin-top: 10px; }
.success { color: #7be0a0; }
.error { color: #ff7b7b; }

.history-title { margin: 40px 0 12px; color: var(--muted); font-size: .72rem; letter-spacing: .08em; text-transform: uppercase; }
.empty { color: var(--muted); font-size: .8rem; }
.history { margin: 0; padding: 0; list-style: none; border: 1px solid var(--border); border-radius: 14px; overflow: hidden; }
.history li { display: flex; align-items: center; gap: 16px; padding: 14px 18px; font-size: .78rem; }
.history li + li { border-top: 1px solid var(--border); }
.history li.top { background: #26324a; }
.who { flex: 1; font-weight: 700; }
.top .who { color: var(--accent); }
.leader { margin-left: 8px; padding: 2px 8px; border-radius: 999px; background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent); font-size: .62rem; }
.when { color: var(--muted); }
.amount { display: inline-flex; align-items: center; gap: 6px; min-width: 70px; justify-content: flex-end; font-weight: 700; }
.amount svg { width: 13px; height: 13px; stroke: var(--accent); }

@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; justify-items: center; }
  .panel-col { width: 100%; }
}
</style>
