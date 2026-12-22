/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   events.service.js
author              :   Equipe Tune Collector
creation date       :   22.12.2026
modification date   :   22.12.2026
-----------------------------------------------------------------------------------------------------------------------
Paquets d'événements spéciaux (V2-04). La distribution est contrôlée côté serveur : période,
artistes, nombre de paquets par jour et prix viennent de config/events.config.js.
*/
import crypto from 'node:crypto';
import { EVENTS } from '../config/events.config.js';
import * as collectionsRepository from '../repositories/collections.repository.js';
import * as packsRepository from '../repositories/packs.repository.js';
import { readUsers, stageUsers } from '../repositories/users.repository.js';
import { withLock } from '../utils/json-lock.js';
import { commitTogether } from '../utils/json-store.js';
import { httpError } from '../utils/http-error.js';
import { drawCards } from './packs.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export function eventStatus(event, now = Date.now()) {
    if (now < Date.parse(event.startsAt)) return 'upcoming';
    if (now >= Date.parse(event.endsAt)) return 'ended';
    return 'active';
}

/** Paquets de cet événement ouverts par le joueur ces dernières 24 h. */
function openedLastDay(packs, playerId, eventId, now) {
    return packs.filter(pack => pack.playerId === playerId && pack.eventId === eventId
        && now - Date.parse(pack.openedAt) < DAY_MS).length;
}

function publicEvent(event, packs, playerId, now) {
    const opened = openedLastDay(packs, playerId, event.id, now);
    return {
        id: event.id,
        name: event.name,
        description: event.description,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        status: eventStatus(event, now),
        artists: event.artists,
        rules: {
            cardsPerPack: event.cardsPerPack,
            freePerDay: event.freePerDay,
            price: event.price,
            maxPerDay: event.maxPerDay,
        },
        openedToday: opened,
        remainingToday: Math.max(0, event.maxPerDay - opened),
        nextPrice: opened < event.freePerDay ? 0 : event.price,
    };
}

/** Événements en cours et à venir (les terminés ne sont plus affichés). */
export async function listEvents(playerId) {
    const packs = await packsRepository.getAll();
    const now = Date.now();
    return EVENTS
        .map(event => publicEvent(event, packs, playerId, now))
        .filter(event => event.status !== 'ended')
        .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

/** Ouvre un paquet d'événement : cartes tirées d'abord, puis paiement et ajout en une seule écriture. */
export async function openEventPack(playerId, eventId) {
    const event = EVENTS.find(e => e.id === eventId);
    if (!event) throw httpError('Événement introuvable.', 404, 'EVENT_NOT_FOUND');
    if (eventStatus(event) !== 'active') {
        throw httpError('Cet événement n\'est pas en cours.', 409, 'EVENT_NOT_ACTIVE');
    }

    const cards = await drawCards(event.cardsPerPack, 'mixed', event.artists);

    return withLock(async () => {
        const [users, packs, collections] = await Promise.all([
            readUsers(), packsRepository.getAll(), collectionsRepository.getAll()
        ]);
        const now = Date.now();

        // revérifié dans le verrou : la fin de l'événement ou la limite a pu arriver entre-temps
        if (eventStatus(event, now) !== 'active') {
            throw httpError('Cet événement n\'est pas en cours.', 409, 'EVENT_NOT_ACTIVE');
        }
        const opened = openedLastDay(packs, playerId, event.id, now);
        if (opened >= event.maxPerDay) {
            throw httpError(`Limite atteinte : ${event.maxPerDay} paquets par 24 h pour cet événement.`, 409, 'EVENT_LIMIT_REACHED');
        }

        const user = users.find(u => u.id === playerId);
        if (!user) throw httpError('Joueur introuvable.', 404, 'USER_NOT_FOUND');

        const price = opened < event.freePerDay ? 0 : event.price;
        if (price > 0) {
            if (!Number.isSafeInteger(user.credits) || user.credits < price) {
                throw httpError('Crédits insuffisants.', 409, 'INSUFFICIENT_CREDITS');
            }
            user.credits -= price;
        }

        const openedAt = new Date(now).toISOString();
        const instances = cards.map(card => ({
            id: crypto.randomUUID(),
            playerId,
            card: { ...card, event: { id: event.id, name: event.name } },
            acquiredAt: openedAt,
        }));

        collections.push(...instances);
        packs.push({
            id: crypto.randomUUID(),
            playerId,
            eventId: event.id,
            paidWith: price > 0 ? 'credits' : 'event',
            price,
            cardIds: instances.map(instance => instance.id),
            openedAt,
        });

        await commitTogether([
            stageUsers(users),
            packsRepository.stageAll(packs),
            collectionsRepository.stageAll(collections),
        ]);

        return {
            cards: instances,
            credits: user.credits,
            event: publicEvent(event, packs, playerId, now),
        };
    });
}
