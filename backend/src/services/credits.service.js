import { readUsers, saveUsers } from '../repositories/users.repository.js';
import { withLock } from '../utils/json-lock.js';

function creditsError(message, statusCode, code) {
    const err = new Error(message);
    err.statusCode = statusCode;
    err.code = code;
    return err;
}


function findUser(users, userId) {
    const user = users.find((u) => u.id === userId);

    if (!user) {
        throw creditsError('Joueur introuvable.', 404, 'USER_NOT_FOUND');
    }

    if (!Number.isSafeInteger(user.credits) || user.credits < 0) {
        throw creditsError('Solde de crédits invalide.', 500, 'INVALID_BALANCE');
    }

    return user;
}


// Entier strictement positif uniquement (pas de -5, 0, 1.5, "10", NaN…)
function assertAmount(amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw creditsError('Montant invalide.', 400, 'INVALID_AMOUNT');
    }
}

export async function getBalance(userId) {
    const users = await readUsers();
    return findUser(users, userId).credits;
}

function changeBalance(userId, delta) {
    return withLock(async () => {
        const users = await readUsers();
        const user = findUser(users, userId);

        const next = user.credits + delta;

        if (!Number.isSafeInteger(next)) {
            throw creditsError('Solde de crédits invalide.', 400, 'INVALID_BALANCE');
        }

        if (next < 0) {
            throw creditsError('Crédits insuffisants.', 409, 'INSUFFICIENT_CREDITS');
        }

        user.credits = next;
        await saveUsers(users);
        return next;
    });
}

// Réservées au code serveur (paquets, marché, enchères…) : branchées sur AUCUNE route.
export function addCredits(userId, amount) {
    assertAmount(amount);
    return changeBalance(userId, amount);
}

export function spendCredits(userId, amount) {
    assertAmount(amount);
    return changeBalance(userId, -amount);
}
