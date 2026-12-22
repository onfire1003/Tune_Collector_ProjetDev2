/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   history.service.js
author              :   Equipe Tune Collector
creation date       :   22.12.2026
modification date   :   22.12.2026
-----------------------------------------------------------------------------------------------------------------------
Historique des transactions du joueur (V2-06), lu dans transactions.json. Lecture seule.
*/
import * as transactionsRepository from '../repositories/transactions.repository.js';
import { readUsers } from '../repositories/users.repository.js';

/** Vue d'une transaction pour un joueur : ce qu'il a donné, reçu, et le solde de crédits. */
function toEntry(transaction, playerId, nameOf) {
    const base = { id: transaction.id, type: transaction.type, createdAt: transaction.createdAt };

    if (transaction.type === 'sale' && transaction.sellerId === playerId) {
        return { ...base, label: 'Vente rapide', given: [transaction.card], received: [], credits: transaction.price };
    }

    if (transaction.type === 'auction') {
        if (transaction.sellerId === playerId) {
            return {
                ...base, label: 'Vente aux enchères', otherPlayer: nameOf(transaction.buyerId),
                given: [transaction.card], received: [], credits: transaction.price,
            };
        }
        if (transaction.buyerId === playerId) {
            return {
                ...base, label: 'Achat aux enchères', otherPlayer: nameOf(transaction.sellerId),
                given: [], received: [transaction.card], credits: -transaction.price,
            };
        }
    }

    if (transaction.type === 'exchange') {
        const isProposer = transaction.proposerId === playerId;
        if (isProposer || transaction.receiverId === playerId) {
            const offerCoins = transaction.offerCoins ?? 0;
            const requestCoins = transaction.requestCoins ?? 0;
            return {
                ...base,
                label: 'Échange',
                otherPlayer: nameOf(isProposer ? transaction.receiverId : transaction.proposerId),
                given: (isProposer ? transaction.offer : transaction.request) ?? [],
                received: (isProposer ? transaction.request : transaction.offer) ?? [],
                credits: isProposer ? requestCoins - offerCoins : offerCoins - requestCoins,
            };
        }
    }

    return null;
}

export async function getPlayerHistory(playerId) {
    const [transactions, users] = await Promise.all([transactionsRepository.getAll(), readUsers()]);
    const names = new Map(users.map(user => [user.id, user.username]));
    const nameOf = (id) => names.get(id) ?? 'Joueur inconnu';

    const entries = transactions
        .map(transaction => toEntry(transaction, playerId, nameOf))
        .filter(Boolean)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
        total: entries.length,
        creditsIn: entries.reduce((sum, e) => sum + Math.max(0, e.credits), 0),
        creditsOut: entries.reduce((sum, e) => sum + Math.max(0, -e.credits), 0),
        entries,
    };
}
