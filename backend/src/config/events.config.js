// Événements spéciaux (V2-04). Tout est défini côté serveur : période, artistes, prix et limites.
// Les cartes obtenues portent l'événement (card.event) pour être reconnaissables partout.
export const EVENTS = [
    {
        id: 'hiver-2026',
        name: 'Festival d\'hiver : l\'âge d\'or du rap FR',
        description: 'Les classiques du rap français, en édition limitée.',
        startsAt: '2026-12-15T00:00:00.000Z',
        endsAt: '2027-01-15T00:00:00.000Z',
        artists: [
            'IAM', 'Suprême NTM', 'MC Solaar', 'Oxmo Puccino', 'Kery James', 'Diam\'s',
            'Booba', 'Rohff', 'Lunatic', 'Sniper', 'Fonky Family', 'Akhenaton',
            'Médine', 'Sinik', '113', 'Mafia K\'1 Fry'
        ],
        cardsPerPack: 3,
        freePerDay: 1,
        price: 120,
        maxPerDay: 3,
    },
    {
        id: 'printemps-2027',
        name: 'Printemps de la nouvelle école',
        description: 'Les artistes qui ont explosé ces dernières années.',
        startsAt: '2027-03-20T00:00:00.000Z',
        endsAt: '2027-04-20T00:00:00.000Z',
        artists: [
            'Gazo', 'Tiakola', 'Werenoi', 'Ninho', 'Hamza', 'Freeze Corleone',
            'Zola', 'Leto', 'Green Montana', 'Ziak', 'Josman', 'Laylow'
        ],
        cardsPerPack: 3,
        freePerDay: 1,
        price: 120,
        maxPerDay: 3,
    },
];
