import { request } from './api.js';

// Échanges du joueur connecté (le serveur lit l'id dans la session, on n'envoie rien)
export const fetchMyExchanges = () => request('/api/exchanges/me');

// Autres joueurs avec qui on peut échanger : [{ id, username }]
export const fetchPlayers = () => request('/api/exchanges/players');

// Collection d'un autre joueur : { player, total, cards }
export const fetchPlayerCollection = (playerId) =>
    request(`/api/exchanges/players/${encodeURIComponent(playerId)}/collection`);

// On n'envoie que des identifiants de cartes : le serveur relit les cartes lui-même
export const createExchange = ({ receiverId, giveIds, receiveIds, giveCoins, receiveCoins, message }) =>
    request('/api/exchanges', {
        method: 'POST',
        body: { receiverId, giveIds, receiveIds, giveCoins, receiveCoins, message },
    });

// Réponse du destinataire à une proposition reçue
export const acceptExchange = (id) => request(`/api/exchanges/${encodeURIComponent(id)}/accept`, { method: 'POST' });
export const declineExchange = (id) => request(`/api/exchanges/${encodeURIComponent(id)}/decline`, { method: 'POST' });