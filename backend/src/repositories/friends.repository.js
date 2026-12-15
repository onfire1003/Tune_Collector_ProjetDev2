/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   friends.repository.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   15.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import fs from 'node:fs/promises';

const FILE = new URL('../../data/friends.json', import.meta.url);

/**
 * Liens d'amitié : { id, fromId, toId, status: 'pending' | 'accepted', createdAt, acceptedAt }.
 * fromId est le joueur qui a envoyé la demande.
 */
export async function readFriends() {
    try {
        const friends = JSON.parse(await fs.readFile(FILE, 'utf8'));

        if (!Array.isArray(friends)) {
            throw new Error('Le fichier friends.json doit contenir un tableau.');
        }

        return friends;
    } catch (error) {
        if (error.code === 'ENOENT') {
            await fs.writeFile(FILE, '[]', 'utf8');
            return [];
        }

        throw error;
    }
}

/** À appeler dans withLock, après readFriends. */
export async function saveFriends(friends) {
    await fs.writeFile(FILE, JSON.stringify(friends, null, 2), 'utf8');
}
