/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   packs.controller.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   15.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import * as packsService from '../services/packs.service.js';

/** Paquets gratuits restants, crédits et prix d'un paquet. */
export async function getMyPacks(req, res, next) {
    try {
        res.set('Cache-Control', 'no-store');
        res.json(await packsService.getPackStatus(req.user.id));
    } catch (error) {
        next(error);
    }
}

/** Ouvre un paquet pour le joueur connecté. */
export async function openMyPack(req, res, next) {
    try {
        res.status(201).json(await packsService.openPack(req.user.id, req.body?.category ?? 'mixed'));
    } catch (error) {
        next(error);
    }
}
