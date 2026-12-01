
<script setup>
import { computed, onMounted } from 'vue';
import { useAuth } from '../composables/useAuth.js';
import { useCredits } from '../composables/useCredits.js';

const { user } = useAuth();
const { credits, refreshCredits } = useCredits();
onMounted(refreshCredits); // solde à jour à chaque visite

const formatted = computed(() => (credits.value === null ? '–' : credits.value.toLocaleString('fr-FR')));
</script>

<template>
  <section class="profile">
    <h1>{{ user.username }}</h1>
    <div class="balance">
      <span class="label">Solde de crédits</span>
      <span class="value" aria-live="polite">{{ formatted }}</span>
      <span class="hint">Utilise tes crédits pour acheter des cartes ou miser aux enchères.</span>
    </div>
  </section>
</template>

<style scoped>
.profile { width: 100%; max-width: 420px; text-align: center; }
h1 { margin: 0 0 24px; font-size: 2rem; font-weight: 800; }
.balance { display: grid; gap: 6px; padding: 24px; border-radius: 20px; background: var(--panel); border: 1px solid var(--border); }
.label { color: var(--muted); font-size: .8rem; }
.value { font-family: 'Nunito', sans-serif; font-size: 2.6rem; font-weight: 800; color: var(--accent); }
.hint { color: var(--muted); font-size: .75rem; }
</style>