/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   players.service.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   15.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import crypto from 'node:crypto';
import { readUsers } from '../repositories/users.repository.js';
import * as collectionsRepository from '../repositories/collections.repository.js';
import { readFriends, saveFriends } from '../repositories/friends.repository.js';
import { withLock } from '../utils/json-lock.js';

// Un niveau toutes les CARDS_PER_LEVEL cartes, en commençant au niveau 1
export const CARDS_PER_LEVEL = 20;

function playerError(message, statusCode, code) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

export const levelFor = (cardCount) => 1 + Math.floor(cardCount / CARDS_PER_LEVEL);

/** Artiste le plus présent dans une liste de cartes (null si aucune carte). */
export function favoriteArtist(cards) {
    const counts = new Map();
    let best = null;

    for (const card of cards) {
        if (!card?.artist) continue;
        const count = (counts.get(card.artist) ?? 0) + 1;
        counts.set(card.artist, count);
        if (!best || count > counts.get(best)) best = card.artist;
    }

    return best;
}

/** Lien d'amitié entre deux joueurs, dans un sens ou dans l'autre. */
const findLink = (links, a, b) => links.find(link =>
    (link.fromId === a && link.toId === b) || (link.fromId === b && link.toId === a));

/**
 * Relation vue par meId : 'friend', 'sent' (demande envoyée),
 * 'received' (demande reçue) ou 'none'.
 */
export function relationOf(links, meId, otherId) {
    const link = findLink(links, meId, otherId);
    if (!link) return 'none';
    if (link.status === 'accepted') return 'friend';
    return link.fromId === meId ? 'sent' : 'received';
}

/** Tous les autres joueurs, avec leurs stats et leur relation avec meId. */
export async function listPlayers(meId) {
    const [users, collections, links] = await Promise.all([
        readUsers(),
        collectionsRepository.getAll(),
        readFriends()
    ]);

    const cardsByPlayer = new Map();
    for (const entry of collections) {
        if (!cardsByPlayer.has(entry.playerId)) cardsByPlayer.set(entry.playerId, []);
        cardsByPlayer.get(entry.playerId).push(entry.card);
    }

    // Jamais de mot de passe ni de crédits : seulement ce qu'un autre joueur peut voir
    return users
        .filter(user => user.id !== meId)
        .map(user => {
            const cards = cardsByPlayer.get(user.id) ?? [];
            return {
                id: user.id,
                username: user.username,
                cardCount: cards.length,
                level: levelFor(cards.length),
                favoriteArtist: favoriteArtist(cards),
                relation: relationOf(links, meId, user.id)
            };
        });
}

async function assertOtherPlayer(meId, otherId) {
    if (otherId === meId) {
        throw playerError('Tu ne peux pas t\'ajouter toi-même en ami.', 400, 'SELF_FRIEND');
    }

    const users = await readUsers();
    if (!users.some(user => user.id === otherId)) {
        throw playerError('Joueur introuvable.', 404, 'USER_NOT_FOUND');
    }
}

/** Envoie une demande d'ami. Si l'autre joueur en avait déjà envoyé une, elle est acceptée. */
export function sendFriendRequest(meId, otherId) {
    return withLock(async () => {
        await assertOtherPlayer(meId, otherId);

        const links = await readFriends();
        const relation = relationOf(links, meId, otherId);

        if (relation === 'friend') {
            throw playerError('Vous êtes déjà amis.', 409, 'ALREADY_FRIENDS');
        }
        if (relation === 'sent') {
            throw playerError('Demande déjà envoyée.', 409, 'REQUEST_ALREADY_SENT');
        }

        const now = new Date().toISOString();

        if (relation === 'received') {
            const link = findLink(links, meId, otherId);
            link.status = 'accepted';
            link.acceptedAt = now;
        } else {
            links.push({
                id: crypto.randomUUID(),
                fromId: meId,
                toId: otherId,
                status: 'pending',
                createdAt: now,
                acceptedAt: null
            });
        }

        await saveFriends(links);
        return { relation: relationOf(links, meId, otherId) };
    });
}

/** Accepte une demande reçue de otherId. */
export function acceptFriendRequest(meId, otherId) {
    return withLock(async () => {
        const links = await readFriends();

        if (relationOf(links, meId, otherId) !== 'received') {
            throw playerError('Aucune demande de ce joueur.', 404, 'REQUEST_NOT_FOUND');
        }

        const link = findLink(links, meId, otherId);
        link.status = 'accepted';
        link.acceptedAt = new Date().toISOString();

        await saveFriends(links);
        return { relation: 'friend' };
    });
}

/** Retire un ami, annule une demande envoyée ou refuse une demande reçue. */
export function removeFriend(meId, otherId) {
    return withLock(async () => {
        const links = await readFriends();
        const link = findLink(links, meId, otherId);

        if (!link) {
            throw playerError('Aucun lien avec ce joueur.', 404, 'FRIEND_NOT_FOUND');
        }

        await saveFriends(links.filter(other => other !== link));
        return { relation: 'none' };
    });
}
