import { stageJson, writeJsonAtomic } from '../utils/json-store.js';
import { readJsonArray } from '../utils/json-file.js';

const FILE = new URL('../../data/users.json', import.meta.url);

export function readUsers() {
    return readJsonArray(FILE);
}

export async function saveUsers(users) {
    await writeJsonAtomic(FILE, users);
}

// prépare l'écriture sans remplacer le fichier (voir utils/json-store.js)
export const stageUsers = (users) => stageJson(FILE, users);
