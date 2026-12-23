// Après l'export web : écrit l'adresse complète de l'image d'aperçu dans dist/index.html. WhatsApp, Messages et les autres
// n'affichent pas toujours une image donnée sans son adresse complète, et elle n'est connue qu'à la mise en ligne.
// EXPO_PUBLIC_SITE_URL si elle est remplie, sinon l'adresse de production que Vercel donne pendant la construction.
/* eslint-env node */
const fs = require('fs');
const path = require('path');

const page = path.join(__dirname, '../dist/index.html');
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = (process.env.EXPO_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : '')).replace(/\/$/, '');
if (site) {
  const html = fs.readFileSync(page, 'utf8');
  fs.writeFileSync(page, html.replaceAll('content="/apercu.png"', `content="${site}/apercu.png"`));
}
console.log(site ? `Aperçu : ${site}/apercu.png` : "Aperçu : pas d'adresse de site connue, rien de changé");
