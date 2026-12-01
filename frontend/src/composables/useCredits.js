import { ref, readonly } from 'vue';
import * as creditsService from '../services/credits.service.js';

const credits = ref(null); // null = pas encore chargé

export async function refreshCredits() {
    try {
        const res = await creditsService.fetchCredits();
        credits.value = res.ok ? res.data.credits : null;
    } catch {
        credits.value = null;
    }
}

// À appeler à la déconnexion pour ne pas montrer le solde du joueur précédent
export function clearCredits() {
    credits.value = null;
}

export function useCredits() {
    return { credits: readonly(credits), refreshCredits };
}