/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   app.js
author              :   Joel Cunha Faria
creation date       :   17.11.2026
modification date   :   01.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/

import express from 'express';
import cors from 'cors';
import creditsRoutes from './routes/credits.routes.js';   // avec les autres imports


import authRoutes from './routes/auth.routes.js';
import cardsRoutes from './routes/cards.routes.js';
import collectionRoutes from './routes/collection.routes.js';
import exchangesRoutes from './routes/exchanges.routes.js';
import auctionsRoutes from './routes/auctions.routes.js';
import packsRoutes from './routes/packs.routes.js';
import profileRoutes from './routes/profile.routes.js';
import playersRoutes from './routes/players.routes.js';
import marketRoutes from './routes/market.routes.js';
import historyRoutes from './routes/history.routes.js';
import eventsRoutes from './routes/events.routes.js';

export function createApp() {
    const app = express();

    // Middlewares
    app.disable('x-powered-by');
    app.use(cors());
    app.use(express.json({ limit: '10kb' }));

    // Routes
    app.use('/api/auth', authRoutes);
    app.use('/api/cards', cardsRoutes);
    app.use('/api/collections', collectionRoutes);
    app.use('/api/credits', creditsRoutes);
    app.use('/api/exchanges', exchangesRoutes);   // après /api/credits
    app.use('/api/auctions', auctionsRoutes);
    app.use('/api/packs', packsRoutes);
    app.use('/api/profile', profileRoutes);
    app.use('/api/players', playersRoutes);
    app.use('/api/market', marketRoutes);
    app.use('/api/history', historyRoutes);
    app.use('/api/events', eventsRoutes);

    // Route de vérification
    app.get('/', (req, res) => {
        res.json({
            message: 'Tune Collector API fonctionne !'
        });
    });

    // Gestion des routes inexistantes
    app.use((req, res) => {
        res.status(404).json({
            error: 'Route introuvable.'
        });
    });

    // Gestion globale des erreurs (MVP-30) : un message clair, jamais de détail interne
    app.use((err, req, res, next) => {
        // corps de requête illisible (JSON mal formé ou trop gros)
        if (err.type === 'entity.parse.failed') {
            return res.status(400).json({ error: 'Requête invalide.', code: 'INVALID_JSON' });
        }
        if (err.type === 'entity.too.large') {
            return res.status(413).json({ error: 'Requête trop volumineuse.', code: 'PAYLOAD_TOO_LARGE' });
        }

        const status = err.statusCode || 500;
        if (status >= 500) console.error(err);

        res.status(status).json({
            error: status >= 500 && !err.code ? 'Erreur interne du serveur.' : err.message,
            code: err.code || 'INTERNAL_ERROR'
        });
    });

    return app;
}
