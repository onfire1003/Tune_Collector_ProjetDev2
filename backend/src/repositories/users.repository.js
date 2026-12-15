import fs from 'node:fs/promises';
import { stageJson } from '../utils/json-store.js';

const FILE = new URL('../../data/users.json', import.meta.url);

export async function readUsers() {
    return JSON.parse(await fs.readFile(FILE, 'utf8'));
}

export async function saveUsers(users) {
    await fs.writeFile(FILE, JSON.stringify(users, null, 2));
}

// prépare l'écriture sans remplacer le fichier (voir utils/json-store.js)
export const stageUsers = (users) => stageJson(FILE, users);