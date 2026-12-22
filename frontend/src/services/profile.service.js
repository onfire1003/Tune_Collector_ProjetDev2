import { request } from './api.js';

// Mon profil : { id, username, createdAt, credits, stats, showcase, maxShowcase }
export const fetchProfile = () => request('/api/profile/me');

// Remplace ma vitrine par ces exemplaires (ids d'instances, 6 au maximum)
export const updateShowcase = (cardIds) =>
    request('/api/profile/me/showcase', { method: 'PUT', body: { cardIds } });
