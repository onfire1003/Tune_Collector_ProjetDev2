import * as profileService from '../services/profile.service.js';

// petit adaptateur : les erreurs (même asynchrones) partent au gestionnaire global
const handle = (fn) => async (req, res, next) => {
    try {
        res.set('Cache-Control', 'no-store');
        res.json(await fn(req));
    } catch (error) {
        next(error);
    }
};

export const getMyProfile = handle((req) => profileService.getMyProfile(req.user.id));
export const updateMyShowcase = handle(async (req) => ({
    showcase: await profileService.setShowcase(req.user.id, req.body?.cardIds),
}));

export const listPlayers = handle(async (req) =>
    (await profileService.listPlayers())
        .map(player => ({ ...player, isMe: player.id === req.user.id }))
        .sort((a, b) => a.username.localeCompare(b.username)));
export const getLeaderboard = handle(() => profileService.getLeaderboard());
export const getPlayerProfile = handle((req) => profileService.getPublicProfile(req.params.id));
export const getPlayerCollection = handle((req) => profileService.getPlayerCollection(req.params.id));
export const getCardInstance = handle((req) => profileService.getCardInstance(req.params.id));
