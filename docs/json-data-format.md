# Format des données JSON

## Carte (`backend/data/cards.json`)

Une carte est créée par `formatCard()` dans `backend/src/services/cards.service.js`, à partir des données Deezer.
Les 3 types de cartes ont tous les mêmes champs. Un champ qui ne concerne pas le type vaut `null`.

```json
{
    "deezerId": 142337683,
    "type": "track",
    "title": "Mask Off",
    "artist": "Future",
    "album": "FUTURE",
    "recordType": null,
    "image": "https://cdn-images.dzcdn.net/images/cover/.../1000x1000-000000-80-0-0.jpg",
    "releaseDate": "2017-02-17",
    "deezerUrl": "https://www.deezer.com/track/142337683",
    "popularity": 825648,
    "rarity": "or",
    "updatedAt": "2026-11-24T15:14:44.019Z"
}
```

| Champ | Type | Description |
|---|---|---|
| `deezerId` | nombre | Identifiant Deezer. Avec `type`, il identifie la carte. |
| `type` | texte | `artist`, `album` ou `track` (titre). |
| `title` | texte | Nom de l'artiste, de l'album ou du titre. |
| `artist` | texte | Nom de l'artiste. Pour une carte artiste, c'est le même que `title`. |
| `album` | texte ou `null` | Album du titre. Seulement pour les cartes `track`. |
| `recordType` | texte ou `null` | `album`, `ep` ou `single`. Seulement pour les cartes `album`. |
| `image` | URL ou `null` | Pochette (album, titre) ou photo (artiste). |
| `releaseDate` | texte ou `null` | Date de sortie `AAAA-MM-JJ`, si Deezer la donne. Toujours `null` pour un artiste. |
| `deezerUrl` | URL | Lien vers la page Deezer. |
| `popularity` | nombre ou `null` | Fans de l'artiste (`nb_fan`), fans de l'album (`fans`) ou score du titre (`rank`). |
| `rarity` | texte | `commun`, `rare`, `or`, `platine` ou `diamant`. |
| `updatedAt` | date ISO | Dernière mise à jour depuis Deezer (ajoutée par `cards.repository.js`). |

### Rareté

Calculée par `getRarity(type, popularity)` dans `backend/src/services/rarity.service.js`.
Les seuils sont réglés sur les cartes tirées dans les paquets (les 50 artistes de `packs.service.js`),
mesurées sur 1250 titres, 300 albums et 50 artistes en décembre 2026. Ils donnent environ
67 % Commun, 25 % Rare, 5 % Or, 2 % Platine et 0,5 % Diamant. Aucun des 50 artistes des paquets
n'atteint le seuil Diamant artiste : dans un paquet, le Diamant vient d'un album ou d'un titre.

| Rareté | Artiste (fans) | Album (fans) | Titre (rank) |
|---|---|---|---|
| Diamant | 30 000 000 | 500 000 | 950 000 |
| Platine | 20 000 000 | 260 000 | 900 000 |
| Or | 8 000 000 | 110 000 | 835 000 |
| Rare | 2 600 000 | 17 500 | 700 000 |
| Commun | en dessous | en dessous | en dessous |

Une carte sans popularité connue est `commun`. C'est le cas des albums trouvés avec `/search/album` : Deezer n'y donne pas le nombre de fans. Il faut passer par `/album/{id}` pour l'avoir.

### Afficher une carte (front)

```vue
<script setup>
import MusicCard from '../components/MusicCard.vue';
</script>

<template>
  <MusicCard :card="carte" />        <!-- face -->
  <MusicCard back />                 <!-- dos (ex. bouton d'un paquet) -->
</template>
```
