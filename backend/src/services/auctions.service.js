import crypto from 'node:crypto';
import { withLock } from '../utils/json-lock.js';
import * as auctionsRepository from '../repositories/auctions.repository.js';
import * as collectionsRepository from '../repositories/collections.repository.js';
import * as transactionsRepository from '../repositories/transactions.repository.js';
import { readUsers, stageUsers } from '../repositories/users.repository.js';
import { commitTogether } from '../utils/json-store.js';

// durées possibles d'une enchère, en heures
export const DURATIONS_HOURS = [1, 12, 24, 72];

// erreur avec un code http, comme dans les autres services
function auctionError(message, statusCode, code) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

// met une carte de la collection du joueur aux enchères (MVP-26)
export function createAuction(sellerId, cardInstanceId, startPrice, durationHours) {
    if (!Number.isSafeInteger(startPrice) || startPrice <= 0) {
        throw auctionError('Prix de départ invalide.', 400, 'INVALID_START_PRICE');
    }

    if (!DURATIONS_HOURS.includes(durationHours)) {
        throw auctionError('Durée invalide.', 400, 'INVALID_DURATION');
    }

    // tout dans un seul verrou, sinon deux requêtes pourraient vendre la même carte
    return withLock(async () => {
        const collections = await collectionsRepository.getAll();
        const instance = collections.find(entry => entry.id === cardInstanceId);

        // la carte doit exister et être à lui
        if (!instance || instance.playerId !== sellerId) {
            throw auctionError('Carte introuvable dans ta collection.', 404, 'CARD_NOT_OWNED');
        }

        // déjà aux enchères (ou bloquée par autre chose)
        if (instance.locked) {
            throw auctionError('Cette carte est déjà en vente ou en échange.', 409, 'CARD_LOCKED');
        }

        const now = new Date();
        const auction = {
            id: crypto.randomUUID(),
            sellerId,
            cardInstanceId,
            card: instance.card,
            startPrice,
            currentPrice: startPrice,
            highestBidderId: null,
            bids: [],
            createdAt: now.toISOString(),
            endsAt: new Date(now.getTime() + durationHours * 60 * 60 * 1000).toISOString(),
            status: 'active'
        };

        // on bloque la carte pour que la vente rapide et les échanges la voient
        instance.locked = { type: 'auction', id: auction.id };

        const auctions = await auctionsRepository.getAll();
        auctions.push(auction);

        // les deux fichiers sont remplacés ensemble (voir utils/json-store.js)
        await commitTogether([
            collectionsRepository.stageAll(collections),
            auctionsRepository.stageAll(auctions)
        ]);

        return auction;
    });
}

// terminée si clôturée ou si la date est passée (même si la clôture a pas encore tourné)
function isEnded(auction, now = Date.now()) {
    return auction.status !== 'active' || new Date(auction.endsAt).getTime() <= now;
}

// ajoute les pseudos et ended pour le front, sans toucher au fichier
function withDetails(auction, usernames) {
    return {
        ...auction,
        sellerName: usernames.get(auction.sellerId) ?? 'Joueur inconnu',
        highestBidderName: auction.highestBidderId ? usernames.get(auction.highestBidderId) ?? 'Joueur inconnu' : null,
        bids: auction.bids.map(bid => ({ ...bid, playerName: usernames.get(bid.playerId) ?? 'Joueur inconnu' })),
        ended: isEnded(auction)
    };
}

// id -> pseudo, pour pas relire users.json pour chaque enchère
async function getUsernames() {
    const users = await readUsers();
    return new Map(users.map(user => [user.id, user.username]));
}

// toutes les enchères, les actives d'abord puis celles qui finissent le plus tôt (MVP-27)
export async function listAuctions() {
    await closeEndedAuctions();

    const [auctions, usernames] = await Promise.all([auctionsRepository.getAll(), getUsernames()]);

    return auctions
        .map(auction => withDetails(auction, usernames))
        .sort((a, b) => a.ended - b.ended || new Date(a.endsAt) - new Date(b.endsAt));
}

// une seule enchère avec ses offres
export async function getAuction(id) {
    await closeEndedAuctions();

    const [auction, usernames] = await Promise.all([auctionsRepository.getById(id), getUsernames()]);

    if (!auction) {
        throw auctionError('Enchère introuvable.', 404, 'AUCTION_NOT_FOUND');
    }

    return withDetails(auction, usernames);
}

// enchérir avec ses crédits (MVP-28)
// les crédits sont pris direct et rendus à celui qui se fait dépasser, comme ça pas de double dépense
export function placeBid(playerId, auctionId, amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw auctionError('Montant invalide.', 400, 'INVALID_AMOUNT');
    }

    // users + auctions dans le même verrou (pas de spendCredits ici, il prend déjà le verrou)
    return withLock(async () => {
        const [auctions, users] = await Promise.all([auctionsRepository.getAll(), readUsers()]);
        const auction = auctions.find(entry => entry.id === auctionId);

        if (!auction) {
            throw auctionError('Enchère introuvable.', 404, 'AUCTION_NOT_FOUND');
        }

        if (isEnded(auction)) {
            throw auctionError('Cette enchère est terminée.', 409, 'AUCTION_ENDED');
        }

        if (auction.sellerId === playerId) {
            throw auctionError('Tu peux pas enchérir sur ta propre carte.', 403, 'OWN_AUCTION');
        }

        if (auction.highestBidderId === playerId) {
            throw auctionError('Tu as déjà la meilleure offre.', 409, 'ALREADY_HIGHEST');
        }

        if (amount <= auction.currentPrice) {
            throw auctionError('L\'offre doit être plus haute que le prix actuel.', 400, 'BID_TOO_LOW');
        }

        const bidder = users.find(user => user.id === playerId);

        if (!bidder) {
            throw auctionError('Joueur introuvable.', 404, 'USER_NOT_FOUND');
        }

        if (!Number.isSafeInteger(bidder.credits) || bidder.credits < amount) {
            throw auctionError('Crédits insuffisants.', 409, 'INSUFFICIENT_CREDITS');
        }

        // on rend ses crédits à l'ancien meilleur enchérisseur
        if (auction.highestBidderId) {
            const previous = users.find(user => user.id === auction.highestBidderId);
            if (previous) previous.credits += auction.currentPrice;
        }

        // et on bloque ceux du nouveau
        bidder.credits -= amount;

        auction.currentPrice = amount;
        auction.highestBidderId = playerId;
        auction.bids.push({ playerId, amount, createdAt: new Date().toISOString() });

        await commitTogether([stageUsers(users), auctionsRepository.stageAll(auctions)]);

        return { auction: withDetails(auction, await getUsernames()), credits: bidder.credits };
    });
}

// clôture les enchères dont la date est passée (MVP-29)
// tourne toutes les minutes (server.js) et avant chaque lecture
export function closeEndedAuctions() {
    return withLock(async () => {
        const auctions = await auctionsRepository.getAll();
        const now = Date.now();
        const toClose = auctions.filter(auction => auction.status === 'active' && isEnded(auction, now));

        // rien à faire, on touche à aucun fichier
        if (toClose.length === 0) return [];

        const [collections, users, transactions] = await Promise.all([
            collectionsRepository.getAll(),
            readUsers(),
            transactionsRepository.getAll()
        ]);
        const closedAt = new Date(now).toISOString();

        for (const auction of toClose) {
            const instance = collections.find(entry => entry.id === auction.cardInstanceId);
            const winnerId = auction.highestBidderId;

            if (instance) {
                // la carte va au gagnant, sinon elle reste au vendeur
                if (winnerId) instance.playerId = winnerId;
                delete instance.locked;
            }

            if (winnerId) {
                // le gagnant a déjà payé en enchérissant, reste à payer le vendeur
                const seller = users.find(user => user.id === auction.sellerId);
                if (seller) seller.credits += auction.currentPrice;

                transactions.push({
                    id: crypto.randomUUID(),
                    type: 'auction',
                    auctionId: auction.id,
                    sellerId: auction.sellerId,
                    buyerId: winnerId,
                    cardInstanceId: auction.cardInstanceId,
                    card: auction.card,
                    price: auction.currentPrice,
                    createdAt: closedAt
                });
            }

            auction.status = 'terminee';
            auction.winnerId = winnerId ?? null;
            auction.closedAt = closedAt;
        }

        await commitTogether([
            collectionsRepository.stageAll(collections),
            stageUsers(users),
            transactionsRepository.stageAll(transactions),
            auctionsRepository.stageAll(auctions)
        ]);

        return toClose;
    });
}
