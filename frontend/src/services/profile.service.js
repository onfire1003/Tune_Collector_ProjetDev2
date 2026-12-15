
import { request } from './api.js';

// Données brutes temporaires, en attendant /api/profile.
const MOCK_PROFILE = {
    username: 'Merydian',
    createdAt: '2026-11-17T12:42:29.230Z',

    stats: {
        cards: 128,
        tracks: 64,
        albums: 41,
        artists: 23,
        credits: 2450,
    },

    showcase: [
        {
            id: 'c1',
            type: 'artist',
            rarity: 'diamant',
            title: 'Tupac Shakur',
            popularity: 1200000,
            image: null,
            deezerUrl: null,
        },
        {
            id: 'c2',
            type: 'track',
            rarity: 'or',
            title: 'HUMBLE.',
            artist: 'Kendrick Lamar',
            album: 'DAMN.',
            releaseDate: '2017-03-30',
            image: null,
            deezerUrl: null,
        },
        {
            id: 'c3',
            type: 'album',
            rarity: 'platine',
            title: 'Astroworld',
            artist: 'Travis Scott',
            recordType: 'album',
            releaseDate: '2018-08-03',
            image: null,
            deezerUrl: null,
        },
        {
            id: 'c4',
            type: 'track',
            rarity: 'platine',
            title: 'Lose Yourself',
            artist: 'Eminem',
            album: '8 Mile',
            releaseDate: '2002-10-28',
            image: null,
            deezerUrl: null,
        },
        {
            id: 'c5',
            type: 'album',
            rarity: 'rare',
            title: 'Graduation',
            artist: 'Kanye West',
            recordType: 'album',
            releaseDate: '2007-09-11',
            image: null,
            deezerUrl: null,
        },
        {
            id: 'c6',
            type: 'track',
            rarity: 'or',
            title: 'SICKO MODE',
            artist: 'Travis Scott',
            album: 'Astroworld',
            releaseDate: '2018-08-03',
            image: null,
            deezerUrl: null,
        },
    ],
};

export async function fetchProfile() {
    // Données fictives temporaires.
    // À remplacer plus tard par : return request('/api/profile');
    return {
        ok: true,
        status: 200,
        data: MOCK_PROFILE,
    };
}
