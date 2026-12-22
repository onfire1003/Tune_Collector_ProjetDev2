import * as marketService from '../services/market.service.js';
import * as historyService from '../services/history.service.js';

/** Valeur de vente d'un exemplaire, à afficher avant confirmation. */
export async function getQuote(req, res, next) {
    try {
        res.set('Cache-Control', 'no-store');
        res.json(await marketService.getQuote(req.user.id, req.params.instanceId));
    } catch (error) {
        next(error);
    }
}

/** Vente rapide confirmée. */
export async function quickSell(req, res, next) {
    try {
        const { cardInstanceId, expectedValue } = req.body ?? {};
        res.status(201).json(await marketService.quickSell(req.user.id, cardInstanceId, expectedValue));
    } catch (error) {
        next(error);
    }
}

/** Historique du joueur connecté (lecture seule). */
export async function getMyHistory(req, res, next) {
    try {
        res.set('Cache-Control', 'no-store');
        res.json(await historyService.getPlayerHistory(req.user.id));
    } catch (error) {
        next(error);
    }
}
