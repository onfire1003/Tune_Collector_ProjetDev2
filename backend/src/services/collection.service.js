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

const CARD_TYPES = new Set(['artist', 'album', 'track']);

function collectionError(message, statusCode, code) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

/** Récupère les instances de cartes du joueur connecté. */
export async function getPlayerCollection(playerId) {
    const cards = await collectionsRepository.getByPlayerId(playerId);

    return {
        playerId,
        total: cards.length,
        cards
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
