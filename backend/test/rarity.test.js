import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getRarity, RARITIES, THRESHOLDS } from '../src/services/rarity.service.js';

test('chaque seuil donne sa rareté, juste en dessous la rareté inférieure', () => {
    for (const [type, thresholds] of Object.entries(THRESHOLDS)) {
        for (const rarity of ['rare', 'or', 'platine', 'diamant']) {
            assert.equal(getRarity(type, thresholds[rarity]), rarity, `${type} ${rarity}`);
            const below = RARITIES[RARITIES.indexOf(rarity) - 1];
            assert.equal(getRarity(type, thresholds[rarity] - 1), below, `${type} sous ${rarity}`);
        }
    }
});

test('les seuils montent avec la rareté', () => {
    for (const t of Object.values(THRESHOLDS)) {
        assert.ok(t.rare < t.or && t.or < t.platine && t.platine < t.diamant);
    }
});

test('sans popularité ou type inconnu : commun', () => {
    assert.equal(getRarity('album', null), 'commun');
    assert.equal(getRarity('playlist', 1e9), 'commun');
});
