# Werandah Marrakech, nouveau site

- Changer un plat, un prix : `src/menu-data.js`
- Changer un texte, le téléphone : `src/i18n.js` (français, anglais)
- Voir en local : `npm install` puis `npm run dev`, adresse http://localhost:5188
- Construire : `SITE_URL=https://adresse-du-site npm run build`, puis envoyer le contenu de `dist/`

Sans `SITE_URL`, le site est en version d'essai : Google a pour consigne de ne pas l'indexer.
La scène 3D est dans `src/three/`. Les pages HTML sont générées par `scripts/pages.mjs`, ne pas les modifier à la main.
