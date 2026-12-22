<script setup>
import { computed } from 'vue';

// <CollectionStats :stats="profile.stats" /> : répartition calculée par le serveur depuis la collection (V2-03)
const props = defineProps({
  stats: { type: Object, required: true }, // { total, unique, byType, byRarity, score }
});

const nf = new Intl.NumberFormat('fr-FR');

const TYPES = [
  { key: 'track', label: 'Titres' },
  { key: 'album', label: 'Albums' },
  { key: 'artist', label: 'Artistes' },
];
const RARITIES = [
  { key: 'commun', label: 'Commun' },
  { key: 'rare', label: 'Rare' },
  { key: 'or', label: 'Or' },
  { key: 'platine', label: 'Platine' },
  { key: 'diamant', label: 'Diamant' },
];

const rows = (list, source) => list.map(({ key, label }) => {
  const count = source?.[key] ?? 0;
  const total = props.stats.total || 0;
  return {
    key,
    label,
    count: nf.format(count),
    percent: total ? Math.round((count / total) * 100) : 0,
  };
});

const typeRows = computed(() => rows(TYPES, props.stats.byType));
const rarityRows = computed(() => rows(RARITIES, props.stats.byRarity));
</script>

<template>
  <div class="stats">
    <ul class="tiles">
      <li><strong>{{ nf.format(stats.total) }}</strong><span>Cartes</span></li>
      <li><strong>{{ nf.format(stats.unique) }}</strong><span>Différentes</span></li>
      <li><strong>{{ nf.format(stats.score) }}</strong><span>Points</span></li>
    </ul>

    <div class="breakdowns">
      <section>
        <h3>Par type</h3>
        <ul class="bars">
          <li v-for="row in typeRows" :key="row.key" :class="`type-${row.key}`">
            <span class="label">{{ row.label }}</span>
            <span class="track" aria-hidden="true"><span class="fill" :style="{ width: `${row.percent}%` }"></span></span>
            <span class="value">{{ row.count }} <small>({{ row.percent }} %)</small></span>
          </li>
        </ul>
      </section>
      <section>
        <h3>Par rareté</h3>
        <ul class="bars">
          <li v-for="row in rarityRows" :key="row.key" :class="`rarity-${row.key}`">
            <span class="label">{{ row.label }}</span>
            <span class="track" aria-hidden="true"><span class="fill" :style="{ width: `${row.percent}%` }"></span></span>
            <span class="value">{{ row.count }} <small>({{ row.percent }} %)</small></span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.stats { display: grid; gap: 22px; }
.tiles { display: flex; flex-wrap: wrap; gap: 14px; margin: 0; padding: 0; list-style: none; }
.tiles li {
  display: grid;
  gap: 4px;
  min-width: 108px;
  padding: 14px 18px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
}
.tiles strong { font-family: 'Nunito', sans-serif; font-size: 1.3rem; font-weight: 800; color: var(--accent); }
.tiles span { font-size: .75rem; color: var(--muted); }

.breakdowns { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
.breakdowns section { padding: 16px 18px; border: 1px solid var(--border); border-radius: 14px; background: var(--panel); }
h3 { margin: 0 0 12px; font-size: .85rem; }
.bars { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.bars li { display: grid; grid-template-columns: 70px 1fr 90px; align-items: center; gap: 10px; font-size: .75rem; }
.label { color: var(--muted); }
.track { height: 8px; border-radius: 999px; background: var(--panel-input); overflow: hidden; }
.fill { display: block; height: 100%; border-radius: inherit; background: currentColor; }
.value { text-align: right; font-weight: 700; }
.value small { color: var(--muted); font-weight: 400; }

.type-track { color: var(--type-track); }
.type-album { color: var(--type-album); }
.type-artist { color: var(--type-artist); }
.rarity-commun { color: var(--rarity-commun); }
.rarity-rare { color: var(--rarity-rare); }
.rarity-or { color: var(--rarity-or); }
.rarity-platine { color: var(--rarity-platine); }
.rarity-diamant { color: var(--rarity-diamant); }
.bars .label, .bars .value { color: var(--text); }
.bars .label { color: var(--muted); }
</style>
