import * as eventsService from '../services/events.service.js';

export async function listEvents(req, res, next) {
    try {
        res.set('Cache-Control', 'no-store');
        res.json(await eventsService.listEvents(req.user.id));
    } catch (error) {
        next(error);
    }
}

export async function openEventPack(req, res, next) {
    try {
        res.status(201).json(await eventsService.openEventPack(req.user.id, req.params.id));
    } catch (error) {
        next(error);
    }
}
