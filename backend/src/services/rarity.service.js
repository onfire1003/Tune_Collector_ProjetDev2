// definition de la rareté
export const RARITIES = ['commun', 'rare', 'or', 'platine', 'diamant'];


// popularité mini pour chaque rareté
// artist = nb_fan, album = fans, track = rank
// réglé sur ~100 rappeurs US pour a/voir à peu près 60/25/10/4/1 %

// definition des paramètres
const THRESHOLDS = {
    artist: { diamant: 10_000_000, platine: 6_000_000, or: 3_500_000, rare: 1_250_000 },
    album: { diamant: 250_000, platine: 100_000, or: 35_000, rare: 7_500 },
    track: { diamant: 940_000, platine: 865_000, or: 770_000, rare: 620_000 }
};


// pas de popularité (ex. albums d'une recherche) = commun

// assigne les tracks,artistes,albums aux paramètres
export function getRarity(type, popularity) {
    const thresholds = THRESHOLDS[type];

    if (!thresholds || typeof popularity !== 'number') {
        return 'commun';
    }

    if (popularity >= thresholds.diamant) return 'diamant';
    if (popularity >= thresholds.platine) return 'platine';
    if (popularity >= thresholds.or) return 'or';
    if (popularity >= thresholds.rare) return 'rare';

    return 'commun';
}
