// definition de la rareté
export const RARITIES = ['commun', 'rare', 'or', 'platine', 'diamant'];


// popularité mini pour chaque rareté
// artist = nb_fan, album = fans, track = rank
// réglé sur les cartes tirées dans les paquets (les 50 artistes de packs.service.js) :
// échantillon de 1250 titres, 300 albums et 50 artistes en décembre 2026
// => environ 61 % commun, 24 % rare, 9 % or, 4 % platine, 1 % diamant

// definition des paramètres
export const THRESHOLDS = {
    artist: { diamant: 20_000_000, platine: 8_000_000, or: 6_000_000, rare: 1_750_000 },
    album: { diamant: 450_000, platine: 140_000, or: 60_000, rare: 12_000 },
    track: { diamant: 945_000, platine: 860_000, or: 780_000, rare: 670_000 }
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
