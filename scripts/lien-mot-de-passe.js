// Pour Louis, sur son ordinateur : fabrique le lien « nouveau mot de passe » d'un ami quand le courriel ne part pas.
//   node scripts/lien-mot-de-passe.js ami@exemple.com https://adresse-du-site
// N'envoie rien et ne montre aucun mot de passe : c'est l'ami qui choisit le sien en ouvrant le lien.
// Lit .env (EXPO_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY). La clé secrète ne quitte cet ordinateur que vers Supabase.
/* eslint-env node */
const fs = require('fs');
const path = require('path');

const lireEnv = () => {
  try {
    return Object.fromEntries(fs.readFileSync(path.join(__dirname, '../.env'), 'utf8').split(/\r?\n/)
      .map((l) => l.match(/^\s*(\w+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map(([, k, v]) => [k, v.replace(/^(["'])(.*)\1$/, '$2')]));
  } catch { return {}; }
};

async function fabriquer({ base, cle, courriel, site }) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(courriel ?? '') || !/^https?:\/\/[^/\s]+/.test(site ?? '')) {
    throw new Error('Écris : node scripts/lien-mot-de-passe.js ami@exemple.com https://adresse-du-site');
  }
  if (!/^https?:\/\//.test(base ?? '') || /xxxx/.test(base)) throw new Error('Il manque EXPO_PUBLIC_SUPABASE_URL dans le fichier .env.');
  if (!cle || /^sb_secret_xxx$/.test(cle)) throw new Error('Il manque SUPABASE_SECRET_KEY dans le fichier .env (Supabase, Project Settings, API Keys, « Secret keys »).');
  if (/^sb_publishable_/.test(cle)) throw new Error('SUPABASE_SECRET_KEY contient la clé publique. Il faut celle qui commence par sb_secret_.');
  const retour = `${new URL(site).origin}/nouveau-mot-de-passe`;
  let r;
  try {
    r = await fetch(`${base.replace(/\/+$/, '')}/auth/v1/admin/generate_link?redirect_to=${encodeURIComponent(retour)}`, {
      method: 'POST', headers: { apikey: cle, Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'recovery', email: courriel.toLowerCase() }), signal: AbortSignal.timeout(20000),
    });
  } catch { throw new Error('Supabase ne répond pas. Vérifie ta connexion, et que le projet n’est pas en pause.'); }
  const corps = await r.json().catch(() => ({}));
  if (corps.error_code === 'user_not_found' || r.status === 404) throw new Error(`Aucun compte avec le courriel ${courriel}.`);
  if (r.status === 401 || r.status === 403) throw new Error('Supabase refuse la clé secrète. Recopie-la dans .env.');
  if (!r.ok || !corps.action_link) throw new Error(`Supabase a répondu une erreur (${r.status} ${corps.error_code ?? ''}).`);
  if (new URL(corps.action_link).searchParams.get('redirect_to') !== retour) {
    throw new Error(`Supabase n'accepte pas ${retour}. Ajoute cette adresse dans Authentication, URL Configuration, Redirect URLs, puis recommence.`);
  }
  return corps.action_link;
}
module.exports = { fabriquer };

if (require.main === module) {
  const env = lireEnv();
  fabriquer({ base: env.EXPO_PUBLIC_SUPABASE_URL, cle: env.SUPABASE_SECRET_KEY, courriel: process.argv[2], site: process.argv[3] }).then((lien) => {
    console.log(`\nLe lien pour ${process.argv[2]} :\n\n${lien}\n`);
    console.log('Envoie-le par courriel, à cette adresse seulement. Pas par WhatsApp ni Messenger : leur aperçu peut ouvrir le lien et l’user.');
    console.log('Ne l’ouvre pas toi-même : il donne accès au compte, et il ne sert qu’une fois.');
  }, (e) => { console.error(e.message); process.exitCode = 1; });
}
