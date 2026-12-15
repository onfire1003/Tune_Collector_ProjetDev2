/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   players.controller.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   15.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import * as playersService from '../services/players.service.js';

/** Liste des autres joueurs avec leur relation avec le joueur connecté. */
export async function getPlayers(req, res, next) {
    try {
        res.set('Cache-Control', 'no-store');
        res.json({ players: await playersService.listPlayers(req.user.id) });
    } catch (error) {
        next(error);
    }
}

/** Envoie (ou accepte en retour) une demande d'ami. */
export async function addFriend(req, res, next) {
    try {
        res.status(201).json(await playersService.sendFriendRequest(req.user.id, req.params.id));
    } catch (error) {
        next(error);
    }
}

/** Accepte une demande d'ami reçue. */
export async function acceptFriend(req, res, next) {
    try {
        res.json(await playersService.acceptFriendRequest(req.user.id, req.params.id));
    } catch (error) {
        next(error);
    }
}

/** Retire un ami, annule ou refuse une demande. */
export async function deleteFriend(req, res, next) {
    try {
        res.json(await playersService.removeFriend(req.user.id, req.params.id));
    } catch (error) {
        next(error);
    }
}
