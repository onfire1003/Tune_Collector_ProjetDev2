import * as auctionsService from '../services/auctions.service.js';

// met une carte aux enchères, le vendeur c'est toujours le joueur connecté
export async function createAuction(req, res, next) {
    try {
        const { cardInstanceId, startPrice, durationHours } = req.body ?? {};

        const auction = await auctionsService.createAuction(
            req.user.id,
            cardInstanceId,
            startPrice,
            durationHours
        );

        res.status(201).json(auction);
    } catch (error) {
        next(error);
    }
}

// liste des enchères
export async function listAuctions(req, res, next) {
    try {
        res.status(200).json(await auctionsService.listAuctions());
    } catch (error) {
        next(error);
    }
}

// détail d'une enchère
export async function getAuction(req, res, next) {
    try {
        res.status(200).json(await auctionsService.getAuction(req.params.id));
    } catch (error) {
        next(error);
    }
}

// enchérir, l'enchérisseur c'est toujours le joueur connecté
export async function placeBid(req, res, next) {
    try {
        const { amount } = req.body ?? {};
        res.status(201).json(await auctionsService.placeBid(req.user.id, req.params.id, amount));
    } catch (error) {
        next(error);
    }
}
