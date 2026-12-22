import { request } from './api.js';

const enc = encodeURIComponent;

// Tous les joueurs : [{ id, username, totalCards, score, isMe, ... }]
export const fetchPlayers = () => request('/api/players');

// Classement : { criteria, updatedAt, players: [{ rank, username, score, ... }] }
export const fetchLeaderboard = () => request('/api/players/leaderboard');

// Profil public : { id, username, createdAt, stats, showcase } (jamais les crédits)
export const fetchPlayer = (id) => request(`/api/players/${enc(id)}`);

// Collection d'un joueur : { player, total, cards } (cards[].inShowcase)
export const fetchPlayerCollection = (id) => request(`/api/players/${enc(id)}/collection`);
