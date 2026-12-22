import { request } from './api.js';

// Valeur de vente rapide d'un exemplaire : { value, sellable, card, values }
export const fetchQuote = (instanceId) => request(`/api/market/quote/${encodeURIComponent(instanceId)}`);

// Vente rapide confirmée : { transaction, credits }
export const quickSell = (cardInstanceId, expectedValue) =>
    request('/api/market/sell', { method: 'POST', body: { cardInstanceId, expectedValue } });
