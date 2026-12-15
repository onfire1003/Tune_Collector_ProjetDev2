import { request } from './api.js';

// Paquets gratuits restants, crédits et prix d'un paquet
export const fetchMyPacks = () => request('/api/packs/me');

// Ouvre un paquet : renvoie les cartes obtenues et le nouveau solde
export const openMyPack = () => request('/api/packs/me/open', { method: 'POST' });
