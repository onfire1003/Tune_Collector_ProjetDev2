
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
