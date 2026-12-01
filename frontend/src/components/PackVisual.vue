<script setup>
    // VISUEL PROVISOIRE : à remplacer quand le vrai design sera prêt (garder le même nom de fichier).
    const W = 208, H = 327, BAND = 26, TEETH = 26;

    const step = W / TEETH;
    let teeth = '';
    for (let i = 0; i < TEETH; i++) teeth += `L${(i + 0.5) * step} 0 L${(i + 1) * step} 7 `;
    const bandPath = `M0 ${BAND} L0 7 ${teeth}L${W} ${BAND} Z`;

    // [x, y, rayon, couleur]
    const discs = [
    [46, 70, 22, '#cdbdf2'], [154, 46, 8, '#fde28a'], [170, 90, 17, '#a9ebc6'],
    [36, 220, 16, '#fdd3a4'], [172, 246, 24, '#f8b9c6'], [112, 276, 10, '#fde28a'],
    ];
</script>

<template>
    <svg class="pack" :viewBox="`0 0 ${W} ${H}`" :width="W" :height="H" role="img" aria-label="Paquet de cartes">
    <defs>
        <linearGradient id="pack-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#e9effd" />
            <stop offset="1" stop-color="#d9e4fd" />
        </linearGradient>
    </defs>

    <rect x="0" :y="BAND - 1" :width="W" :height="H - 2 * BAND + 2" fill="url(#pack-body)" />
    <path :d="bandPath" fill="#f8faff" />
    <path :d="bandPath" fill="#f8faff" :transform="`translate(0 ${H}) scale(1 -1)`" />

    <g v-for="[x, y, r, c] in discs" :key="`${x}-${y}`">
    <circle :cx="x" :cy="y" :r="r" :fill="c" />
    <circle :cx="x" :cy="y" :r="r * 0.32" fill="#fff" opacity=".85" />
</g>

<circle cx="104" cy="162" r="46" fill="#1b2438" stroke="#9db8f5" stroke-width="2" />
<circle cx="104" cy="162" r="30" fill="none" stroke="#33415f" stroke-width="1.5" />
<circle cx="104" cy="162" r="14" fill="#a9c4ff" />
<circle cx="104" cy="162" r="4.5" fill="#1b2438" />
</svg>
</template>

<style scoped>
    .pack { display: block; filter: drop-shadow(0 0 28px rgba(169, 196, 255, .35)); }
</style>