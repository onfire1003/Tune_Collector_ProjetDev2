import { getBalance } from '../services/credits.service.js';

export async function getMyCredits(req, res) {
    const credits = await getBalance(req.user.id); // req.user vient du cookie, pas du client
    res.set('Cache-Control', 'no-store');
    res.json({ credits });
}
