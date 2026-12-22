import { stageJson, writeJsonAtomic } from '../utils/json-store.js';
import { readJsonArray } from '../utils/json-file.js';

const FILE = new URL('../../data/transactions.json', import.meta.url);

// lit tout l'historique (le withLock c'est le service qui le prend)
export function getAll() {
    return readJsonArray(FILE);
}

// réécrit tout le fichier
export async function saveAll(transactions) {
    await writeJsonAtomic(FILE, transactions);
}

// prépare l'écriture sans remplacer le fichier (voir utils/json-store.js)
export const stageAll = (transactions) => stageJson(FILE, transactions);
