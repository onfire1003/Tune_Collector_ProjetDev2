
# Collections

Les routes de collection nécessitent une session active. Le joueur est toujours
déduit du cookie de session : il est donc impossible d'ajouter une carte à la
collection d'un autre joueur en modifiant la requête.

## Voir ma collection

`GET /api/collections/me`

Réponse :

```json
{
  "playerId": "uuid-du-joueur",
  "total": 2,
  "cards": [
    {
      "id": "uuid-de-l-instance",
      "playerId": "uuid-du-joueur",
      "card": { "deezerId": 1, "type": "artist", "title": "The Beatles" },
      "acquiredAt": "2026-12-01T12:00:00.000Z"
    }
  ]
}
```

## Obtenir une carte

`POST /api/collections/me/cards`

```json
{
  "type": "artist",
  "deezerId": 1
}
```

Chaque appel crée une nouvelle instance de carte, y compris lorsqu'elle est
déjà présente dans la collection. Les données sont écrites dans
`backend/data/collections.json` et restent disponibles après redémarrage.

# Enchères

Routes réservées aux joueurs connectés. Le vendeur et l'enchérisseur sont toujours
le joueur de la session, jamais un id envoyé par le client.

## Mettre une carte aux enchères

`POST /api/auctions`

```json
{
  "cardInstanceId": "uuid-de-l-exemplaire",
  "startPrice": 100,
  "durationHours": 24
}
```

- `cardInstanceId` : l'`id` de l'exemplaire dans la collection (un doublon a son propre `id`, on vend un seul exemplaire).
- `startPrice` : entier > 0.
- `durationHours` : `1`, `12`, `24` ou `72`.

L'exemplaire est bloqué (`locked: { "type": "auction", "id": "..." }` dans `collections.json`) tant que l'enchère est active : il ne peut pas être vendu ni échangé ailleurs.

Réponse `201` : l'enchère créée.

```json
{
  "id": "uuid-de-l-enchere",
  "sellerId": "uuid-du-joueur",
  "cardInstanceId": "uuid-de-l-exemplaire",
  "card": { "deezerId": 73, "type": "artist", "title": "Nas", "rarity": "commun" },
  "startPrice": 100,
  "currentPrice": 100,
  "highestBidderId": null,
  "bids": [],
  "createdAt": "2026-12-08T15:00:00.000Z",
  "endsAt": "2026-12-09T15:00:00.000Z",
  "status": "active"
}
```

Erreurs : `400` prix ou durée invalide, `401` pas connecté, `404` exemplaire pas dans ta collection, `409` exemplaire déjà en vente ou en échange.

## Clôture des enchères

Le serveur clôture tout seul les enchères dont `endsAt` est passé : toutes les minutes, et juste avant chaque `GET /api/auctions` ou `GET /api/auctions/:id`.

- **Avec un gagnant** : l'exemplaire passe dans sa collection, le vendeur reçoit `currentPrice` crédits, et une ligne est ajoutée dans `backend/data/transactions.json` (`type: "auction"`).
- **Sans offre** : l'exemplaire est débloqué et reste au vendeur.
- L'enchère passe en `status: "terminee"` avec `winnerId` (`null` si personne) et `closedAt`.

## Voir les enchères

`GET /api/auctions`

Toutes les enchères, les actives d'abord (celles qui finissent le plus tôt en premier), puis les terminées.
Chaque enchère a en plus :

- `sellerName` : pseudo du vendeur
- `highestBidderName` : pseudo du meilleur enchérisseur (`null` si aucune offre)
- `ended` : `true` si l'enchère est clôturée ou si `endsAt` est passé

```json
[
  {
    "id": "uuid-de-l-enchere",
    "sellerId": "uuid-du-vendeur",
    "sellerName": "vendeur",
    "card": { "deezerId": 73, "type": "artist", "title": "Nas", "rarity": "commun" },
    "startPrice": 100,
    "currentPrice": 150,
    "highestBidderId": "uuid-de-l-encherisseur",
    "highestBidderName": "acheteur",
    "bids": [{ "playerId": "uuid", "playerName": "acheteur", "amount": 150, "createdAt": "..." }],
    "endsAt": "2026-12-09T15:00:00.000Z",
    "status": "active",
    "ended": false
  }
]
```

## Voir une enchère

`GET /api/auctions/:id`

Même format qu'une enchère de la liste. `404` si elle existe pas.

## Enchérir

`POST /api/auctions/:id/bids`

```json
{ "amount": 150 }
```

- L'offre doit être un entier plus grand que `currentPrice`.
- Le joueur doit avoir assez de crédits. Le montant est **retiré tout de suite** (crédits bloqués).
- L'ancien meilleur enchérisseur récupère ses crédits automatiquement.
- On peut pas enchérir sur sa propre carte, ni quand on a déjà la meilleure offre.

Réponse `201` :

```json
{ "auction": { "...": "l'enchère à jour (même format que GET)" }, "credits": 350 }
```

Erreurs : `400` montant invalide ou trop bas, `403` sa propre enchère, `404` enchère introuvable, `409` enchère terminée, déjà meilleure offre ou crédits insuffisants.

# Paquets : catégorie

`POST /api/packs/me/open` accepte maintenant `{ "category": "mixed" | "track" | "album" | "artist" }` (défaut `mixed`).
Toutes les cartes du paquet sont du type choisi, et la catégorie est enregistrée dans `packs.json`.
Les artistes tirés mélangent rap US et rap FR. Si Deezer ne répond pas : `503 DEEZER_UNAVAILABLE`, et rien n'est payé.

# Profil et vitrine

- `GET /api/profile/me` : `{ id, username, createdAt, credits, stats, showcase, maxShowcase }`.
- `PUT /api/profile/me/showcase` `{ "cardIds": ["id-exemplaire", ...] }` : remplace la vitrine (6 cartes max, uniquement des exemplaires possédés).
  Une carte vendue ou échangée quitte la vitrine automatiquement.

`stats` = `{ total, unique, byType: { track, album, artist }, byRarity: { commun, ... }, score }`, calculé depuis la collection.

# Joueurs et classement

Visibilité : un joueur connecté voit le pseudo, la date d'inscription, les statistiques, la vitrine et la collection des autres.
Jamais les crédits, ni le mot de passe, ni les paquets restants.

- `GET /api/players` : tous les joueurs `{ id, username, totalCards, uniqueCards, score, isMe }`.
- `GET /api/players/leaderboard` : `{ criteria, updatedAt, players: [{ rank, ... }] }`.
  Score = somme des points de rareté (commun 1, rare 3, or 10, platine 25, diamant 100) ; égalité départagée par le nombre
  de cartes différentes, puis rang partagé.
- `GET /api/players/:id` : profil public.
- `GET /api/players/:id/collection` : `{ player, total, cards }`, chaque carte avec `inShowcase`.
- `GET /api/collections/cards/:id` : détail public d'un exemplaire, avec `owner`, `inShowcase`, `serialNumber`, `circulation`, `extras`.

# Vente rapide

- `GET /api/market/quote/:instanceId` : `{ value, sellable, card, values }`, à afficher avant confirmation.
- `POST /api/market/sell` `{ "cardInstanceId": "...", "expectedValue": 25 }` : `201 { transaction, credits }`.

Valeurs : commun 10, rare 25, or 60, platine 150, diamant 400. La carte, les crédits, l'historique et les échanges en attente
concernés sont écrits ensemble. Revendre la même carte renvoie `404` : les crédits ne sont jamais ajoutés deux fois.
`409 CARD_LOCKED` si la carte est aux enchères, `409 VALUE_CHANGED` si la valeur a changé depuis l'affichage.

# Historique

`GET /api/history/me` (lecture seule) : `{ total, creditsIn, creditsOut, entries }`. Chaque entrée :
`{ type: "sale" | "auction" | "exchange", label, createdAt, otherPlayer?, given: [carte], received: [carte], credits }`.

# Événements spéciaux

Définis dans `backend/src/config/events.config.js` (période, artistes, cartes par paquet, prix, limites).

- `GET /api/events` : événements en cours et à venir, avec `status`, `rules`, `remainingToday`, `nextPrice`.
- `POST /api/events/:id/open` : `201 { cards, credits, event }`. Les cartes portent `card.event = { id, name }`.
  Erreurs : `409 EVENT_NOT_ACTIVE`, `409 EVENT_LIMIT_REACHED`, `409 INSUFFICIENT_CREDITS`.

# Erreurs et sauvegarde

- Un fichier de `backend/data` illisible (JSON invalide ou pas un tableau) renvoie `500 DATA_CORRUPTED` avec un message clair ;
  le fichier n'est jamais écrasé.
- Toutes les écritures passent par un fichier temporaire puis un renommage : un fichier n'est jamais à moitié écrit.
- Corps de requête JSON invalide : `400 INVALID_JSON`.
