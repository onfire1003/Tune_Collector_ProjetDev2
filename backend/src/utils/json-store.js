// Écriture groupée de plusieurs fichiers JSON.
// 1) tout est d'abord écrit dans des fichiers temporaires (si ça échoue, aucun vrai fichier n'est touché) ;
// 2) ensuite seulement, chaque fichier temporaire remplace le vrai (un renommage est atomique).
// Ce n'est pas une vraie transaction, mais la fenêtre de risque se réduit à quelques renommages d'affilée.
import fs from 'node:fs/promises';
import crypto from 'node:crypto';

/** Prépare l'écriture d'un fichier : renvoie { file, tmp }. Rien n'est encore remplacé. */
export async function stageJson(file, data) {
    const tmp = file instanceof URL
        ? new URL(`${file.href}.${crypto.randomUUID()}.tmp`)
        : `${file}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
    return { file, tmp };
}

// Sous Windows, un renommage peut échouer un court instant si le fichier est en cours de lecture
async function replaceFile(tmp, file) {
    for (let attempt = 0; ; attempt++) {
        try {
            await fs.rename(tmp, file);
            return;
        } catch (error) {
            if (attempt >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) {
                await fs.rm(tmp, { force: true });
                throw error;
            }
            await new Promise(resolve => setTimeout(resolve, 20 * (attempt + 1)));
        }
    }
}

/**
 * Écrit un seul fichier JSON sans jamais laisser un fichier à moitié écrit :
 * une lecture en même temps voit l'ancien contenu ou le nouveau, jamais un mélange.
 */
export async function writeJsonAtomic(file, data) {
    const { tmp } = await stageJson(file, data);
    await replaceFile(tmp, file);
}

/** Remplace tous les fichiers préparés ; en cas d'échec de la préparation, supprime les temporaires. */
export async function commitTogether(stagePromises) {
    const settled = await Promise.allSettled(stagePromises);
    const staged = settled.filter(r => r.status === 'fulfilled').map(r => r.value);
    const failed = settled.find(r => r.status === 'rejected');

    if (failed) {
        await Promise.all(staged.map(({ tmp }) => fs.rm(tmp, { force: true })));
        throw failed.reason;
    }

    for (const { file, tmp } of staged) {
        await replaceFile(tmp, file);
    }
}