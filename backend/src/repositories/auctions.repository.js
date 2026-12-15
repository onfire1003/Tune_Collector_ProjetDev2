import fs from 'node:fs/promises';

const FILE = new URL('../../data/auctions.json', import.meta.url);

// lit toutes les enchères (le withLock c'est le service qui le prend, pas ici)
export async function getAll() {
    try {
        const raw = await fs.readFile(FILE, 'utf8');
        const auctions = JSON.parse(raw);

        if (!Array.isArray(auctions)) {
            throw new Error('Le fichier auctions.json doit contenir un tableau.');
        }

        return auctions;
    } catch (error) {
        // pas de fichier = pas encore d'enchères
        if (error.code === 'ENOENT') {
            await fs.writeFile(FILE, '[]', 'utf8');
            return [];
        }

        throw error;
    }
}

// réécrit tout le fichier
export async function saveAll(auctions) {
    await fs.writeFile(FILE, JSON.stringify(auctions, null, 2), 'utf8');
}

// une enchère par son id, null si elle existe pas
export async function getById(id) {
    const auctions = await getAll();
    return auctions.find(auction => auction.id === id) ?? null;
}
