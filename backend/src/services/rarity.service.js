// definition de la rareté
export const RARITIES = ['commun', 'rare', 'or', 'platine', 'diamant'];


// popularité mini pour chaque rareté
// artist = nb_fan, album = fans, track = rank
// réglé sur les cartes tirées dans les paquets (les 50 artistes de packs.service.js) :
// échantillon de 1250 titres, 300 albums et 50 artistes en décembre 2026
// => environ 61 % commun, 24 % rare, 9 % or, 5 % platine, 0,5 % diamant
// diamant artiste à 30 M de fans : aucun des 50 artistes des paquets (le 1er en a ~24 M),
// sinon un seul artiste ferait déjà 2 % des cartes artiste

// definition des paramètres
export const THRESHOLDS = {
    artist: { diamant: 30_000_000, platine: 8_000_000, or: 6_000_000, rare: 1_750_000 },
    album: { diamant: 500_000, platine: 140_000, or: 60_000, rare: 12_000 },
    track: { diamant: 950_000, platine: 860_000, or: 780_000, rare: 670_000 }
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
