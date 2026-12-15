<script setup>
import { ref, watch } from 'vue';
import MusicCard from './MusicCard.vue';

// <PackOpening :cards="instances" @close="..." /> : cartes face cachée, clic pour les retourner
const props = defineProps({
  cards: { type: Array, required: true }, // instances { id, card, ... }
});
defineEmits(['close']);

const revealed = ref(new Set());
watch(() => props.cards, () => { revealed.value = new Set(); });

function reveal(id) {
  revealed.value = new Set(revealed.value).add(id);
}

function revealAll() {
  revealed.value = new Set(props.cards.map((item) => item.id));
}
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-label="Cartes obtenues">
    <h2>Tes nouvelles cartes</h2>

    <div class="cards">
      <button
        v-for="item in cards"
        :key="item.id"
        type="button"
        class="slot"
        :aria-label="revealed.has(item.id) ? item.card.title : 'Retourner la carte'"
        @click="reveal(item.id)"
      >
        <MusicCard v-if="revealed.has(item.id)" :card="item.card" />
        <MusicCard v-else back />
      </button>
    </div>

    <div class="actions">
      <button v-if="revealed.size < cards.length" type="button" class="btn" @click="revealAll">Tout retourner</button>
      <button v-else type="button" class="btn primary" @click="$emit('close')">Continuer</button>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 32px;
  padding: 32px;
  background: rgba(10, 14, 24, .92);
  overflow-y: auto;
}
h2 { margin: 0; font-size: 2rem; }
.cards {
  --card-width: 200px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 24px;
}
.slot { padding: 0; border: 0; background: none; cursor: pointer; }
.actions { display: flex; gap: 12px; }
.btn { padding: 10px 22px; border-radius: 999px; border: 1px solid var(--border); background: var(--panel); color: var(--text); font: inherit; font-size: .8rem; font-weight: 700; cursor: pointer; }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #12203b; }
</style>
