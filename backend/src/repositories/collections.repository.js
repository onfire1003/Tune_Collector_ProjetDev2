/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   collection.repository.js
author              :   Joel Cunha Faria
creation date       :   01.12.2026
modification date   :   01.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import fs from 'node:fs/promises';
import { stageJson } from '../utils/json-store.js';
import { withLock } from '../utils/json-lock.js';

const FILE = new URL('../../data/collections.json', import.meta.url);

async function readCollections() {
    try {
        const raw = await fs.readFile(FILE, 'utf8');
        const collections = JSON.parse(raw);

        if (!Array.isArray(collections)) {
            throw new Error('Le fichier collections.json doit contenir un tableau.');
        }

        return collections;
    } catch (error) {
        if (error.code === 'ENOENT') {
            await fs.writeFile(FILE, '[]', 'utf8');
            return [];
        }

        throw error;
    }
}

async function saveCollections(collections) {
    await fs.writeFile(FILE, JSON.stringify(collections, null, 2), 'utf8');
}

// prépare l'écriture sans remplacer le fichier (voir utils/json-store.js)
export const stageAll = (collections) => stageJson(FILE, collections);

/** Retourne toutes les cartes obtenues par un joueur. */
export async function getByPlayerId(playerId) {
    const collections = await readCollections();
    return collections.filter(entry => entry.playerId === playerId);
}

/**
 * Ajoute une instance de carte à une collection.
 * Une instance est toujours ajoutée, même si le joueur possède déjà cette carte.
 */
export function add(cardInstance) {
    return withLock(async () => {
        const collections = await readCollections();
        collections.push(cardInstance);
        await saveCollections(collections);
        return cardInstance;
    });
}

// pour les services qui doivent tout lire/écrire dans un seul verrou (enchères…)
export { readCollections as getAll, saveCollections as saveAll };