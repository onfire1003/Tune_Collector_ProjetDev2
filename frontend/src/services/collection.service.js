import { request } from './api.js';

// Collection du joueur connecté (le serveur lit l'id dans la session, on n'envoie rien)
export const fetchMyCollection = () => request('/api/collections/me');

// Détail d'une carte du joueur connecté (id = id de l'instance, pas l'id Deezer)
export const fetchMyCard = (instanceId) => request(`/api/collections/me/cards/${encodeURIComponent(instanceId)}`);

// Détail public d'un exemplaire (le mien ou celui d'un autre joueur) avec son propriétaire
export const fetchCard = (instanceId) => request(`/api/collections/cards/${encodeURIComponent(instanceId)}`);
