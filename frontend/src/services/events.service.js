import { request } from './api.js';

// Événements en cours et à venir
export const fetchEvents = () => request('/api/events');

// Ouvre un paquet d'événement : { cards, credits, event }
export const openEventPack = (id) => request(`/api/events/${encodeURIComponent(id)}/open`, { method: 'POST' });
