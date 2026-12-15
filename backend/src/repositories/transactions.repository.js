import fs from 'node:fs/promises';
import { stageJson } from '../utils/json-store.js';

const FILE = new URL('../../data/transactions.json', import.meta.url);

// lit tout l'historique (le withLock c'est le service qui le prend)
export async function getAll() {
    try {
        const raw = await fs.readFile(FILE, 'utf8');
        const transactions = JSON.parse(raw);

        if (!Array.isArray(transactions)) {
            throw new Error('Le fichier transactions.json doit contenir un tableau.');
        }

        return transactions;
    } catch (error) {
        // pas de fichier = pas encore d'historique
        if (error.code === 'ENOENT') {
            await fs.writeFile(FILE, '[]', 'utf8');
            return [];
        }

        throw error;
    }
}

// réécrit tout le fichier
export async function saveAll(transactions) {
    await fs.writeFile(FILE, JSON.stringify(transactions, null, 2), 'utf8');
}

// prépare l'écriture sans remplacer le fichier (voir utils/json-store.js)
export const stageAll = (transactions) => stageJson(FILE, transactions);