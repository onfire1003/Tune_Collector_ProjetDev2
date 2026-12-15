import * as exchangesService from '../services/exchanges.service.js';

/** Retourne les échanges du joueur connecté. */
export async function getMyExchanges(req, res, next) {
    try {
        const exchanges = await exchangesService.getPlayerExchanges(req.user.id);
        res.status(200).json(exchanges);
    } catch (error) {
        next(error);
    }
}

/** Liste des autres joueurs avec qui échanger. */
export async function getPlayers(req, res, next) {
    try {
        res.status(200).json(await exchangesService.listOtherPlayers(req.user.id));
    } catch (error) {
        next(error);
    }
}

/** Collection d'un autre joueur. */
export async function getPlayerCollection(req, res, next) {
    try {
        res.status(200).json(await exchangesService.getOtherPlayerCollection(req.params.playerId));
    } catch (error) {
        next(error);
    }
}

/** Propose un échange au nom du joueur connecté. */
export async function createExchange(req, res, next) {
    try {
        const exchange = await exchangesService.createExchange(req.user.id, req.body ?? {});
        res.status(201).json(exchange);
    } catch (error) {
        next(error);
    }
}

/** Accepte une proposition reçue par le joueur connecté. */
export async function acceptExchange(req, res, next) {
    try {
        res.status(200).json(await exchangesService.acceptExchange(req.user.id, req.params.id));
    } catch (error) {
        next(error);
    }
}

/** Refuse une proposition reçue par le joueur connecté. */
export async function declineExchange(req, res, next) {
    try {
        res.status(200).json(await exchangesService.declineExchange(req.user.id, req.params.id));
    } catch (error) {
        next(error);
    }
}