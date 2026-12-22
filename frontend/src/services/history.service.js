import { request } from './api.js';

// Historique du joueur connecté : { total, creditsIn, creditsOut, entries }
export const fetchHistory = () => request('/api/history/me');
