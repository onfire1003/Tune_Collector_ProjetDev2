import { request } from './api.js';

// Collection du joueur connecté (le serveur lit l'id dans la session, on n'envoie rien)
export const fetchMyCollection = () => request('/api/collections/me');