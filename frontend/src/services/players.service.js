import { request } from './api.js';

// Autres joueurs : { id, username, cardCount, level, favoriteArtist, relation }
// relation : 'none' | 'sent' (demande envoyée) | 'received' (demande reçue) | 'friend'
export const fetchPlayers = () => request('/api/players');

const friendUrl = (playerId) => `/api/players/${encodeURIComponent(playerId)}/friend`;

// Envoie une demande (ou accepte celle que ce joueur nous a déjà envoyée)
export const sendFriendRequest = (playerId) => request(friendUrl(playerId), { method: 'POST' });

export const acceptFriendRequest = (playerId) => request(`${friendUrl(playerId)}/accept`, { method: 'POST' });

// Retire un ami, annule une demande envoyée ou refuse une demande reçue
export const removeFriend = (playerId) => request(friendUrl(playerId), { method: 'DELETE' });
