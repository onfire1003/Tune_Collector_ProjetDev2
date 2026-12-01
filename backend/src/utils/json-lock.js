// Sécurise les modifications des fichiers JSON en exécutant les opérations les unes après les autres.

let tail = Promise.resolve();

export function withLock(task) {
    const result = tail.then(task);
    tail = result.catch(() => {}); // une erreur ne doit pas bloquer la file
    return result;
}
