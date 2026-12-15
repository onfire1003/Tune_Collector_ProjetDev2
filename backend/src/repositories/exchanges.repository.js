import fs from 'node:fs/promises';
import { stageJson } from '../utils/json-store.js';
import { withLock } from '../utils/json-lock.js';

const FILE = new URL('../../data/exchanges.json', import.meta.url);

async function readExchanges() {
    try {
        const raw = await fs.readFile(FILE, 'utf8');
        const exchanges = JSON.parse(raw);

        if (!Array.isArray(exchanges)) {
            throw new Error('Le fichier exchanges.json doit contenir un tableau.');
        }

        return exchanges;
    } catch (error) {
        if (error.code === 'ENOENT') {
            await fs.writeFile(FILE, '[]', 'utf8');
            return [];
        }

        throw error;
    }
}

async function saveExchanges(exchanges) {
    await fs.writeFile(FILE, JSON.stringify(exchanges, null, 2), 'utf8');
}

// prépare l'écriture sans remplacer le fichier (voir utils/json-store.js)
export const stageAll = (exchanges) => stageJson(FILE, exchanges);

// pour les services qui doivent tout lire/écrire dans un seul verrou (le withLock c'est le service qui le prend)
export { readExchanges as getAll, saveExchanges as saveAll };

/** Retourne les échanges dont le joueur est l'auteur ou le destinataire. */
export async function getByPlayerId(playerId) {
    const exchanges = await readExchanges();
    return exchanges.filter(
        exchange => exchange.proposerId === playerId || exchange.receiverId === playerId
    );
}

/** Retourne tous les échanges en attente (utile pour savoir quelles cartes sont déjà engagées). */
export async function getPending() {
    const exchanges = await readExchanges();
    return exchanges.filter(exchange => exchange.status === 'pending');
}

/**
 * Enregistre un échange. `build` reçoit les échanges en attente et renvoie l'échange à ajouter :
 * la vérification et l'ajout se font dans le même verrou, pour éviter qu'une carte soit
 * engagée deux fois par deux requêtes simultanées.
 */
export function addWith(build) {
    return withLock(async () => {
        const exchanges = await readExchanges();
        const exchange = await build(exchanges.filter(e => e.status === 'pending'));
        exchanges.push(exchange);
        await saveExchanges(exchanges);
        return exchange;
    });
}