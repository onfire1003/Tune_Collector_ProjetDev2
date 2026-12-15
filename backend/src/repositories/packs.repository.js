/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   packs.repository.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   15.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import fs from 'node:fs/promises';
import { withLock } from '../utils/json-lock.js';

const FILE = new URL('../../data/packs.json', import.meta.url);

async function readPacks() {
    try {
        const packs = JSON.parse(await fs.readFile(FILE, 'utf8'));

        if (!Array.isArray(packs)) {
            throw new Error('Le fichier packs.json doit contenir un tableau.');
        }

        return packs;
    } catch (error) {
        if (error.code === 'ENOENT') {
            await fs.writeFile(FILE, '[]', 'utf8');
            return [];
        }

        throw error;
    }
}

/** Historique : enregistre un paquet ouvert. */
export function add(pack) {
    return withLock(async () => {
        const packs = await readPacks();
        packs.push(pack);
        await fs.writeFile(FILE, JSON.stringify(packs, null, 2), 'utf8');
        return pack;
    });
}
