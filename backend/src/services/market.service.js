/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   market.service.js
author              :   Equipe Tune Collector
creation date       :   22.12.2026
modification date   :   22.12.2026
-----------------------------------------------------------------------------------------------------------------------
Vente rapide d'une carte contre des crédits (MVP-25).
*/
import crypto from 'node:crypto';
import * as collectionsRepository from '../repositories/collections.repository.js';
import * as exchangesRepository from '../repositories/exchanges.repository.js';
import * as transactionsRepository from '../repositories/transactions.repository.js';
import { readUsers, stageUsers } from '../repositories/users.repository.js';
import { withLock } from '../utils/json-lock.js';
import { commitTogether } from '../utils/json-store.js';
import { httpError } from '../utils/http-error.js';
import { RARITIES } from './rarity.service.js';

// Valeur de revente selon la rareté (un paquet de 5 cartes coûte 100 crédits)
export const SALE_VALUES = { commun: 10, rare: 25, or: 60, platine: 150, diamant: 400 };

export function getSaleValue(card) {
    return SALE_VALUES[RARITIES.includes(card?.rarity) ? card.rarity : 'commun'];
}

function findOwned(collections, playerId, instanceId) {
    const instance = collections.find(entry => entry.id === instanceId);
    if (!instance || instance.playerId !== playerId) {
        throw httpError('Carte introuvable dans ta collection.', 404, 'CARD_NOT_OWNED');
    }
    return instance;
}

/** Valeur affichée avant confirmation. */
export async function getQuote(playerId, instanceId) {
    const instance = findOwned(await collectionsRepository.getAll(), playerId, instanceId);
    return {
        cardInstanceId: instance.id,
        card: instance.card,
        value: getSaleValue(instance.card),
        sellable: !instance.locked,
        values: SALE_VALUES,
    };
}

/**
 * Vend un exemplaire. Tout se fait dans un seul verrou et les fichiers sont remplacés ensemble :
 * la carte disparaît et les crédits arrivent en même temps. Une deuxième demande pour la même
 * carte trouve la carte déjà vendue (404) : les crédits ne sont jamais ajoutés deux fois.
 */
export function quickSell(playerId, instanceId, expectedValue) {
    if (typeof instanceId !== 'string') {
        throw httpError('Carte invalide.', 400, 'INVALID_CARD');
    }

    return withLock(async () => {
        const [collections, users, transactions, exchanges] = await Promise.all([
            collectionsRepository.getAll(),
            readUsers(),
            transactionsRepository.getAll(),
            exchangesRepository.getAll(),
        ]);

        const instance = findOwned(collections, playerId, instanceId);
        if (instance.locked) {
            throw httpError('Cette carte est aux enchères : elle ne peut pas être vendue.', 409, 'CARD_LOCKED');
        }

        const value = getSaleValue(instance.card);
        // la valeur a changé depuis l'affichage (ex. seuils de rareté modifiés) : on redemande confirmation
        if (expectedValue !== undefined && expectedValue !== value) {
            throw httpError('La valeur de la carte a changé, vérifie le nouveau prix.', 409, 'VALUE_CHANGED');
        }

        const user = users.find(u => u.id === playerId);
        if (!user || !Number.isSafeInteger(user.credits)) {
            throw httpError('Joueur introuvable.', 404, 'USER_NOT_FOUND');
        }

        const now = new Date().toISOString();

        collections.splice(collections.indexOf(instance), 1);
        user.credits += value;
        if (Array.isArray(user.showcase)) {
            user.showcase = user.showcase.filter(id => id !== instance.id);
        }

        // les propositions d'échange qui utilisaient cette carte ne peuvent plus aboutir
        for (const exchange of exchanges) {
            if (exchange.status === 'pending'
                && [...exchange.offer, ...exchange.request].some(card => card.id === instance.id)) {
                exchange.status = 'cancelled';
                exchange.respondedAt = now;
                exchange.cancelReason = 'CARD_NOT_AVAILABLE';
            }
        }

        const transaction = {
            id: crypto.randomUUID(),
            type: 'sale',
            sellerId: playerId,
            cardInstanceId: instance.id,
            card: instance.card,
            price: value,
            createdAt: now,
        };
        transactions.push(transaction);

        await commitTogether([
            collectionsRepository.stageAll(collections),
            stageUsers(users),
            transactionsRepository.stageAll(transactions),
            exchangesRepository.stageAll(exchanges),
        ]);

        return { transaction, credits: user.credits };
    });
}
