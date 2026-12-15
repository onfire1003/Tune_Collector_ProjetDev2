import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

// Secret fixe obligatoire : un secret aléatoire invaliderait les tokens à chaque redémarrage
const tokenSecret = process.env.TOKEN_SECRET;
if (!tokenSecret) {
    throw new Error(
        "TOKEN_SECRET manquant dans backend/.env. Générer une valeur avec : node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
    );
}

export const env = {
    port: Number(process.env.PORT) || 3000,
    tokenSecret,
    isProd,
};
