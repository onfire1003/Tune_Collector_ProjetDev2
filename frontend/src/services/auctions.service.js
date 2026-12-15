import { request } from './api.js';

// toutes les enchères (actives d'abord)
export const fetchAuctions = () => request('/api/auctions');

// une enchère avec l'historique des mises
export const fetchAuction = (id) => request(`/api/auctions/${encodeURIComponent(id)}`);

// mettre un exemplaire de sa collection aux enchères
export const createAuction = (cardInstanceId, startPrice, durationHours) =>
  request('/api/auctions', { method: 'POST', body: { cardInstanceId, startPrice, durationHours } });

// enchérir, renvoie { auction, credits }
export const placeBid = (id, amount) =>
  request(`/api/auctions/${encodeURIComponent(id)}/bids`, { method: 'POST', body: { amount } });

// les exemplaires qu'on peut mettre en vente (pas déjà bloqués), doublons regroupés
export async function fetchSellableCards() {
  const res = await request('/api/collections/me');
  if (!res.ok) return res;

  const groups = new Map();
  for (const instance of res.data.cards ?? []) {
    if (instance.locked || !instance.card) continue;
    const key = `${instance.card.type}-${instance.card.deezerId}`;
    if (!groups.has(key)) groups.set(key, { card: instance.card, instanceIds: [] });
    groups.get(key).instanceIds.push(instance.id);
  }

  return { ok: true, status: res.status, data: [...groups.values()] };
}
