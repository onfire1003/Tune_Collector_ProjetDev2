import { request } from './api.js';

// Paquets gratuits restants, crédits et prix d'un paquet
export const fetchMyPacks = () => request('/api/packs/me');

// Ouvre un paquet de la catégorie choisie ('mixed', 'track', 'album' ou 'artist')
export const openMyPack = (category = 'mixed') =>
  request('/api/packs/me/open', { method: 'POST', body: { category } });
