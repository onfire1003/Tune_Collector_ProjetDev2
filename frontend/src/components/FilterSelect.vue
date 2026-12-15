<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

// <FilterSelect label="Rareté" v-model="rarity" :options="[{ value: 'all', label: 'Toutes' }, ...]" />
// La première option est la valeur par défaut (le filtre est alors considéré comme inactif).
const props = defineProps({
  label: { type: String, required: true },
  modelValue: { type: String, required: true },
  options: { type: Array, required: true },
});
const emit = defineEmits(['update:modelValue']);

const open = ref(false);
const root = ref(null);

const currentLabel = computed(
    () => props.options.find((option) => option.value === props.modelValue)?.label ?? '',
);
const isActive = computed(() => props.modelValue !== props.options[0]?.value);

function choose(value) {
  emit('update:modelValue', value);
  open.value = false;
}

// clic ailleurs sur la page : on ferme le menu (ça ferme aussi les autres filtres quand on en ouvre un)
function onDocumentClick(event) {
  if (root.value && !root.value.contains(event.target)) open.value = false;
}
onMounted(() => document.addEventListener('click', onDocumentClick));
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick));
</script>

<template>
  <div ref="root" class="select" @keydown.esc="open = false">
    <button
        type="button"
        class="select__button"
        :class="{ 'select__button--active': isActive }"
        aria-haspopup="listbox"
        :aria-expanded="open"
        @click="open = !open"
    >
      {{ label }} <strong>{{ currentLabel }}</strong><span>⌄</span>
    </button>

    <ul v-if="open" class="select__menu" role="listbox" :aria-label="label">
      <li v-for="option in options" :key="option.value" role="presentation">
        <button
            type="button"
            role="option"
            class="select__option"
            :class="{ 'select__option--selected': option.value === modelValue }"
            :aria-selected="option.value === modelValue"
            @click="choose(option.value)"
        >
          {{ option.label }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.select { position: relative; }

.select__button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--panel);
  color: var(--muted);
  font: inherit;
  font-size: .68rem;
  cursor: pointer;
}
.select__button strong { color: var(--text); font-weight: 500; }
.select__button span { color: var(--muted); }
.select__button:hover, .select__button:focus-visible { border-color: var(--accent); }
.select__button--active { border-color: var(--accent); }
.select__button--active strong { color: var(--accent); }

.select__menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 20;
  min-width: 100%;
  max-height: 280px;
  margin: 0;
  padding: 4px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--panel);
  box-shadow: 0 12px 32px rgb(0 0 0 / .4);
  list-style: none;
}

.select__option {
  display: block;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: .72rem;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.select__option:hover, .select__option:focus-visible { background: var(--panel-input); }
.select__option--selected { color: var(--accent); font-weight: 700; }
</style>