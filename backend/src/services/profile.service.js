/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   profile.service.js
author              :   Equipe Tune Collector
creation date       :   22.12.2026
modification date   :   22.12.2026
-----------------------------------------------------------------------------------------------------------------------
Profils, vitrines, collections publiques et classement (MVP-16, MVP-18, MVP-19, MVP-20, V2-01, V2-03).
Règle de visibilité : un joueur connecté voit le pseudo, la date d'inscription, les statistiques,
la vitrine et la collection des autres joueurs. Le solde de crédits, le mot de passe et les
paquets restants ne sont visibles que par le joueur lui-même.
*/
import * as collectionsRepository from '../repositories/collections.repository.js';
import * as cardsRepository from '../repositories/cards.repository.js';
import { readUsers, saveUsers } from '../repositories/users.repository.js';
import { withLock } from '../utils/json-lock.js';
import { httpError } from '../utils/http-error.js';
import { RARITIES } from './rarity.service.js';
import * as cardsService from './cards.service.js';

export const MAX_SHOWCASE = 6;

// Points du classement : une carte rare compte plus qu'une commune (V2-01)
export const RARITY_POINTS = { commun: 1, rare: 3, or: 10, platine: 25, diamant: 100 };

const CARD_TYPES = ['track', 'album', 'artist'];

const rarityOf = (card) => (RARITIES.includes(card?.rarity) ? card.rarity : 'commun');

/** Statistiques calculées depuis la collection, sans rien modifier (V2-03). */
export function computeStats(instances) {
    const byType = Object.fromEntries(CARD_TYPES.map(type => [type, 0]));
    const byRarity = Object.fromEntries(RARITIES.map(rarity => [rarity, 0]));
    const unique = new Set();
    let score = 0;

    for (const { card } of instances) {
        if (!card) continue;
        if (card.type in byType) byType[card.type] += 1;
        const rarity = rarityOf(card);
        byRarity[rarity] += 1;
        score += RARITY_POINTS[rarity];
        unique.add(`${card.type}:${card.deezerId}`);
    }

    return { total: instances.length, unique: unique.size, byType, byRarity, score };
}

/** Les cartes en vitrine encore possédées, dans l'ordre choisi (une carte vendue ou échangée disparaît). */
function showcaseOf(user, owned) {
    const byId = new Map(owned.map(instance => [instance.id, instance]));
    return (Array.isArray(user.showcase) ? user.showcase : [])
        .map(id => byId.get(id))
        .filter(Boolean);
}

function findUser(users, playerId) {
    const user = users.find(u => u.id === playerId);
    if (!user) throw httpError('Joueur introuvable.', 404, 'PLAYER_NOT_FOUND');
    return user;
}

/** Ajoute le genre connu dans le cache des cartes aux anciennes instances qui ne l'ont pas (V2-05). */
export async function withGenres(instances) {
    if (!instances.some(instance => instance.card && instance.card.genre === undefined)) return instances;

    const cards = await cardsRepository.getAll().catch(() => []);
    const genres = new Map(cards.map(card => [`${card.type}:${card.deezerId}`, card.genre ?? null]));

    return instances.map(instance => instance.card && instance.card.genre === undefined
        ? { ...instance, card: { ...instance.card, genre: genres.get(`${instance.card.type}:${instance.card.deezerId}`) ?? null } }
        : instance);
}

function publicPart(user, owned) {
    return {
        id: user.id,
        username: user.username,
        createdAt: user.createdAt ?? null,
        stats: computeStats(owned),
        showcase: showcaseOf(user, owned),
    };
}

/** Mon profil : partie publique + solde de crédits. */
export async function getMyProfile(playerId) {
    const [users, owned] = await Promise.all([readUsers(), collectionsRepository.getByPlayerId(playerId)]);
    const user = findUser(users, playerId);

    return { ...publicPart(user, owned), credits: user.credits ?? 0, maxShowcase: MAX_SHOWCASE };
}

/** Profil public d'un joueur : pseudo, nombre de cartes, statistiques et vitrine. Aucune donnée privée. */
export async function getPublicProfile(playerId) {
    const [users, owned] = await Promise.all([readUsers(), collectionsRepository.getByPlayerId(playerId)]);
    return publicPart(findUser(users, playerId), owned);
}

/** Collection d'un joueur, avec les cartes en vitrine repérées (MVP-20). */
export async function getPlayerCollection(playerId) {
    const [users, owned] = await Promise.all([readUsers(), collectionsRepository.getByPlayerId(playerId)]);
    const user = findUser(users, playerId);
    const showcase = new Set(showcaseOf(user, owned).map(instance => instance.id));
    const cards = await withGenres(owned);

    return {
        player: { id: user.id, username: user.username },
        total: cards.length,
        cards: cards.map(instance => ({ ...instance, inShowcase: showcase.has(instance.id) })),
    };
}

/** Tous les joueurs avec leur nombre de cartes et leur score. */
export async function listPlayers() {
    const [users, collections] = await Promise.all([readUsers(), collectionsRepository.getAll()]);
    const byPlayer = new Map();
    for (const instance of collections) {
        if (!byPlayer.has(instance.playerId)) byPlayer.set(instance.playerId, []);
        byPlayer.get(instance.playerId).push(instance);
    }

    return users.map(user => {
        const stats = computeStats(byPlayer.get(user.id) ?? []);
        return {
            id: user.id,
            username: user.username,
            createdAt: user.createdAt ?? null,
            totalCards: stats.total,
            uniqueCards: stats.unique,
            score: stats.score,
            byRarity: stats.byRarity,
        };
    });
}

/**
 * Classement (V2-01) : score = somme des points de rareté des cartes possédées.
 * Égalité de score : départage au nombre de cartes différentes ; égalité parfaite : même rang.
 */
export async function getLeaderboard() {
    const players = (await listPlayers())
        .sort((a, b) => b.score - a.score || b.uniqueCards - a.uniqueCards || a.username.localeCompare(b.username));

    let rank = 0;
    const ranked = players.map((player, index) => {
        const previous = players[index - 1];
        if (!previous || previous.score !== player.score || previous.uniqueCards !== player.uniqueCards) {
            rank = index + 1;
        }
        return { ...player, rank };
    });

    return {
        criteria: {
            points: RARITY_POINTS,
            tieBreaker: 'uniqueCards',
            description: 'Chaque carte rapporte des points selon sa rareté. En cas d\'égalité, le joueur avec le plus de cartes différentes passe devant ; sinon les joueurs partagent le même rang.',
        },
        updatedAt: new Date().toISOString(),
        players: ranked,
    };
}

/** Remplace la vitrine du joueur par la liste donnée (MVP-18). */
export function setShowcase(playerId, cardIds) {
    if (!Array.isArray(cardIds) || cardIds.some(id => typeof id !== 'string')
        || new Set(cardIds).size !== cardIds.length) {
        throw httpError('Sélection de cartes invalide.', 400, 'INVALID_SELECTION');
    }
    if (cardIds.length > MAX_SHOWCASE) {
        throw httpError(`Ta vitrine peut contenir ${MAX_SHOWCASE} cartes au maximum.`, 400, 'SHOWCASE_FULL');
    }

    return withLock(async () => {
        const [users, owned] = await Promise.all([readUsers(), collectionsRepository.getByPlayerId(playerId)]);
        const user = findUser(users, playerId);
        const ownedIds = new Set(owned.map(instance => instance.id));

        if (cardIds.some(id => !ownedIds.has(id))) {
            throw httpError('Une de ces cartes n\'est pas dans ta collection.', 400, 'CARD_NOT_OWNED');
        }

        user.showcase = cardIds;
        await saveUsers(users);
        return showcaseOf(user, owned);
    });
}

/**
 * Détail public d'un exemplaire (page de détail accessible depuis les vitrines et collections) :
 * l'exemplaire, son propriétaire, son numéro et le nombre d'exemplaires en circulation.
 */
export async function getCardInstance(instanceId) {
    const [all, users] = await Promise.all([collectionsRepository.getAll(), readUsers()]);
    const instance = all.find(entry => entry.id === instanceId);

    if (!instance || !instance.card) {
        throw httpError('Carte introuvable.', 404, 'CARD_NOT_FOUND');
    }

    const owner = users.find(user => user.id === instance.playerId);
    const copies = all
        .filter(entry => entry.card?.type === instance.card.type && entry.card?.deezerId === instance.card.deezerId)
        .sort((a, b) => new Date(a.acquiredAt) - new Date(b.acquiredAt));
    const [withGenre] = await withGenres([instance]);
    const extras = await cardsService.getCardExtras(instance.card.type, instance.card.deezerId);

    return {
        ...withGenre,
        owner: { id: instance.playerId, username: owner?.username ?? 'Joueur inconnu' },
        inShowcase: Array.isArray(owner?.showcase) && owner.showcase.includes(instance.id),
        serialNumber: copies.findIndex(entry => entry.id === instance.id) + 1,
        circulation: copies.length,
        extras,
    };
}
