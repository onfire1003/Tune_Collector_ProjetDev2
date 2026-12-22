import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

process.env.TOKEN_SECRET ??= 'test-secret';

const { computeStats, RARITY_POINTS } = await import('../src/services/profile.service.js');
const { getSaleValue, SALE_VALUES } = await import('../src/services/market.service.js');
const { eventStatus } = await import('../src/services/events.service.js');
const { readJsonArray } = await import('../src/utils/json-file.js');

const card = (type, rarity, deezerId = 1) => ({ card: { type, rarity, deezerId } });

test('statistiques : total, types, raretés, cartes différentes et score', () => {
    const stats = computeStats([
        card('track', 'commun', 1), card('track', 'commun', 1),
        card('album', 'or', 2), card('artist', 'diamant', 3), card('artist', 'bizarre', 4),
    ]);
    assert.equal(stats.total, 5);
    assert.equal(stats.unique, 4);
    assert.deepEqual(stats.byType, { track: 2, album: 1, artist: 2 });
    assert.equal(stats.byRarity.commun, 3); // rareté inconnue = commun
    assert.equal(stats.score, 3 * RARITY_POINTS.commun + RARITY_POINTS.or + RARITY_POINTS.diamant);
});

test('statistiques d\'une collection vide', () => {
    assert.deepEqual(computeStats([]).total, 0);
    assert.deepEqual(computeStats([]).score, 0);
});

test('valeur de vente liée à la rareté, croissante', () => {
    assert.equal(getSaleValue({ rarity: 'diamant' }), SALE_VALUES.diamant);
    assert.equal(getSaleValue({ rarity: 'inconnue' }), SALE_VALUES.commun);
    assert.equal(getSaleValue(null), SALE_VALUES.commun);
    const values = ['commun', 'rare', 'or', 'platine', 'diamant'].map(r => SALE_VALUES[r]);
    assert.deepEqual([...values].sort((a, b) => a - b), values);
});

test('statut d\'un événement selon sa période', () => {
    const event = { startsAt: '2026-01-10T00:00:00Z', endsAt: '2026-01-20T00:00:00Z' };
    assert.equal(eventStatus(event, Date.parse('2026-01-01T00:00:00Z')), 'upcoming');
    assert.equal(eventStatus(event, Date.parse('2026-01-15T00:00:00Z')), 'active');
    assert.equal(eventStatus(event, Date.parse('2026-01-20T00:00:00Z')), 'ended');
});

test('fichier JSON invalide : erreur claire, fichier intact', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tc-'));
    const file = path.join(dir, 'broken.json');
    await fs.writeFile(file, '[{"id": 1,', 'utf8');

    await assert.rejects(readJsonArray(file), { code: 'DATA_CORRUPTED', statusCode: 500 });
    assert.equal(await fs.readFile(file, 'utf8'), '[{"id": 1,');

    await fs.writeFile(file, '{"pas": "un tableau"}', 'utf8');
    await assert.rejects(readJsonArray(file), { code: 'DATA_CORRUPTED' });

    const missing = path.join(dir, 'missing.json');
    assert.deepEqual(await readJsonArray(missing), []);
    await fs.rm(dir, { recursive: true, force: true });
});
