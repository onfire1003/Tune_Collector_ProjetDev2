import { stageJson, writeJsonAtomic } from '../utils/json-store.js';
import { readJsonArray } from '../utils/json-file.js';

const FILE = new URL('../../data/auctions.json', import.meta.url);

// lit toutes les enchères (le withLock c'est le service qui le prend, pas ici)
export function getAll() {
    return readJsonArray(FILE);
}

// réécrit tout le fichier
export async function saveAll(auctions) {
    await writeJsonAtomic(FILE, auctions);
}

// prépare l'écriture sans remplacer le fichier (voir utils/json-store.js)
export const stageAll = (auctions) => stageJson(FILE, auctions);

// une enchère par son id, null si elle existe pas
export async function getById(id) {
    const auctions = await getAll();
    return auctions.find(auction => auction.id === id) ?? null;
}
