/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   collection.controller.js
author              :   Joel Cunha Faria
creation date       :   01.12.2026
modification date   :   01.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import * as collectionService from '../services/collection.service.js';

/** Retourne la collection du joueur connecté. */
export async function getMyCollection(req, res, next) {
    try {
        const collection = await collectionService.getPlayerCollection(req.user.id);
        res.status(200).json(collection);
    } catch (error) {
        next(error);
    }
}

/** Attribue une carte au joueur connecté. */
export async function addCardToMyCollection(req, res, next) {
    try {
        const { type, deezerId } = req.body ?? {};
        const cardInstance = await collectionService.grantCardToPlayer(
            req.user.id,
            type,
            deezerId
        );

        res.status(201).json(cardInstance);
    } catch (error) {
        next(error);
    }
}
