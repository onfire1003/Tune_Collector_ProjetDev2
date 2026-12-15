/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   pack-regeneration.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   15.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/

// Un paquet gratuit toutes les 10 minutes, jusqu'à MAX_FREE_PACKS
export const MAX_FREE_PACKS = 10;
export const PACK_INTERVAL_MS = 10 * 60 * 1000;

/**
 * Ajoute à user les paquets gagnés depuis user.lastPackAt (début du minuteur en cours).
 * Modifie user et renvoie true s'il a changé.
 */
export function regeneratePacks(user, now = Date.now()) {
    const packs = Number.isSafeInteger(user.packs) ? user.packs : 0;

    if (packs >= MAX_FREE_PACKS) {
        return false; // stock plein : pas de minuteur
    }

    const last = Date.parse(user.lastPackAt);
    if (Number.isNaN(last)) {
        // Ancien compte sans date : le minuteur démarre maintenant
        user.packs = packs;
        user.lastPackAt = new Date(now).toISOString();
        return true;
    }

    const gained = Math.floor((now - last) / PACK_INTERVAL_MS);
    if (gained <= 0) {
        return false;
    }

    user.packs = Math.min(MAX_FREE_PACKS, packs + gained);
    // On garde le temps déjà écoulé vers le paquet suivant
    user.lastPackAt = new Date(user.packs >= MAX_FREE_PACKS ? now : last + gained * PACK_INTERVAL_MS).toISOString();
    return true;
}

/** Retire un paquet gratuit (à appeler après regeneratePacks, avec user.packs > 0). */
export function consumePack(user, now = Date.now()) {
    // Le stock était plein : le minuteur démarre maintenant
    if (user.packs >= MAX_FREE_PACKS) {
        user.lastPackAt = new Date(now).toISOString();
    }
    user.packs -= 1;
}

/** Millisecondes avant le prochain paquet gratuit, null si le stock est plein. */
export function msUntilNextPack(user, now = Date.now()) {
    if ((user.packs ?? 0) >= MAX_FREE_PACKS) {
        return null;
    }

    const last = Date.parse(user.lastPackAt);
    return Number.isNaN(last) ? PACK_INTERVAL_MS : Math.max(0, last + PACK_INTERVAL_MS - now);
}
