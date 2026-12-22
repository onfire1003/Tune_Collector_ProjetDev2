// Lecture protégée des fichiers de données (MVP-30).
// Un fichier absent devient un tableau vide ; un fichier abîmé (JSON invalide ou pas un tableau)
// lève une erreur claire au lieu de laisser le serveur écraser les données avec un tableau vide.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { httpError } from './http-error.js';

export async function readJsonArray(file) {
    const name = path.basename(file instanceof URL ? fileURLToPath(file) : file);
    let raw;

    try {
        raw = await fs.readFile(file, 'utf8');
    } catch (error) {
        if (error.code === 'ENOENT') {
            await fs.writeFile(file, '[]', 'utf8');
            return [];
        }
        throw error;
    }

    let data;
    try {
        data = JSON.parse(raw);
    } catch {
        console.error(`Fichier de données invalide : ${name}`);
        throw httpError(
            'Les données du jeu sont momentanément illisibles. Aucune modification n\'a été faite, réessaie plus tard.',
            500,
            'DATA_CORRUPTED'
        );
    }

    if (!Array.isArray(data)) {
        console.error(`Fichier de données invalide (tableau attendu) : ${name}`);
        throw httpError(
            'Les données du jeu sont momentanément illisibles. Aucune modification n\'a été faite, réessaie plus tard.',
            500,
            'DATA_CORRUPTED'
        );
    }

    return data;
}
