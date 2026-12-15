import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelFor, favoriteArtist, relationOf } from '../src/services/players.service.js';

test('un niveau toutes les 20 cartes, à partir du niveau 1', () => {
    assert.equal(levelFor(0), 1);
    assert.equal(levelFor(19), 1);
    assert.equal(levelFor(20), 2);
    assert.equal(levelFor(342), 18);
});

test("l'artiste favori est le plus présent dans la collection", () => {
    const cards = [{ artist: 'Drake' }, { artist: 'Nas' }, { artist: 'Nas' }, { artist: null }];
    assert.equal(favoriteArtist(cards), 'Nas');
    assert.equal(favoriteArtist([]), null);
});

test('relation vue par chacun des deux joueurs', () => {
    const pending = [{ fromId: 'a', toId: 'b', status: 'pending' }];
    assert.equal(relationOf(pending, 'a', 'b'), 'sent');
    assert.equal(relationOf(pending, 'b', 'a'), 'received');
    assert.equal(relationOf(pending, 'a', 'c'), 'none');

    const accepted = [{ fromId: 'a', toId: 'b', status: 'accepted' }];
    assert.equal(relationOf(accepted, 'a', 'b'), 'friend');
    assert.equal(relationOf(accepted, 'b', 'a'), 'friend');
});
