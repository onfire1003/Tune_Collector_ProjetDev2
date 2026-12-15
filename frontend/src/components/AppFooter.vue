<script setup>
import AppLogo from './AppLogo.vue';

// Lien sans route : href="#" en attendant que la page existe
const ROUTES = {
  Joueurs: '/joueurs',
  'Mes amis': '/joueurs?onglet=amis',
};

const columns = [
  { title: 'Jeu', links: ['Comment ça marche ?', 'Marché', 'Échanges', 'Joueurs'] },
  { title: 'Compte', links: ['Mon profil', 'Paramètres', 'Mes amis'] },
  { title: 'Légal', links: ['Mentions légales', "Conditions d'utilisation", 'Confidentialité', 'Cookies'] },
];
</script>

<template>
  <footer class="footer">
    <div class="top">
      <div class="brand">
        <AppLogo />
        <p>Collectionne, échange et vends des cartes de musiques.</p>
      </div>
      <nav class="columns" aria-label="Pied de page">
        <div v-for="col in columns" :key="col.title" class="column">
          <h4>{{ col.title }}</h4>
          <template v-for="link in col.links" :key="link">
            <RouterLink v-if="ROUTES[link]" :to="ROUTES[link]">{{ link }}</RouterLink>
            <a v-else href="#">{{ link }}</a>
          </template>
        </div>
      </nav>
    </div>
    <div class="bottom">
      <span>© 2026 Tune Collector</span>
      <span>Les noms d'artistes, titres et pochettes appartiennent à leurs ayants droit.</span>
    </div>
  </footer>
</template>

<style scoped>
.footer { padding: 40px 64px 22px; border-top: 1px solid var(--border); background: var(--bg-header); font-size: .72rem; color: var(--muted); }
.top { display: flex; justify-content: space-between; gap: 40px; flex-wrap: wrap; max-width: 1200px; margin: 0 auto; }
.brand p { max-width: 190px; margin: 14px 0 0; line-height: 1.5; }
.columns { display: flex; gap: 56px; flex-wrap: wrap; }
.column { display: grid; gap: 12px; align-content: start; }
h4 { margin: 0 0 4px; font-size: .65rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--text); }
a:hover { color: var(--text); }
.bottom { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; max-width: 1200px; margin: 36px auto 0; padding-top: 18px; border-top: 1px solid var(--border); }
</style>