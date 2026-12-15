import crypto from 'node:crypto';
import * as exchangesRepository from '../repositories/exchanges.repository.js';
import * as collectionsRepository from '../repositories/collections.repository.js';
import { readUsers } from '../repositories/users.repository.js';

const MAX_CARDS_PER_SIDE = 6;
const MAX_MESSAGE_LENGTH = 200;
const MAX_COINS = 1_000_000_000;

function exchangeError(message, statusCode, code) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

/** Liste des autres joueurs (id + pseudo uniquement, jamais de données sensibles). */
export async function listOtherPlayers(playerId) {
    const users = await readUsers();
    return users
        .filter(user => user.id !== playerId)
        .map(user => ({ id: user.id, username: user.username }))
        .sort((a, b) => a.username.localeCompare(b.username));
}

/** Collection d'un autre joueur, pour choisir les cartes à lui demander. */
export async function getOtherPlayerCollection(playerId) {
    const users = await readUsers();
    const user = users.find(u => u.id === playerId);
    if (!user) {
        throw exchangeError('Joueur introuvable.', 404, 'PLAYER_NOT_FOUND');
    }

    const cards = await collectionsRepository.getByPlayerId(playerId);
    return { player: { id: user.id, username: user.username }, total: cards.length, cards };
}

function parseIds(value) {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value)) {
        throw exchangeError('Sélection de cartes invalide.', 400, 'INVALID_SELECTION');
    }
    if (value.length > MAX_CARDS_PER_SIDE) {
        throw exchangeError(`Maximum ${MAX_CARDS_PER_SIDE} cartes par côté.`, 400, 'TOO_MANY_CARDS');
    }
    if (value.some(id => typeof id !== 'string') || new Set(value).size !== value.length) {
        throw exchangeError('Sélection de cartes invalide.', 400, 'INVALID_SELECTION');
    }
    return value;
}

/** Montant de pièces : entier >= 0 (0 = aucune pièce échangée de ce côté). */
function parseCoins(value, label) {
    const amount = value ?? 0;
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > MAX_COINS) {
        throw exchangeError(`Montant de pièces invalide (${label}).`, 400, 'INVALID_COINS');
    }
    return amount;
}

/** Cherche chaque id dans les cartes du joueur ; refuse si l'une n'est pas à lui. */
function pickOwned(ids, ownedCards, message) {
    const byId = new Map(ownedCards.map(instance => [instance.id, instance]));
    return ids.map(id => {
        const instance = byId.get(id);
        if (!instance) throw exchangeError(message, 400, 'CARD_NOT_OWNED');
        return instance;
    });
}

/**
 * Crée une proposition d'échange. Le client n'envoie que des identifiants :
 * les cartes sont relues côté serveur, donc impossible d'en inventer.
 */
export async function createExchange(proposerId, { receiverId, giveIds, receiveIds, giveCoins, receiveCoins, message }) {
    if (typeof receiverId !== 'string' || receiverId === proposerId) {
        throw exchangeError('Destinataire invalide.', 400, 'INVALID_RECEIVER');
    }

    const users = await readUsers();
    if (!users.some(user => user.id === receiverId)) {
        throw exchangeError('Joueur introuvable.', 404, 'PLAYER_NOT_FOUND');
    }

    const giveList = parseIds(giveIds);
    const receiveList = parseIds(receiveIds);
    const offerCoins = parseCoins(giveCoins, 'tu donnes');
    const requestCoins = parseCoins(receiveCoins, 'tu reçois');

    // Tu donnes toujours quelque chose (cartes et/ou pièces).
    // Le côté « Tu reçois » peut être vide : c'est un cadeau. Il peut aussi ne contenir que des pièces.
    if (giveList.length === 0 && offerCoins === 0) {
        throw exchangeError('Ajoute au moins une carte ou des pièces dans « Tu donnes ».', 400, 'EMPTY_SELECTION');
    }

    const proposer = users.find(user => user.id === proposerId);
    const receiver = users.find(user => user.id === receiverId);
    if (offerCoins > (proposer?.credits ?? 0)) {
        throw exchangeError("Tu n'as pas assez de pièces.", 409, 'INSUFFICIENT_CREDITS');
    }
    if (requestCoins > (receiver?.credits ?? 0)) {
        throw exchangeError("Ce joueur n'a pas assez de pièces.", 409, 'INSUFFICIENT_CREDITS');
    }

    const cleanMessage = typeof message === 'string' ? message.trim().slice(0, MAX_MESSAGE_LENGTH) : '';

    const [mine, theirs] = await Promise.all([
        collectionsRepository.getByPlayerId(proposerId),
        collectionsRepository.getByPlayerId(receiverId),
    ]);
    const offer = pickOwned(giveList, mine, "Une des cartes que tu donnes n'est pas dans ta collection.");
    const request = pickOwned(receiveList, theirs, "Une des cartes demandées n'est plus dans sa collection.");

    return exchangesRepository.addWith(async (pending) => {
        const engaged = new Set(pending.flatMap(e => [...e.offer, ...e.request].map(c => c.id)));
        if ([...offer, ...request].some(instance => engaged.has(instance.id))) {
            throw exchangeError('Une de ces cartes est déjà dans un échange en attente.', 409, 'CARD_ALREADY_ENGAGED');
        }

        // Les pièces déjà promises dans tes autres échanges en attente ne sont plus disponibles
        const alreadyPromised = pending
            .filter(e => e.proposerId === proposerId)
            .reduce((sum, e) => sum + (e.offerCoins ?? 0), 0);
        if (offerCoins + alreadyPromised > proposer.credits) {
            throw exchangeError('Tu as déjà promis ces pièces dans un autre échange en attente.', 409, 'INSUFFICIENT_CREDITS');
        }

        return {
            id: crypto.randomUUID(),
            proposerId,
            receiverId,
            status: 'pending',
            message: cleanMessage,
            createdAt: new Date().toISOString(),
            offer,
            request,
            offerCoins,
            requestCoins,
        };
    });
}

/**
 * Format d'un échange enregistré :
 * { id, proposerId, receiverId, status, message, createdAt, offer, request, offerCoins, requestCoins }
 *   - offer   : cartes que l'auteur donne (instances de collection)
 *   - request : cartes que l'auteur demande au destinataire
 *   - offerCoins / requestCoins : pièces données par l'auteur / demandées au destinataire
 *   - request et requestCoins peuvent être vides : l'auteur fait alors un cadeau
 *   - status  : 'pending' | 'accepted' | 'declined'
 */

/** Vue du joueur connecté : il donne toujours ce qu'il a dans sa colonne "Tu donnes". */
function toPlayerView(exchange, playerId) {
    const isProposer = exchange.proposerId === playerId;
    const otherId = isProposer ? exchange.receiverId : exchange.proposerId;

    let state = exchange.status;
    if (exchange.status === 'pending') {
        state = isProposer ? 'pending_them' : 'pending_me';
    }

    return {
        id: exchange.id,
        state,
        createdAt: exchange.createdAt,
        otherPlayerId: otherId,
        message: exchange.message ?? '',
        give: (isProposer ? exchange.offer : exchange.request) ?? [],
        receive: (isProposer ? exchange.request : exchange.offer) ?? [],
        giveCoins: (isProposer ? exchange.offerCoins : exchange.requestCoins) ?? 0,
        receiveCoins: (isProposer ? exchange.requestCoins : exchange.offerCoins) ?? 0,
    };
}

/** Retourne les échanges du joueur connecté, les plus récents en premier. */
export async function getPlayerExchanges(playerId) {
    const records = await exchangesRepository.getByPlayerId(playerId);
    const users = await readUsers();
    const usernameById = new Map(users.map(user => [user.id, user.username]));

    const exchanges = records
        .map(record => toPlayerView(record, playerId))
        .map(({ otherPlayerId, ...exchange }) => ({
            ...exchange,
            player: {
                id: otherPlayerId,
                username: usernameById.get(otherPlayerId) ?? 'Joueur inconnu',
            },
        }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
        playerId,
        total: exchanges.length,
        pendingCount: exchanges.filter(exchange => exchange.state === 'pending_me' || exchange.state === 'pending_them').length,
        exchanges,
    };
}