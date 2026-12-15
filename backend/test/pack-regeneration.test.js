import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    MAX_FREE_PACKS, PACK_INTERVAL_MS, regeneratePacks, consumePack, msUntilNextPack
} from '../src/services/pack-regeneration.js';

const T0 = Date.parse('2026-12-15T12:00:00.000Z');
const iso = (ms) => new Date(ms).toISOString();

test('gagne un paquet toutes les 10 minutes et garde le temps restant', () => {
    const user = { packs: 2, lastPackAt: iso(T0) };

    assert.equal(regeneratePacks(user, T0 + PACK_INTERVAL_MS - 1), false);
    assert.equal(user.packs, 2);

    assert.equal(regeneratePacks(user, T0 + 2 * PACK_INTERVAL_MS + 5000), true);
    assert.equal(user.packs, 4);
    assert.equal(user.lastPackAt, iso(T0 + 2 * PACK_INTERVAL_MS));
    assert.equal(msUntilNextPack(user, T0 + 2 * PACK_INTERVAL_MS + 5000), PACK_INTERVAL_MS - 5000);
});

test('ne dépasse jamais le maximum', () => {
    const user = { packs: 8, lastPackAt: iso(T0) };
    regeneratePacks(user, T0 + 100 * PACK_INTERVAL_MS);
    assert.equal(user.packs, MAX_FREE_PACKS);
    assert.equal(msUntilNextPack(user), null);
});

test('ouvrir depuis un stock plein démarre le minuteur', () => {
    const user = { packs: MAX_FREE_PACKS, lastPackAt: iso(T0) };
    const now = T0 + 50 * PACK_INTERVAL_MS;

    regeneratePacks(user, now);
    consumePack(user, now);

    assert.equal(user.packs, MAX_FREE_PACKS - 1);
    assert.equal(user.lastPackAt, iso(now));
    assert.equal(msUntilNextPack(user, now), PACK_INTERVAL_MS);
});

test("ouvrir sans stock plein ne remet pas le minuteur à zéro", () => {
    const user = { packs: 5, lastPackAt: iso(T0) };
    const now = T0 + 4 * 60 * 1000;

    regeneratePacks(user, now);
    consumePack(user, now);

    assert.equal(user.packs, 4);
    assert.equal(user.lastPackAt, iso(T0));
});

test('un compte sans lastPackAt démarre son minuteur', () => {
    const user = { packs: 0 };
    assert.equal(regeneratePacks(user, T0), true);
    assert.equal(user.lastPackAt, iso(T0));
});
