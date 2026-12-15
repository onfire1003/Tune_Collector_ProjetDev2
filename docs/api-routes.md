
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

# Joueurs et amis

Routes réservées aux joueurs connectés. Le joueur qui agit est toujours celui de la session ;
`:id` est l'autre joueur. Les demandes sont enregistrées dans `backend/data/friends.json`.

## Voir les joueurs

`GET /api/players` : tous les autres joueurs. Jamais de mot de passe ni de crédits.

```json
{
  "players": [
    {
      "id": "uuid-du-joueur",
      "username": "MC_Collector",
      "cardCount": 342,
      "level": 18,
      "favoriteArtist": "Drake",
      "relation": "none"
    }
  ]
}
```

- `level` : 1 + un niveau toutes les 20 cartes.
- `favoriteArtist` : l'artiste le plus présent dans sa collection (`null` sans carte).
- `relation` : `none`, `sent` (demande envoyée), `received` (demande reçue) ou `friend`.

## Gérer les amis

| Route | Effet | Réponse |
|---|---|---|
| `POST /api/players/:id/friend` | Envoie une demande. Si ce joueur en avait déjà envoyé une, elle est acceptée. | `201 { "relation": "sent" }` ou `"friend"` |
| `POST /api/players/:id/friend/accept` | Accepte une demande reçue. | `200 { "relation": "friend" }` |
| `DELETE /api/players/:id/friend` | Retire un ami, annule une demande envoyée ou refuse une demande reçue. | `200 { "relation": "none" }` |

Erreurs : `400 SELF_FRIEND`, `404 USER_NOT_FOUND`, `404 REQUEST_NOT_FOUND`, `404 FRIEND_NOT_FOUND`,
`409 ALREADY_FRIENDS`, `409 REQUEST_ALREADY_SENT`.
