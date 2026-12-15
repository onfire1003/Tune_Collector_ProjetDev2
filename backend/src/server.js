/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   server.js
author              :   Joel Cunha Faria
creation date       :   17.11.2026
modification date   :   24.11.2026
-----------------------------------------------------------------------------------------------------------------------
*/

import { createApp } from './app.js';
import { env } from './config/env.js';
import { closeEndedAuctions } from './services/auctions.service.js';

const app = createApp();

app.listen(env.port, () => {
    console.log(`Tune Collector API démarrée sur http://localhost:${env.port}`);
});

// clôture les enchères finies toutes les minutes
setInterval(() => {
    closeEndedAuctions().catch(error => console.error('Clôture des enchères :', error));
}, 60 * 1000);
