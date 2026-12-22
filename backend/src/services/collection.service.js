/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   collection.service.js
author              :   Joel Cunha Faria
creation date       :   01.12.2026
modification date   :   01.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import crypto from 'node:crypto';
import * as cardsService from './cards.service.js';
import * as collectionsRepository from '../repositories/collections.repository.js';
import * as profileService from './profile.service.js';

const CARD_TYPES = new Set(['artist', 'album', 'track']);

function collectionError(message, statusCode, code) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

/** Récupère les instances de cartes du joueur connecté. */
export async function getPlayerCollection(playerId) {
    // genre complété depuis le cache des cartes, cartes en vitrine repérées
    const { cards } = await profileService.getPlayerCollection(playerId);

    return {
        playerId,
        total: cards.length,
        cards
    };
}

/**
 * Détail d'une carte du joueur connecté : l'instance, son numéro d'exemplaire
 * (selon la date d'obtention) et le nombre d'exemplaires en circulation.
 * Une carte qui n'existe pas ou qui appartient à un autre joueur renvoie la même 404.
 */
export async function getPlayerCardDetails(playerId, instanceId) {
    const all = await collectionsRepository.getAll();
    const instance = all.find(entry => entry.id === instanceId && entry.playerId === playerId);

    if (!instance) {
        throw collectionError('Carte introuvable dans ta collection.', 404, 'CARD_NOT_FOUND');
    }

    // tous les exemplaires de cette carte, chez tous les joueurs, du plus ancien au plus récent
    const copies = all
        .filter(entry => entry.card?.type === instance.card.type && entry.card?.deezerId === instance.card.deezerId)
        .sort((a, b) => new Date(a.acquiredAt) - new Date(b.acquiredAt));

    const extras = await cardsService.getCardExtras(instance.card.type, instance.card.deezerId);

    return {
        ...instance,
        serialNumber: copies.findIndex(entry => entry.id === instance.id) + 1,
        circulation: copies.length,
        extras
    };
}

/**
 * Attribue une carte au joueur. La carte est enregistrée dans son état actuel
 * afin que la collection reste consultable, y compris après un redémarrage.
 */
export async function grantCardToPlayer(playerId, type, deezerId) {
    if (!CARD_TYPES.has(type)) {
        throw collectionError('Type de carte invalide.', 400, 'INVALID_CARD_TYPE');
    }

    const numericDeezerId = Number(deezerId);
    if (!Number.isSafeInteger(numericDeezerId) || numericDeezerId <= 0) {
        throw collectionError('Identifiant Deezer invalide.', 400, 'INVALID_DEEZER_ID');
    }

    const card = await cardsService.getCardById(type, numericDeezerId);
    const cardInstance = {
        id: crypto.randomUUID(),
        playerId,
        card,
        acquiredAt: new Date().toISOString()
    };

    return collectionsRepository.add(cardInstance);
}
