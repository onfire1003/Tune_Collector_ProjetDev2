/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   packs.repository.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   22.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import { withLock } from '../utils/json-lock.js';
import { stageJson, writeJsonAtomic } from '../utils/json-store.js';
import { readJsonArray } from '../utils/json-file.js';

const FILE = new URL('../../data/packs.json', import.meta.url);

/** Historique de tous les paquets ouverts (le withLock c'est le service qui le prend). */
export function getAll() {
    return readJsonArray(FILE);
}

// prépare l'écriture sans remplacer le fichier (voir utils/json-store.js)
export const stageAll = (packs) => stageJson(FILE, packs);

/** Historique : enregistre un paquet ouvert. */
export function add(pack) {
    return withLock(async () => {
        const packs = await getAll();
        packs.push(pack);
        await writeJsonAtomic(FILE, packs);
        return pack;
    });
}
