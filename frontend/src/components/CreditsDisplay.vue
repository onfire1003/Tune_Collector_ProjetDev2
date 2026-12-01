<script setup>
import { computed, onMounted } from 'vue';
import { useCredits } from '../composables/useCredits.js';

const { credits, refreshCredits } = useCredits();
onMounted(refreshCredits);

const formatted = computed(() => (credits.value === null ? '–' : credits.value.toLocaleString('fr-FR')));
</script>

<template>
  <span class="credits" title="Mon solde de crédits">
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2" />
    </svg>
    <span class="amount">{{ formatted }}</span>
  </span>
</template>

<style scoped>
.credits { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 999px; background: var(--panel); border: 1px solid var(--border); color: var(--accent); }
.amount { color: var(--text); font-size: .8rem; font-weight: 700; }
</style>
