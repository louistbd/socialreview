// La fausse base répond-elle comme la vraie ? Mêmes demandes à base-simulee.js et à un PostgreSQL local avec toutes les migrations.
// Lancer : COMMANDE="node scripts/comparer-bases.js" bash tests/db/local/lancer.sh (« Fausse base fidèle » dans npm run verifier)
// Une nouvelle migration change une règle ? Ajouter la demande ici : la différence s'affiche tant que base-simulee.js ne suit pas.
/* eslint-env node */
const { creerBase, UID: ALEX } = require('./base-simulee');
const { creerVraieBase } = require('./vraie-base');

const avis = (o) => ({ p_fiche_id: null, p_nom: null, p_insta: null, p_ville_id: null, p_adulte: true, p_note: 4, p_texte: null, p_role: 'coloc', p_qualites: [], ...o });
const noter = (uid, o) => [uid, 'rpc/noter_v4', avis(o)];
const retrait = (uid, o) => [uid, 'rpc/demander_retrait', { p_nom: 'Sacha Fictif', p_insta: null, p_lien: null, p_courriel: 'sacha@example.com', p_motif: 'faux', p_message: null, ...o }];
const signaler = (uid, avis_id, motif = 'faux') => [uid, 'signalements', { avis_id, reporter_id: uid, motif, detail: null }];
const inscrire = (pseudo, plus = {}) => [null, 'auth/signup', { email: `${pseudo.replace(/\W/g, '')}@example.com`, password: 'secret123', data: { pseudo, majeur: true, charte: true, version_textes: '2026-12-22', ...plus } }];
const MOIS = `${new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date()).slice(0, 7)}-01`;
const LECTURES = [null, 'a1', ALEX, 'x'].flatMap((uid) => [
  ...['fiches?select=id,nom,insta,ville_id,dans_le_top,recuperee', 'fiches?select=*', 'fiches?select=id&recuperee=is.true', 'fiches?select=id,owner_id', 'fiches?select=id&owner_id=not.is.null',
    'profiles?select=id,pseudo', 'profiles?select=is_admin', 'profiles?select=id,created_at', 'avis?select=id,note,texte,role,masque,nb_utiles,mon_utile,compte_recent,auteur:profiles!avis_author_id_fkey(pseudo),reponse:reponses(texte)',
    'reponses?select=*', 'signalements?select=*', 'claims?select=*', 'liens?select=*', 'blocages?select=*', 'palmares?select=mois,rang,fiche_id,role', 'archives?select=*', 'expulsions?select=*',
    'demandes_retrait?select=*', 'retours?select=id', 'retours?select=*', 'fiches?select=photo', 'photos?select=*'].map((q) => [uid, q]),
  ...['f1', 'f4'].flatMap((f) => [[uid, 'rpc/stats_par_role', { p_fiche_id: f }], [uid, 'rpc/qualites_de', { p_fiche_id: f, p_role: null }], [uid, 'rpc/repartition_de', { p_fiche_id: f, p_role: 'coloc' }]]),
  [uid, 'rpc/a_la_une', { p_ville_id: 1 }], [uid, 'rpc/top_du_mois', { p_role: 'coloc', p_ville_id: 1, p_mois: null }], [uid, 'rpc/top_du_mois', { p_role: 'coloc', p_ville_id: null, p_mois: null }], [uid, 'rpc/top_du_mois', { p_role: 'coloc', p_ville_id: 1, p_mois: MOIS }], [uid, 'rpc/chercher_villes', { p_texte: 'qu' }],
  [uid, 'rpc/mes_fiches', {}], [uid, 'rpc/admin_moi', {}], [uid, 'rpc/mes_donnees', {}], [uid, 'rpc/lister_retours', {}],
]);
const ECRITURES = [
  // Écrire un avis, et les noms refusés.
  noter(ALEX, { p_fiche_id: 'f3' }), noter(ALEX, { p_fiche_id: 'f1', p_note: 2 }), noter(ALEX, { p_fiche_id: 'f1', p_note: 3, p_role: 'proprio' }), noter(ALEX, { p_fiche_id: 'f1', p_role: 'equipe' }),
  noter(ALEX, { p_nom: 'Dominique' }), noter(ALEX, { p_nom: 'Dominique', p_ville_id: 1, p_adulte: false }), noter(ALEX, { p_nom: 'Domi\nnique', p_ville_id: 1 }), noter(ALEX, { p_nom: '\u202Eabc', p_ville_id: 1 }),
  noter(ALEX, { p_nom: 'Z\u0300\u0301\u0302\u0303o', p_ville_id: 1 }), noter(ALEX, { p_nom: '\u200B\u3164', p_ville_id: 1 }), noter(ALEX, { p_nom: 'n'.repeat(61), p_ville_id: 1 }), noter(ALEX, { p_nom: '🎉'.repeat(60), p_ville_id: 1 }),
  noter(ALEX, { p_fiche_id: 'f2', p_texte: `con\u200Bnard` }), noter(ALEX, { p_fiche_id: 'f2', p_texte: 'ｃｏｎｎａｒｄ' }), noter(ALEX, { p_fiche_id: 'f2', p_texte: 'Appelle le 514 555 0199' }), noter(ALEX, { p_fiche_id: 'f2', p_texte: 'a'.repeat(1001) }),
  noter(ALEX, { p_fiche_id: 'f2', p_texte: 'Paie \u202Een retard' }), noter(ALEX, { p_insta: '@Noa.Invente' }), noter(null, { p_fiche_id: 'f1' }),
  // Réponses et votes.
  ['x', 'reponses', { avis_id: '1', texte: 'Merci \u202E!' }], ['x', 'reponses', { avis_id: '1', texte: 'encore' }], ['x', 'reponses', { avis_id: '9', texte: 'r'.repeat(1001) }], ['a1', 'reponses', { avis_id: '1', texte: 'non' }],
  ['a2', 'rpc/utile', { p_avis_id: '1', p_oui: true }], [ALEX, 'reponses?avis_id=eq.2', null, 'DELETE'], [ALEX, 'archives?select=type,objet_id,contenu,signalement'],
  // Retrait d'une fiche, avec et sans compte.
  retrait(null), retrait(null), retrait(null, { p_nom: null }), retrait(null, { p_motif: 'x' }), retrait(null, { p_courriel: 'a@b' }), retrait(null, { p_lien: 'javascript:alert(1)' }), retrait(null, { p_lien: 'https://exemple.test/f1' }),
  retrait(null, { p_nom: 'n'.repeat(101) }), retrait(null, { p_message: 'm'.repeat(2001) }), ...Array.from({ length: 6 }, (_, i) => retrait('a1', { p_nom: `Personne ${i}` })),
  ['a1', 'rpc/traiter_demande_retrait', { p_id: '00000000-0000-4000-8000-999999999999', p_statut: 'traitee' }], [ALEX, 'rpc/traiter_demande_retrait', { p_id: '00000000-0000-4000-8000-999999999999', p_statut: 'non' }],
  // Inscriptions : pseudos réservés, puis 3 comptes tout neufs qui signalent sans rien masquer.
  ...['admin_1', 'Av1se', 'support', 'm0derateur', 'administre', 'avisee', 'moderato', 'ab', 'neuf_un', 'neuf_deux', 'neuf_trois', 'neuf_un'].map((p) => inscrire(p)), inscrire('sans_charte', { charte: false }),
  ...['neuf_un', 'neuf_deux', 'neuf_trois'].map((p) => signaler(p, '1')), [ALEX, 'avis?select=id,masque&id=eq.1'], ['neuf_un', 'rpc/mes_donnees', {}],
  // Trois comptes établis masquent ; l'auteur efface et republie : l'avis attend l'admin.
  signaler('v1', '1'), signaler('v2', '1'), signaler('v3', '1'), signaler('v3', '1'), [ALEX, 'avis?select=id,masque,author_id&id=eq.1'],
  ['a1', 'avis?id=eq.1', null, 'DELETE'], noter('a1', { p_fiche_id: 'f1' }), ['a1', 'avis?select=masque,note&fiche_id=eq.f1&author_id=eq.a1'],
  // Retours des testeurs : double appui, écran sans jeton, limites, lecture par l'admin.
  ['a1', 'rpc/envoyer_retour', { p_texte: 'Le bouton\n est\u202E trop bas. ', p_ecran: '/fiche?x=1#jeton', p_appareil: 'téléphone, Safari' }], ['a1', 'rpc/envoyer_retour', { p_texte: 'Le bouton\n est trop bas.', p_ecran: '/fiche', p_appareil: null }],
  ...['', ' \n', '\u200B', 'é'.repeat(2001), 'é'.repeat(2000)].map((p_texte) => ['a1', 'rpc/envoyer_retour', { p_texte }]), ...Array.from({ length: 20 }, (_, i) => ['x', 'rpc/envoyer_retour', { p_texte: `retour ${i}` }]), ['x', 'rpc/envoyer_retour', { p_texte: 'de trop' }],
  [null, 'rpc/envoyer_retour', { p_texte: 'x' }], ['a1', 'rpc/marquer_retour_lu', { p_id: '00000000-0000-4000-8000-999999999999' }], [ALEX, 'rpc/marquer_retour_lu', { p_id: '00000000-0000-4000-8000-999999999999' }],
  // Modération et départ d'un signaleur.
  signaler('a2', '9'), [ALEX, 'rpc/traiter_signalement', { p_id: 's2', p_supprimer: true }], [ALEX, 'rpc/traiter_signalement', { p_id: 's1', p_supprimer: false }], [ALEX, 'rpc/valider_claim', { p_claim_id: 'c1', p_ok: true }],
  ['a2', 'rpc/mes_donnees', {}], ['a2', 'rpc/supprimer_mon_compte', {}], ['a2', 'rpc/mes_donnees', {}], [ALEX, 'archives?select=type,objet_id,contenu,signalement'], [ALEX, 'rpc/expulser', { p_user_id: 'v1' }],
  ['v1', 'rpc/mes_donnees', {}], ['x', 'rpc/supprimer_ma_fiche', { p_fiche_id: 'f1' }],
];

const comptes = [new Map(), new Map()]; // les comptes créés en route : pseudo → id, dans chaque base
const demander = (b, n, [qui, chemin, corps, methode]) => {
  const uid = comptes[n].get(qui) ?? qui;
  const relie = corps && chemin !== 'auth/signup' ? Object.fromEntries(Object.entries(corps).map(([c, v]) => [c, comptes[n].get(v) ?? v])) : corps;
  // Une identité qui n'existe plus garde un jeton valable.
  const jeton = uid && `.${Buffer.from(JSON.stringify({ sub: uid })).toString('base64url')}.`;
  const r = b.repondre({ methode: methode ?? (corps ? 'POST' : 'GET'), url: `https://exemple.supabase.co/${chemin.startsWith('auth/') ? chemin.replace('auth/', 'auth/v1/') : `rest/v1/${chemin}`}`,
    entetes: jeton ? { authorization: jeton } : {}, corps: relie });
  if (chemin === 'auth/signup' && r.status === 200) { comptes[n].set(corps.data.pseudo, r.corps.user.id); return { status: 200 }; }
  return r;
};
// Ce qui change forcément d'une base à l'autre : ids créés, heures, codes de récupération, ordre des clés et des lignes sans « order ».
const net = (x, cle) => {
  if (Array.isArray(x)) return x.map((y) => net(y)).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).filter(([c]) => !['details', 'hint'].includes(c)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([c, v]) => [c, net(v, c)]));
  if (typeof x !== 'string') return x;
  if (cle === 'message') return x.replace(/^column \w+\./, 'column '); // l'alias de la requête
  if (/^\d{4}-\d\d-\d\d[T ]\d\d/.test(x)) return '<heure>';
  if (cle === 'code' && /^[0-9A-F]{6}$/.test(x)) return '<code>';
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x) && x !== ALEX ? '<id>' : x;
};
// Différences connues et sans effet sur l'appli : l'historique d'actions des exemples, et l'inscription recopiée par Supabase.
const retirer = (r) => {
  if (r.corps?.actions_recentes) { delete r.corps.actions_recentes; delete r.corps.compte.inscription; }
  return r;
};

const fausse = creerBase(), vraie = creerVraieBase();
// Montre à partir du premier écart.
const DEBUT = (f, v) => Math.max(0, [...f].findIndex((c, i) => c !== v[i]) - 80);
let pareils = 0;
const differences = [];
for (const d of [...LECTURES, ...ECRITURES, ...LECTURES]) {
  const [f, v] = [fausse, vraie].map((b, n) => { const { status, corps } = retirer(structuredClone(demander(b, n, d))); return JSON.stringify(net({ status, corps: corps ?? null })); });
  if (f === v) pareils++; else differences.push(`${d[0] ?? 'sans compte'} ${d[3] ?? ''} ${d[1]} ${JSON.stringify(d[2] ?? '').slice(0, 160)}\n  fausse ${f.slice(DEBUT(f, v), DEBUT(f, v) + 500)}\n  vraie  ${v.slice(DEBUT(f, v), DEBUT(f, v) + 500)}`);
}
vraie.fermer();
console.log(differences.join('\n'));
console.log(`${pareils} réponses identiques, ${differences.length} différentes.`);
process.exitCode = differences.length ? 1 : 0;
