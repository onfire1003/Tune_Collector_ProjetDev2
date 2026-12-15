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

    // Gestion globale des erreurs
    app.use((err, req, res, next) => {
        console.error(err);

        res.status(err.statusCode || 500).json({
            error: err.message || 'Erreur interne du serveur.',
            code: err.code || 'INTERNAL_ERROR'
        });
    });

    return app;
}
