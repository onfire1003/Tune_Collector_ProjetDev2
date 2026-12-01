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
Les seuils sont réglés pour obtenir environ 60 % Commun, 25 % Rare, 10 % Or, 4 % Platine et 1 % Diamant sur du rap US.

| Rareté | Artiste (fans) | Album (fans) | Titre (rank) |
|---|---|---|---|
| Diamant | 10 000 000 | 250 000 | 940 000 |
| Platine | 6 000 000 | 100 000 | 865 000 |
| Or | 3 500 000 | 35 000 | 770 000 |
| Rare | 1 250 000 | 7 500 | 620 000 |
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
