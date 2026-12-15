/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   packs.service.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   15.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import crypto from 'node:crypto';
import * as deezerService from './deezer.service.js';
import * as cardsService from './cards.service.js';
import { spendCredits, addCredits } from './credits.service.js';
import * as collectionsRepository from '../repositories/collections.repository.js';
import * as packsRepository from '../repositories/packs.repository.js';
import { readUsers, saveUsers } from '../repositories/users.repository.js';
import { withLock } from '../utils/json-lock.js';
import {
    MAX_FREE_PACKS, PACK_INTERVAL_MS, regeneratePacks, consumePack, msUntilNextPack
} from './pack-regeneration.js';

export const CARDS_PER_PACK = 5;
// Prix d'un paquet quand le joueur n'a plus de paquet gratuit
export const PACK_PRICE = 100;

const CARD_TYPES = ['track', 'album', 'artist'];

// Artistes de départ pour le tirage (rap US, comme les seuils de rareté)
const ARTISTS = [
    'Drake', 'Kendrick Lamar', 'Travis Scott', 'J. Cole', 'Future', 'Lil Baby',
    'Kanye West', 'Eminem', 'Nicki Minaj', 'Cardi B', '21 Savage', 'Post Malone',
    'Lil Uzi Vert', 'A$AP Rocky', 'Tyler, The Creator', 'Playboi Carti', 'Metro Boomin',
    'Megan Thee Stallion', 'Jay-Z', 'Nas', 'Snoop Dogg', '50 Cent', 'Lil Wayne',
    'Kodak Black', 'Gunna', 'Young Thug', 'Mac Miller', 'Juice WRLD', 'Pop Smoke',
    'Doja Cat', 'Lil Nas X', 'Polo G', 'Roddy Ricch', 'DaBaby', 'Jack Harlow',
    'Don Toliver', 'Lil Durk', 'NBA YoungBoy', 'Logic', 'Wiz Khalifa', 'Kid Cudi',
    'Childish Gambino', 'Migos', 'Quavo', 'Offset', 'Denzel Curry', 'JID',
    'Baby Keem', 'Ice Spice', 'Central Cee'
];

function packError(message, statusCode, code) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

const pick = (list) => list[crypto.randomInt(list.length)];

/** Paquets gratuits (régénérés), crédits et délai avant le prochain paquet gratuit. */
export async function getPackStatus(playerId) {
    return withLock(async () => {
        const users = await readUsers();
        const user = users.find(u => u.id === playerId);

        if (!user) {
            throw packError('Joueur introuvable.', 404, 'USER_NOT_FOUND');
        }

        const now = Date.now();
        if (regeneratePacks(user, now)) {
            await saveUsers(users);
        }

        return {
            packs: user.packs ?? 0,
            maxPacks: MAX_FREE_PACKS,
            nextPackInMs: msUntilNextPack(user, now),
            packIntervalMs: PACK_INTERVAL_MS,
            credits: user.credits ?? 0,
            price: PACK_PRICE,
            cardsPerPack: CARDS_PER_PACK
        };
    });
}

/** Tire une carte Deezer au hasard (type et artiste aléatoires). */
async function drawCard() {
    const type = pick(CARD_TYPES);
    const result = await deezerService.search(type, pick(ARTISTS), 25);

    if (!result.data.length) {
        throw packError('Aucune carte trouvée sur Deezer.', 502, 'PACK_DRAW_FAILED');
    }

    // Pour un artiste, le 1er résultat est le bon ; sinon un résultat au hasard
    const item = type === 'artist' ? result.data[0] : pick(result.data);

    // getCardById complète la carte (popularité donc rareté) et la met en cache
    return cardsService.getCardById(type, item.id);
}

/** Retire un paquet gratuit, sinon PACK_PRICE crédits. */
async function payForPack(playerId) {
    const usedFreePack = await withLock(async () => {
        const users = await readUsers();
        const user = users.find(u => u.id === playerId);

        if (!user) {
            throw packError('Joueur introuvable.', 404, 'USER_NOT_FOUND');
        }

        const now = Date.now();
        const regenerated = regeneratePacks(user, now);

        if (!Number.isSafeInteger(user.packs) || user.packs <= 0) {
            if (regenerated) {
                await saveUsers(users);
            }
            return false;
        }

        consumePack(user, now);
        await saveUsers(users);
        return true;
    });

    if (usedFreePack) {
        return 'pack';
    }

    await spendCredits(playerId, PACK_PRICE); // 409 INSUFFICIENT_CREDITS si pas assez
    return 'credits';
}

/** Rend ce qui a été payé si l'ajout des cartes échoue. */
async function refund(playerId, paidWith) {
    if (paidWith === 'credits') {
        await addCredits(playerId, PACK_PRICE);
        return;
    }

    await withLock(async () => {
        const users = await readUsers();
        const user = users.find(u => u.id === playerId);
        if (user) {
            regeneratePacks(user);
            user.packs = Math.min(MAX_FREE_PACKS, (user.packs ?? 0) + 1);
            await saveUsers(users);
        }
    });
}

/**
 * Ouvre un paquet : tire les cartes, fait payer le joueur, puis les ajoute à sa collection.
 * Les cartes sont tirées AVANT le paiement : si Deezer ne répond pas, le joueur ne perd rien.
 */
export async function openPack(playerId) {
    const status = await getPackStatus(playerId);
    if (status.packs <= 0 && status.credits < PACK_PRICE) {
        throw packError('Plus de paquet disponible et crédits insuffisants.', 409, 'NO_PACK_AVAILABLE');
    }

    const cards = await Promise.all(
        Array.from({ length: CARDS_PER_PACK }, drawCard)
    );

    const paidWith = await payForPack(playerId);
    const openedAt = new Date().toISOString();

    const instances = cards.map(card => ({
        id: crypto.randomUUID(),
        playerId,
        card,
        acquiredAt: openedAt
    }));

    try {
        for (const instance of instances) {
            await collectionsRepository.add(instance);
        }

        await packsRepository.add({
            id: crypto.randomUUID(),
            playerId,
            paidWith,
            cardIds: instances.map(instance => instance.id),
            openedAt
        });
    } catch (error) {
        await refund(playerId, paidWith);
        throw error;
    }

    return {
        paidWith,
        cards: instances,
        ...(await getPackStatus(playerId))
    };
}
