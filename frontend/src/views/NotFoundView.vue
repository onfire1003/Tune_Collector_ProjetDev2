<template>
  <section class="not-found">
    <p class="code">404</p>
    <h1>Cette page n'existe pas</h1>
    <p class="text">Le lien est peut-être cassé, ou la page a été déplacée.</p>
    <RouterLink to="/" class="btn">Retour à l'accueil</RouterLink>
  </section>
</template>

<style scoped>
.not-found { display: grid; justify-items: center; gap: 10px; text-align: center; }
.code { margin: 0; font-family: 'Nunito', sans-serif; font-size: 4rem; font-weight: 800; color: var(--accent); }
h1 { margin: 0; font-size: 2rem; }
.text { margin: 0 0 18px; color: var(--muted); }
.btn { padding: 10px 22px; border-radius: 999px; background: var(--accent); color: #12203b; font-size: .8rem; font-weight: 700; }
</style>
