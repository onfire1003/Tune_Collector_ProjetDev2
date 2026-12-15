// petits formats partagés par les pages du marché

export const formatPrice = (value) => Number(value ?? 0).toLocaleString('fr-FR');

// "dans 2 h 14 min", "dans 3 j 4 h", "terminée"
export function formatTimeLeft(endsAt, now = Date.now()) {
  const ms = new Date(endsAt).getTime() - now;
  if (ms <= 0) return 'terminée';

  const minutes = Math.ceil(ms / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  if (days > 0) return `dans ${days} j ${hours} h`;
  if (hours > 0) return `dans ${hours} h ${mins} min`;
  return `dans ${mins} min`;
}

// "04 nov., 10:42"
export const formatDate = (iso) =>
  new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
