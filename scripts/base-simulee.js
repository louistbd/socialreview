// Une base Supabase en mémoire, pour essayer Avisé sans la vraie. Toutes les personnes sont inventées.
// Elle garde ce qu'on y écrit et applique les règles de supabase/migrations : qui voit quoi, délai de 24 h,
// 2 rôles au plus, mots interdits… `tests/fausse-base.test.ts` la compare aux migrations.
// Utilisée par scripts/fausse-base.js, qui la branche sur un navigateur.
/* eslint-env node */
const fs = require('fs');
const path = require('path');

const UID = '00000000-0000-4000-8000-000000000001'; // alex_demo, le compte connecté par défaut
const MOT_DE_PASSE = 'motdepasse'; // celui de tous les comptes d'exemple
const JOUR = 864e5;

// ——— Le schéma lisible par l'appli ———————————————————————————————————————————————————————————————————————
// Une colonne, une table ou une fonction absente d'ici répond la même erreur que la vraie base.
const COLONNES = {
  villes: ['id', 'nom', 'region', 'pays', 'population'],
  profiles: ['id', 'pseudo', 'is_admin', 'created_at'],
  fiches: ['id', 'nom', 'insta', 'region', 'ville_id', 'adulte', 'owner_id', 'created_by', 'created_at', 'dans_le_top', 'recuperee'],
  avis: ['id', 'fiche_id', 'author_id', 'note', 'texte', 'created_at', 'updated_at', 'masque', 'relation', 'qualites', 'visible_le',
    'role', 'qualites_v3', 'nb_utiles', 'mon_utile', 'compte_recent'],
  reponses: ['avis_id', 'texte', 'created_at'],
  signalements: ['id', 'fiche_id', 'avis_id', 'motif', 'detail', 'reporter_id', 'statut', 'created_at', 'conteste',
    'motif_contestation', 'traite_le', 'priorite', 'avis_signale', 'signaleur_recent'],
  claims: ['id', 'fiche_id', 'user_id', 'code', 'statut', 'created_at', 'insta'],
  liens: ['id', 'fiche_id', 'insta', 'propose_par', 'statut', 'created_at'],
  blocages: ['bloqueur_id', 'bloque_id', 'created_at'],
  palmares: ['mois', 'ville_id', 'rang', 'fiche_id', 'moyenne', 'nb', 'score', 'created_at', 'role'],
  expulsions: ['user_id', 'par', 'created_at', 'pseudo'],
  archives: ['id', 'type', 'objet_id', 'contenu', 'signalement', 'retire_par', 'retire_le'],
  demandes_retrait: ['id', 'nom', 'insta', 'lien', 'courriel', 'motif', 'message', 'statut', 'created_at', 'traite_le'],
  retours: ['id', 'user_id', 'texte', 'ecran', 'appareil', 'created_at', 'lu_le'],
  fiche_stats: ['fiche_id', 'moyenne', 'nb', 'nb_total'],
};
// v6_identites : ces colonnes ne sont plus lisibles par personne. creerBase({ avant: true }) rejoue la base d'avant.
const FERMEES = { profiles: ['is_admin', 'created_at'], fiches: ['owner_id', 'created_by'], retours: ['user_id', 'texte', 'ecran', 'appareil', 'created_at', 'lu_le'] };
const V6_IDENTITES = ['mes_fiches', 'admin_moi'];
// Calculées par une fonction : lues seulement si on les demande, jamais avec « * ».
const CALCULEES = { avis: ['nb_utiles', 'mon_utile', 'compte_recent'] };
// Clés étrangères : table → [colonne, table visée].
const CLES = {
  fiches: [['ville_id', 'villes'], ['owner_id', 'profiles'], ['created_by', 'profiles']],
  avis: [['fiche_id', 'fiches'], ['author_id', 'profiles']],
  reponses: [['avis_id', 'avis']],
  signalements: [['fiche_id', 'fiches'], ['avis_id', 'avis'], ['reporter_id', 'profiles']],
  claims: [['fiche_id', 'fiches'], ['user_id', 'profiles']],
  liens: [['fiche_id', 'fiches'], ['propose_par', 'profiles']],
  blocages: [['bloqueur_id', 'profiles'], ['bloque_id', 'profiles']],
  palmares: [['ville_id', 'villes'], ['fiche_id', 'fiches']],
};
const QUALITES_DU_ROLE = {
  coloc: ['propre', 'paie_a_temps', 'respecte_le_calme', 'partage_bien', 'communique_bien', 'fiable'],
  proprio: ['repond_vite', 'repare_vite', 'respecte_le_bail', 'honnete', 'respecte_l_intimite', 'prix_juste'],
  vendeur: ['conforme_annonce', 'honnete_etat', 'ponctuel', 'prix_respecte', 'sympathique'],
  acheteur: ['ponctuel', 'paie_comme_convenu', 'tient_parole', 'poli'],
  prestataire: ['travail_soigne', 'ponctuel', 'respecte_le_devis', 'bon_conseil', 'communique_bien'],
  equipe: ['fait_sa_part', 'fiable', 'ponctuel', 'bonnes_idees', 'bonne_ambiance'],
};

// ——— Erreurs, dans la forme de PostgREST et de Supabase Auth ————————————————————————————————————————————————
class ErreurBase extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    Object.assign(this, { status, corps: { code, details, hint: null, message } });
  }
}
class ErreurAuth extends Error {
  constructor(status, error_code, msg) {
    super(msg);
    Object.assign(this, { status, corps: { code: status, error_code, msg } });
  }
}
const refuser = (code) => { throw new ErreurBase(400, 'P0001', code); }; // raise exception '…'
const contrainte = (table, nom) => {
  throw new ErreurBase(400, '23514', `new row for relation "${table}" violates check constraint "${nom}"`);
};
const doublon = (nom) => { throw new ErreurBase(409, '23505', `duplicate key value violates unique constraint "${nom}"`); };

// ——— Filtres de texte ————————————————————————————————————————————————————————————————————————————————————————
const sansAccents = (t) => (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// La liste des mots interdits est lue dans les migrations (la v5 en retire et en ajoute) : une seule liste à tenir à jour.
const MOTS_INTERDITS = (() => {
  const lire = (f) => fs.readFileSync(path.join(__dirname, '../supabase/migrations', f), 'utf8');
  const mots = (sql) => [...sql.split('insert into private.mots_interdits (mot) values')[1].split(';')[0].matchAll(/\('([^']+)'\)/g)].map((m) => m[1]);
  const v5 = lire('20261222110000_v5_filtre_mots.sql');
  const retires = [...v5.match(/where mot in \(([^)]+)\)/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const liste = [...mots(lire('20261217100002_coeur_v2.sql')).filter((m) => !retires.includes(m)), ...mots(v5)];
  return new RegExp(`\\b(${liste.join('|')})s?\\b`);
})();
const INFO_PRIVEE = new RegExp(
  '(^|[^0-9])(\\+?1[\\s.-]?)?\\(?[2-9][0-9]{2}\\)?[\\s.-]?[0-9]{3}[\\s.-]?[0-9]{4}([^0-9]|$)'
  + '|(^|[^0-9])(\\+33[\\s.-]?|0033[\\s.-]?|0)[1-9]([\\s.-]?[0-9]{2}){4}([^0-9]|$)'
  + '|\\b[0-9]{1,5}(\\s?(bis|ter))?,?\\s+(rue|avenue|ave|av|boulevard|boul|bd|chemin|rang|route|impasse|allee'
  + '|quai|montee|croissant|terrasse|promenade|street|road'
  + '|place(?=\\s+[a-z])(?!\\s+(de\\s+(parking|stationnement|garage)|pour|libre|dans|en|au|sur|et|a)\\b)'
  + '|cote(?=\\s+[a-z])(?!\\s+(cour|rue|jardin|nord|sud|est|ouest)\\b))\\b');
// private.filtre_texte. Renvoie le texte sans les caractères qui renversent l'affichage.
const filtrerTexte = (brut, estNom = false) => {
  if (!brut || [...brut].length > 1000) return brut; // trop long : la contrainte de la table le refuse
  if (estNom && (/[\u0001-\u001F\u202A-\u202E\u2066-\u2069]/.test(brut) || /[\u0300-\u036F]{4}/.test(brut))) refuser('texte_interdit');
  if (estNom && !brut.replace(/[\s\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\u2800\u3164\uFE00-\uFE0F\uFFA0]/g, '')) refuser('fiches_nom_check');
  const t = brut.normalize('NFKC').replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '').replace(/\s+/g, ' ');
  if (MOTS_INTERDITS.test(sansAccents(t).replace(/[_.]/g, ' '))) refuser('texte_interdit');
  if (INFO_PRIVEE.test(sansAccents((t ?? '').replace(/côté/gi, '-')))) refuser('info_privee');
  return estNom ? brut : brut.replace(/[\u0001-\u0008\u202A-\u202E\u2066-\u2069]/g, '');
};
const PSEUDO_RESERVE = (p) => /^(admin.*|moderat(eur|rice|ion).*|support|(equipe|support|app)?avise(app|equipe|support|securite|officiel)?)$/
  .test(p.toLowerCase().replace(/[013457_.]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' })[c] ?? ''));

const arrondi = (n, chiffres = 1) => Number(n.toFixed(chiffres));
const moyenne = (l) => l.reduce((s, x) => s + x, 0) / l.length;
const instaPropre = (t) => (t ?? '').trim().toLowerCase().replace(/^@/, '') || null;
const emailNormal = (e) => {
  const [avant, domaine] = e.trim().toLowerCase().split('@');
  const local = avant.split('+')[0];
  return ['gmail.com', 'googlemail.com'].includes(domaine) ? `${local.replace(/\./g, '')}@gmail.com` : `${local}@${domaine}`;
};
// Compte les valeurs, les plus fréquentes d'abord, puis par ordre alphabétique.
const compter = (valeurs) => [...valeurs.reduce((m, v) => m.set(v, (m.get(v) ?? 0) + 1), new Map())]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
// Début du mois à Montréal : le top ne compte que les avis du mois.
const debutDuMois = (d = new Date()) => {
  const [a, m] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Montreal', year: 'numeric', month: '2-digit' }).format(d).split('-');
  return `${a}-${m}-01`;
};

// ——— Les données d'exemple ———————————————————————————————————————————————————————————————————————————————————
const ilYa = (jours) => new Date(Date.now() - jours * JOUR).toISOString();

function donnees(vide) {
  const villes = [
    { id: 1, nom: 'Montréal', region: 'Quebec', pays: 'CA', population: 1762949 },
    { id: 2, nom: 'Québec', region: 'Quebec', pays: 'CA', population: 531902 },
    { id: 3, nom: 'Laval', region: 'Quebec', pays: 'CA', population: 422993 },
    { id: 4, nom: 'Paris', region: 'Île-de-France', pays: 'FR', population: 2138551 },
  ];
  const profil = (id, pseudo, jours = 90) => ({ id, pseudo, is_admin: id === UID, created_at: ilYa(jours) });
  const profiles = [
    profil(UID, 'alex_demo'), profil('x', 'camille_test'), profil('a1', 'marie_test'), profil('a2', 'sam_test'), profil('a3', 'lou_test', 2),
    ...[1, 2, 3, 4, 5, 6].map((n) => profil(`v${n}`, `voisin_${n}`)), ...[4, 5, 6].map((n) => profil(`p${n}`, `perso_${n}`)),
  ];
  const fiche = (id, nom, insta, owner_id, dans_le_top) => ({
    id, nom, insta, region: null, ville_id: 1, adulte: true, owner_id, created_by: null, created_at: ilYa(60), dans_le_top,
  });
  const avis = (id, fiche_id, author_id, note, role, qualites, texte, jours) => ({
    id, fiche_id, author_id, note, texte, role, qualites, qualites_v3: null, masque: false,
    relation: { coloc: 'coloc', prestataire: 'client' }[role] ?? 'autre',
    created_at: ilYa(jours), updated_at: ilYa(jours), visible_le: ilYa(jours),
  });
  const votes = (avis_id, nb) => ['a1', 'a2', 'v1', 'v2', 'v3', 'v4', 'v5', 'v6'].slice(-nb).map((user_id) => ({ avis_id, user_id }));

  const tables = {
    villes, profiles,
    fiches: [fiche('f1', 'Camille Exemple', 'camille.exemple', 'x', true)],
    avis: [], reponses: [], utiles: [], signalements: [], claims: [], liens: [], blocages: [], palmares: [], expulsions: [], archives: [],
    instas_bloques: [], emails_bannis: [], exclusions_top: [], actions: [], demandes_retrait: [], retours: [],
    comptes: profiles.map((p) => ({ id: p.id, email: p.id === UID ? 'demo@example.com' : `${p.pseudo}@example.com`, mot_de_passe: MOT_DE_PASSE })),
  };
  if (vide) return tables;

  tables.fiches.push(
    fiche('f2', 'Sacha Fictif', null, null, false), fiche('f3', 'Alex Démo', 'alex.demo', UID, false),
    fiche('f4', 'Noa Inventé', 'noa.invente', 'p4', true), fiche('f5', 'Charlie Modèle', 'charlie.modele', 'p5', true),
    fiche('f6', 'Maxime Fictive', null, 'p6', true));
  tables.avis.push(
    avis('1', 'f1', 'a1', 5, 'coloc', ['propre', 'paie_a_temps'], 'Deux ans de coloc sans accroc. Le loyer toujours payé le 1er.', 3),
    avis('2', 'f1', 'a2', 4, 'coloc', ['fiable'], 'Range bien la cuisine, un peu de bruit le vendredi.', 12),
    avis('3', 'f1', 'a3', 4.5, 'vendeur', ['conforme_annonce'], 'Vélo conforme à l’annonce, remise à l’heure.', 1),
    avis('9', 'f2', UID, 4.5, 'prestataire', ['ponctuel'], 'Déménagement rapide et soigné.', 8));
  // Le top du mois : 3 fiches, notées ce mois-ci par 6 personnes chacune, comme coloc et comme prestataire.
  const debut = new Date(`${debutDuMois()}T05:00:00Z`).toISOString();
  const TEXTES = { coloc: 'Cuisine impeccable et factures partagées sans discuter.', prestataire: 'Travail propre, prix du devis respecté.' };
  for (const [role, qualites] of [['coloc', ['propre', 'fiable']], ['prestataire', ['travail_soigne', 'ponctuel']]]) {
    [['f4', 5], ['f5', 4.5], ['f6', 4]].forEach(([f, note]) => {
      for (let n = 1; n <= 6; n++) {
        const a = avis(`${f}-${role}-${n}`, f, `v${n}`, n === 6 ? note - 0.5 : note, role, qualites, n === 1 ? TEXTES[role] : null, n);
        for (const c of ['created_at', 'updated_at', 'visible_le']) if (a[c] < debut) a[c] = debut;
        tables.avis.push(a);
      }
    });
  }
  tables.utiles.push(...votes('1', 7), ...votes('2', 2), ...votes('3', 1), ...votes('9', 3));
  tables.reponses.push({ avis_id: '2', texte: 'Merci, bonne chance dans ton nouvel appart !', created_at: ilYa(11) });
  const dernierMois = debutDuMois(new Date(new Date(debut).getTime() - 5 * JOUR));
  tables.palmares.push({ mois: dernierMois, ville_id: 1, rang: 2, fiche_id: 'f1', moyenne: 4.6, nb: 7, score: 4.1, created_at: debut, role: 'coloc' });
  // La file de la modération.
  const signalement = (id, o) => ({
    id, fiche_id: null, avis_id: null, motif: 'autre', detail: null, statut: 'en_attente', created_at: ilYa(1), conteste: false,
    motif_contestation: null, traite_le: null, avis_signale: null, signaleur_recent: false, ...o, // null : reçus avant la migration v5_file_moderation
  });
  tables.signalements.push(
    signalement('s1', { avis_id: '2', reporter_id: 'x', conteste: true, motif_contestation: 'faux', detail: 'Je travaille le vendredi soir.' }),
    signalement('s2', { avis_id: '3', reporter_id: 'a2', motif: 'faux', detail: 'Ce vélo n’a jamais été vendu.' }),
    signalement('s3', { fiche_id: 'f2', reporter_id: 'a2', motif: 'cest_moi' }));
  tables.claims.push({ id: 'c1', fiche_id: 'f2', user_id: 'a2', code: 'AB12CD', statut: 'en_attente', created_at: ilYa(1), insta: 'sacha.fictif' });
  tables.liens.push({ id: 'l1', fiche_id: 'f2', insta: 'sacha.fictif', propose_par: 'a1', statut: 'en_attente', created_at: ilYa(2) });
  return tables;
}

// ——— Le langage des adresses de PostgREST : select=…, colonne=eq.valeur, order=… ————————————————————————————————
// Découpe à la virgule, sauf entre parenthèses.
function decouper(texte) {
  const morceaux = [''];
  let niveau = 0;
  for (const c of texte) {
    if (c === ',' && !niveau) { morceaux.push(''); continue; }
    niveau += (c === '(') - (c === ')');
    morceaux[morceaux.length - 1] += c;
  }
  return morceaux;
}
const motif = (m) => new RegExp(`^${[...m.matchAll(/\\(.)|([%*])|(_)|([\s\S])/g)]
  .map(([, echappe, tout, un, c]) => (tout ? '[\\s\\S]*' : un ? '[\\s\\S]' : (echappe ?? c).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('')}$`, 'i');
const OPERATEURS = {
  eq: (v, x) => v !== null && String(v) === x,
  neq: (v, x) => v !== null && String(v) !== x,
  is: (v, x) => String(v) === x,
  in: (v, x) => v !== null && x.slice(1, -1).split(',').map((y) => y.replace(/^"|"$/g, '')).includes(String(v)),
  ilike: (v, x) => v !== null && motif(x).test(v),
  gt: (v, x) => v !== null && (typeof v === 'number' ? v > Number(x) : v > x),
  gte: (v, x) => v !== null && (typeof v === 'number' ? v >= Number(x) : v >= x),
  lt: (v, x) => v !== null && (typeof v === 'number' ? v < Number(x) : v < x),
  lte: (v, x) => v !== null && (typeof v === 'number' ? v <= Number(x) : v <= x),
};
const ID = /^([a-z]?\d{1,2}|f\d-[a-z]+-\d|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i; // un uuid, ou un id court des exemples

// ——— La base ————————————————————————————————————————————————————————————————————————————————————————————————————
// `rpc` ajoute ou remplace des fonctions : pour essayer un écran avant que sa migration soit appliquée.
// Ex. creerBase({ rpc: { ma_fonction: ({ p_x }, { uid, t }) => t.avis.length } })
// `confirmerCourriel` : l'inscription attend le lien reçu par courriel (« Confirm email » dans Supabase).
function creerBase({ vide = false, confirmerCourriel = false, rpc = {}, avant = !!process.env.AVISE_AVANT } = {}) {
  let t = { ...donnees(vide), accords: [] };
  let suivant = 100;
  const nouvelId = () => `00000000-0000-4000-8000-${String(++suivant).padStart(12, '0')}`;
  const maintenant = () => new Date().toISOString();
  const appels = []; // les fonctions appelées : [{ nom, args }]
  const courriels = []; // les liens « mot de passe oublié » qui seraient partis : [{ email, lien }]

  const trouver = (table, id) => t[table].find((x) => x.id === id);
  const estAdmin = (uid) => !!trouver('profiles', uid)?.is_admin;
  const expulse = (uid) => t.expulsions.some((e) => e.user_id === uid);
  const bloquesPar = (uid) => t.blocages.filter((b) => b.bloqueur_id === uid).map((b) => b.bloque_id);
  const publie = (a) => a.role !== null && !a.masque && a.visible_le <= maintenant();
  const retirer = (table, garder) => { t[table] = t[table].filter(garder); };

  // Qui voit quoi (les politiques RLS). uid est null sans compte.
  const VOIT = {
    villes: () => true,
    // Sans compte : les auteurs d'avis visibles, et rien que leur pseudo (voir choisir).
    profiles: (p, uid) => !!uid || t.avis.some((a) => a.author_id === p.id && VOIT.avis(a, uid)),
    fiches: (f, uid) => !!uid || !!f.owner_id,
    avis: (a, uid) => estAdmin(uid) || (!!uid && a.author_id === uid)
      || (publie(a) && !bloquesPar(uid).includes(a.author_id) && (!!uid || !!trouver('fiches', a.fiche_id)?.owner_id)),
    reponses: (r, uid) => {
      const a = trouver('avis', r.avis_id);
      const proprio = trouver('fiches', a?.fiche_id)?.owner_id;
      return estAdmin(uid) || (!!a && VOIT.avis(a, uid) && !a.masque && !expulse(proprio)) || (!!uid && proprio === uid);
    },
    signalements: (_, uid) => estAdmin(uid),
    claims: (c, uid) => c.user_id === uid || estAdmin(uid),
    liens: (_, uid) => estAdmin(uid),
    blocages: (b, uid) => b.bloqueur_id === uid,
    palmares: (p, uid) => { const f = trouver('fiches', p.fiche_id); return !!f && VOIT.fiches(f, uid) && !!f.owner_id && f.dans_le_top; },
    expulsions: (_, uid) => estAdmin(uid),
    archives: (_, uid) => estAdmin(uid),
    demandes_retrait: (_, uid) => estAdmin(uid),
    retours: () => false, // v7 : seul lister_retours les donne
    fiche_stats: () => true,
  };
  const SANS_COMPTE = ['villes', 'profiles', 'fiches', 'avis', 'reponses', 'palmares', 'fiche_stats'];
  const avisVus = (uid) => t.avis.filter((a) => VOIT.avis(a, uid));
  const avisPublies = (uid, fiche, role) => avisVus(uid).filter((a) => a.fiche_id === fiche && publie(a) && (!role || a.role === role));

  function lignes(table, uid) {
    if (!COLONNES[table]) throw new ErreurBase(404, 'PGRST205', `Could not find the table 'public.${table}' in the schema cache`);
    if (!uid && !SANS_COMPTE.includes(table)) throw new ErreurBase(401, '42501', `permission denied for table ${table}`);
    if (table === 'fiche_stats') {
      const parFiche = Map.groupBy(avisVus(uid).filter((a) => a.role), (a) => a.fiche_id);
      return [...parFiche].map(([fiche_id, l]) => ({ fiche_id, moyenne: arrondi(moyenne(l.map((a) => a.note))), nb: l.length, nb_total: l.length }));
    }
    return t[table].filter((x) => VOIT[table](x, uid)).map((x) => completer(table, x, uid));
  }
  // Ajoute les colonnes calculées par la base.
  function completer(table, x, uid) {
    if (table === 'avis') {
      const votes = t.utiles.filter((v) => v.avis_id === x.id);
      return { ...x, nb_utiles: votes.length, mon_utile: votes.some((v) => v.user_id === uid),
        compte_recent: Date.now() - new Date(trouver('profiles', x.author_id)?.created_at) < 7 * JOUR };
    }
    if (table === 'signalements') return { ...x, priorite: x.motif_contestation === 'prive' || x.motif === 'danger' ? 2 : x.conteste ? 1 : 0 };
    if (table === 'fiches') return { ...x, recuperee: !!x.owner_id };
    return x;
  }

  const colonne = (table, c, uid) => {
    if (!COLONNES[table].includes(c) || (avant && c === 'recuperee')) throw new ErreurBase(400, '42703', `column ${table}.${c} does not exist`);
    if ((!avant && FERMEES[table]?.includes(c)) || (!uid && table === 'profiles' && !['id', 'pseudo'].includes(c))) {
      throw new ErreurBase(uid ? 403 : 401, '42501', `permission denied for table ${table}`);
    }
    return c;
  };
  function choisir(table, ligne, select, uid) {
    const resultat = {};
    for (const morceau of decouper(select)) {
      if (morceau === '*') {
        for (const c of COLONNES[table]) if (!CALCULEES[table]?.includes(c) && !(avant && c === 'recuperee')) resultat[colonne(table, c, uid)] = ligne[c];
        continue;
      }
      const lie = morceau.match(/^(?:(\w+):)?(\w+)(?:!(\w+))?\((.*)\)$/);
      if (lie) { resultat[lie[1] ?? lie[2]] = lier(table, ligne, lie[2], lie[3], lie[4], uid); continue; }
      const [, alias, nom] = morceau.match(/^(?:(\w+):)?(\w+)$/) ?? [];
      if (!nom) throw new ErreurBase(400, 'PGRST100', `"failed to parse select parameter (${select})"`);
      resultat[alias ?? nom] = ligne[colonne(table, nom, uid)];
    }
    return resultat;
  }
  // Une table liée dans le select : « auteur:profiles!avis_author_id_fkey(pseudo) ».
  function lier(table, ligne, cible, precision, select, uid) {
    const directs = (CLES[table] ?? []).filter(([c, v]) => v === cible && (!precision || precision === `${table}_${c}_fkey` || precision === c));
    const inverses = (CLES[cible] ?? []).filter(([c, v]) => v === table && (!precision || precision === `${cible}_${c}_fkey` || precision === c));
    if (!directs.length && !inverses.length) {
      throw new ErreurBase(400, 'PGRST200', `Could not find a relationship between '${table}' and '${cible}' in the schema cache`);
    }
    // La table utiles relie aussi avis et profiles : sans précision, la vraie base refuse de choisir.
    if (directs.length + inverses.length > 1 || (!precision && [table, cible].sort().join() === 'avis,profiles')) {
      throw new ErreurBase(300, 'PGRST201', `Could not embed because more than one relationship was found for '${table}' and '${cible}'`);
    }
    if (directs.length) {
      const x = lignes(cible, uid).find((y) => y.id === ligne[directs[0][0]]);
      return x ? choisir(cible, x, select, uid) : null;
    }
    const trouvees = lignes(cible, uid).filter((y) => y[inverses[0][0]] === ligne.id).map((y) => choisir(cible, y, select, uid));
    return cible === 'reponses' ? trouvees[0] ?? null : trouvees; // une seule réponse par avis
  }
  function filtrer(table, l, params, uid) {
    for (const [cle, valeur] of params) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(cle)) continue;
      const [, non, op, x] = valeur.match(/^(not\.)?(\w+)\.([\s\S]*)$/) ?? [];
      if (!OPERATEURS[op] || !/^\w+$/.test(cle)) throw new ErreurBase(400, 'FAUSSE_BASE', `filtre non géré par la fausse base : ${cle}=${valeur}`);
      colonne(table, cle, uid);
      if (op === 'eq' && cle.endsWith('id') && cle !== 'ville_id' && !(table === 'villes') && !ID.test(x) && x !== 'x') {
        throw new ErreurBase(400, '22P02', `invalid input syntax for type uuid: "${x}"`);
      }
      l = l.filter((ligne) => OPERATEURS[op](ligne[cle], x) !== !!non);
    }
    return l;
  }
  function ordonner(table, l, ordre, uid) {
    if (!ordre) return l;
    const cles = ordre.split(',').map((o) => [colonne(table, o.split('.')[0], uid), o.includes('.desc') ? -1 : 1]);
    return [...l].sort((a, b) => {
      for (const [c, sens] of cles) if (a[c] !== b[c]) return (a[c] > b[c] ? 1 : -1) * sens;
      return 0;
    });
  }

  // ——— Effacer en cascade ———
  const effacerAvis = (id) => {
    const avis = trouver('avis', id);
    retirer('avis', (a) => a.id !== id);
    // Un avis masqué puis retiré : le prochain sur la même fiche attendra l'admin 30 jours (private.retenir_masque).
    if (avis?.masque && trouver('profiles', avis.author_id) && trouver('fiches', avis.fiche_id)) t.actions.push({ user_id: avis.author_id, action: `masque:${avis.fiche_id}`, fait_le: maintenant() });
    // Un « danger » en attente survit à l'avis : il se rattache à la fiche (private.garder_dangers).
    if (avis && trouver('fiches', avis.fiche_id)) {
      t.signalements.filter((s) => s.avis_id === id && s.motif === 'danger' && !s.conteste && s.statut === 'en_attente' && trouver('profiles', s.reporter_id))
        .forEach((s) => Object.assign(s, { fiche_id: avis.fiche_id, avis_id: null }));
    }
    for (const table of ['reponses', 'utiles', 'signalements']) retirer(table, (x) => x.avis_id !== id);
  };
  const effacerFiche = (id) => {
    const siens = t.avis.filter((a) => a.fiche_id === id);
    retirer('fiches', (f) => f.id !== id); // d'abord : aucun danger ne se rattache à une fiche qui part
    siens.forEach((a) => effacerAvis(a.id));
    for (const table of ['signalements', 'claims', 'liens', 'palmares']) retirer(table, (x) => x.fiche_id !== id);
  };
  const effacerCompte = (uid) => {
    const siens = t.avis.filter((a) => a.author_id === uid);
    retirer('profiles', (x) => x.id !== uid);
    siens.forEach((a) => effacerAvis(a.id));
    retirer('utiles', (x) => x.user_id !== uid);
    const signales = t.signalements.filter((x) => x.reporter_id === uid && !x.signaleur_recent && Date.now() - new Date(x.created_at) < 365 * JOUR).map((x) => x.avis_id);
    retirer('signalements', (x) => x.reporter_id !== uid);
    // Recalculé seulement si, avec celui-ci, 3 signalements en attente masquaient l'avis (private.maj_masque_retrait).
    signales.filter((id) => new Set(t.signalements.filter((s) => s.avis_id === id && s.statut === 'en_attente' && !s.conteste && !s.signaleur_recent).map((s) => s.reporter_id)).size >= 2)
      .forEach((id) => majMasque(id));
    // La copie de ses avis ne porte plus son identifiant (private.copie_sans_auteur).
    t.signalements.forEach((s) => { if (!s.avis_id && s.avis_signale?.author_id === uid) { const { author_id, ...reste } = s.avis_signale; s.avis_signale = reste; } });
    retirer('claims', (x) => x.user_id !== uid);
    retirer('liens', (x) => x.propose_par !== uid);
    retirer('blocages', (x) => x.bloqueur_id !== uid && x.bloque_id !== uid);
    retirer('profiles', (x) => x.id !== uid);
    retirer('comptes', (x) => x.id !== uid);
    retirer('accords', (x) => x.user_id !== uid);
    // Les archives gardent le signalement, sans l'identifiant de qui est parti (private.nettoyer_archives).
    const anonyme = (s) => { if (s?.reporter_id === uid) delete s.reporter_id; };
    t.archives.forEach((a) => { anonyme(a.signalement); a.contenu.signalements?.forEach(anonyme); });
  };
  // Masqué par 3 personnes, sans compter celles dont l'admin a déjà rejeté le signalement pour cette version de l'avis.
  // Un nouveau signalement peut masquer, jamais démasquer.
  const majMasque = (avisId, nouveau = false) => {
    const a = trouver('avis', avisId);
    if (!a) return;
    const ici = t.signalements.filter((s) => s.avis_id === avisId && !s.conteste);
    const rejete = (uid) => ici.some((s) => s.reporter_id === uid && s.statut === 'rejete' && (s.traite_le ?? s.created_at) >= a.updated_at);
    const signaleurs = new Set(ici.filter((s) => s.statut === 'en_attente' && !s.signaleur_recent && !rejete(s.reporter_id)).map((s) => s.reporter_id));
    a.masque = signaleurs.size >= 3 || expulse(a.author_id) || (nouveau && a.masque);
  };

  // Les limites par compte et par 24 h (private.limiter). Ce qui est supprimé ensuite compte quand même.
  t.avis.forEach((a) => t.actions.push({ user_id: a.author_id, action: 'avis', fait_le: a.created_at }));
  // Un compte supprimé garde sa session jusqu'à la fin du jeton : ses écritures échouent sur la clé étrangère.
  const existe = (uid, table, cle) => {
    if (!trouver('profiles', uid)) throw new ErreurBase(409, '23503', `insert or update on table "${table}" violates foreign key constraint "${table}_${cle}_fkey"`);
  };
  const limiter = (uid, action, max, erreur = `rate limit (${action})`) => {
    existe(uid, 'actions', 'user_id');
    if (t.actions.filter((a) => a.user_id === uid && a.action === action && Date.now() - new Date(a.fait_le) < JOUR).length >= max) refuser(erreur);
    t.actions.push({ user_id: uid, action, fait_le: maintenant() });
  };

  // ——— Écrire un avis (private.noter_role et les déclencheurs de la table avis) ———
  function noter({ p_fiche_id, p_nom, p_insta, p_ville_id, p_adulte, p_note, p_texte, p_role, p_qualites }, uid) {
    const insta = instaPropre(p_insta);
    const qualites = [...new Set(p_qualites ?? [])].sort();
    if (!p_role) refuser('role_requis');
    if (!QUALITES_DU_ROLE[p_role]) refuser('role_invalide');
    if (qualites.some((q) => !QUALITES_DU_ROLE[p_role].includes(q))) refuser('qualite_hors_role');
    let f = p_fiche_id ? trouver('fiches', p_fiche_id) : null;
    if (p_fiche_id && !f) throw new ErreurBase(409, '23503', 'insert or update on table "avis" violates foreign key constraint "avis_fiche_id_fkey"');
    if (!f) {
      if (insta && t.instas_bloques.includes(insta)) refuser('fiche_bloquee');
      f = insta && t.fiches.find((x) => x.insta === insta);
      if (!f) f = creerFiche(p_nom?.trim() || null, insta, p_ville_id, p_adulte, uid);
    } else if (insta && !f.insta && !t.instas_bloques.includes(insta)
      && !t.liens.some((l) => l.fiche_id === f.id && l.insta === insta && l.statut === 'en_attente')) {
      limiter(uid, 'lien', 5);
      t.liens.push({ id: nouvelId(), fiche_id: f.id, insta, propose_par: uid, statut: 'en_attente', created_at: maintenant() });
    }
    if (f.owner_id === uid) refuser('auto_avis');

    if (expulse(uid)) refuser('expulse');
    if (bloquesPar(f.owner_id).includes(uid)) refuser('bloque');
    const ici = t.avis.filter((a) => a.author_id === uid && a.fiche_id === f.id && a.role);
    const ancien = ici.find((a) => a.role === p_role);
    if (!ancien && ici.length >= 2) refuser('trop_de_roles');
    if (!ancien) limiter(uid, 'avis', 10, 'limite_jour');
    const texte = filtrerTexte(p_texte?.trim() || null);
    if (!(p_note >= 0.5 && p_note <= 5 && Number.isInteger(p_note * 2))) contrainte('avis', 'avis_note_demi_check');
    if (texte && [...texte].length > 1000) contrainte('avis', 'avis_texte_check');
    if (qualites.length > 3) contrainte('avis', 'avis_qualites_check');

    const demain = new Date(Date.now() + JOUR).toISOString();
    const contenu = { note: p_note, texte, qualites, updated_at: maintenant() };
    if (ancien) {
      // Passer au-dessus de 2 ★ publie tout de suite ; redescendre à 2 ★ ou moins relance les 24 h.
      if (p_note > 2) contenu.visible_le = ancien.visible_le < maintenant() ? ancien.visible_le : maintenant();
      else if (ancien.note > 2) contenu.visible_le = demain;
      Object.assign(ancien, contenu);
    } else {
      // private.avis_a_revoir : un avis masqué ou retiré par la modération ne revient pas en ligne tout seul.
      const recent = (d) => Date.now() - new Date(d) < 30 * JOUR;
      const masque = t.actions.some((a) => a.user_id === uid && a.action === `masque:${f.id}` && recent(a.fait_le))
        || t.archives.some((a) => a.type === 'avis' && recent(a.retire_le) && a.contenu.author_id === uid && a.contenu.fiche_id === f.id);
      t.avis.push({
        id: nouvelId(), fiche_id: f.id, author_id: uid, role: p_role, qualites_v3: null, masque, created_at: maintenant(),
        relation: { coloc: 'coloc', prestataire: 'client' }[p_role] ?? 'autre', visible_le: p_note <= 2 ? demain : maintenant(), ...contenu,
      });
    }
    return f.id;
  }
  function creerFiche(nom, insta, ville_id, adulte, uid) {
    existe(uid, 'fiches', 'created_by');
    filtrerTexte(nom, true);
    if (!adulte) contrainte('fiches', 'fiches_adulte_check');
    if (!nom && !insta) contrainte('fiches', 'fiches_nom_ou_insta_check');
    if (nom && [...nom].length > 60) contrainte('fiches', 'fiches_nom_check');
    if (insta && !/^[a-z0-9._]{1,30}$/.test(insta)) contrainte('fiches', 'fiches_insta_check');
    if (!insta && !ville_id) contrainte('fiches', 'fiches_lieu_check');
    const f = { id: nouvelId(), nom, insta, region: null, ville_id: ville_id ?? null, adulte: true, owner_id: null, created_by: null, created_at: maintenant(), dans_le_top: false };
    t.fiches.push(f);
    (t.createurs ??= {})[f.id] = uid;
    return f;
  }
  // Donne son @ à une fiche ; si une autre fiche le porte déjà, les deux fusionnent.
  function relier(ficheId, insta) {
    const f = trouver('fiches', ficheId) ?? refuser('introuvable');
    if (f.insta) refuser('deja_relie');
    if (t.instas_bloques.includes(insta)) refuser('fiche_bloquee');
    const autre = t.fiches.find((x) => x.insta === insta);
    if (!autre) { f.insta = insta; return f.id; }
    if (f.owner_id && autre.owner_id && f.owner_id !== autre.owner_id) refuser('non_recuperable');
    for (const c of ['nom', 'ville_id', 'region', 'owner_id']) autre[c] ??= f[c];
    const pris = (a) => a.author_id === autre.owner_id || t.avis.some((b) => b.fiche_id === autre.id && b.author_id === a.author_id && b.role === a.role);
    t.avis.filter((a) => a.fiche_id === f.id && pris(a)).forEach((a) => effacerAvis(a.id));
    for (const table of ['avis', 'signalements']) t[table].forEach((x) => { if (x.fiche_id === f.id) x.fiche_id = autre.id; });
    effacerFiche(f.id);
    return autre.id;
  }
  // private.signalement_copie : l'avis tel qu'il est au moment du signalement.
  const copie = (avisId) => {
    const a = trouver('avis', avisId);
    return a ? { note: a.note, texte: a.texte, role: a.role, author_id: a.author_id, updated_at: a.updated_at } : null;
  };
  // Un compte de moins de 3 jours : son signalement entre dans la file, mais ne masque rien.
  const recent = (uid) => Date.now() - new Date(trouver('profiles', uid)?.created_at) < 3 * JOUR;
  const archiver = (type, objet, signalement, uid) => {
    const avis = type === 'avis' ? [objet] : t.avis.filter((a) => a.fiche_id === objet.id);
    const signalements = t.signalements.filter((s) => (type === 'fiche' && s.fiche_id === objet.id) || avis.some((a) => a.id === s.avis_id)).map((s) => completer('signalements', s));
    const contenu = type === 'avis' ? { ...objet, reponse: t.reponses.find((r) => r.avis_id === objet.id) ?? null, ...(signalement.id && { signalements }) } // une expulsion ne les recopie pas
      : { ...objet, avis, signalements };
    t.archives.push({ id: nouvelId(), type, objet_id: objet.id, contenu, signalement: signalement?.id ? completer('signalements', signalement) : signalement, retire_par: uid, retire_le: maintenant() });
  };
  const admin = (uid) => { if (!estAdmin(uid)) refuser('interdit'); };

  function topDuMois({ p_role, p_ville_id, p_mois }) {
    if (!p_role) refuser('role_requis');
    const direct = !p_mois; // v8 : sans mois, tous les avis publiés, dès 2 personnes et 4 ★ de moyenne
    const mois = (p_mois ?? debutDuMois()).slice(0, 7);
    const fiches = t.fiches.filter((f) => f.owner_id && f.dans_le_top && (!p_ville_id || f.ville_id === p_ville_id)
      && !t.exclusions_top.some((e) => e.fiche_id === f.id && e.mois === mois));
    const compte = (a) => a.role === p_role && publie(a) && (direct || (debutDuMois(new Date(a.updated_at)).startsWith(mois)
      && new Date(a.updated_at) - new Date(trouver('profiles', a.author_id).created_at) >= 7 * JOUR));
    const classes = fiches.map((f) => ({ f, l: t.avis.filter((a) => a.fiche_id === f.id && compte(a)) }))
      .filter(({ l }) => new Set(l.map((a) => a.author_id)).size >= (direct ? 2 : 5) && (!direct || moyenne(l.map((a) => a.note)) >= 4))
      // 5 avis fictifs à 3,5 ★ évitent qu'une fiche peu notée passe devant.
      .map((x) => ({ ...x, score: (5 * 3.5 + x.l.reduce((s, a) => s + a.note, 0)) / (5 + x.l.length) }))
      .sort((a, b) => b.score - a.score || b.l.length - a.l.length);
    if (!direct && p_ville_id && classes.length < 3) return [];
    return classes.slice(0, 10).map(({ f, l, score }, i) => {
      const m = l.find((a) => a.note >= 4 && a.texte);
      return {
        rang: i + 1, fiche_id: f.id, nom: f.nom, insta: f.insta, ville: trouver('villes', f.ville_id)?.nom ?? null, role: p_role,
        moyenne: arrondi(moyenne(l.map((a) => a.note))), nb: l.length, score: arrondi(score, 2),
        qualites: compter(l.flatMap((a) => a.qualites)).slice(0, 3).map(([q]) => q),
        meilleur_avis: m ? { id: m.id, note: m.note, texte: m.texte, role: m.role, relation: m.relation,
          pseudo: trouver('profiles', m.author_id).pseudo, created_at: m.created_at } : null,
      };
    });
  }

  // ——— Les fonctions appelables par l'appli ———
  // Sans compte : seulement celles-ci. Les autres répondent « permission denied ».
  const RPC_SANS_COMPTE = ['chercher_villes', 'a_la_une', 'top_du_mois', 'stats_par_role', 'qualites_de', 'repartition_de', 'demander_retrait'];
  const RPC = {
    // v6_droits_personnes. La réponse est la même que la fiche existe ou non.
    demander_retrait: ({ p_nom, p_insta, p_lien, p_courriel, p_motif, p_message }, { uid }) => {
      const net = (x) => (x ?? '').replace(/[\u0001-\u001F\u007F-\u009F\u061C\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/g, '').trim() || null;
      const d = { nom: net(p_nom), insta: instaPropre(net(p_insta)), lien: net(p_lien), courriel: (net(p_courriel) ?? '').toLowerCase(), motif: p_motif, message: p_message?.trim() || null };
      if (!d.nom && !d.insta && !d.lien) refuser('personne_requise');
      if (!['pas_moi_accord', 'faux', 'info_privee', 'danger', 'autre'].includes(p_motif)) refuser('motif_invalide');
      if ([[d.nom, 100], [d.insta, 100], [d.lien, 500], [d.message, 2000]].some(([x, max]) => x && [...x].length > max)) refuser('texte_trop_long');
      if (d.courriel.length > 254 || !/^[^\s@<>"(),:;\\]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(d.courriel)) refuser('courriel_invalide');
      if (/^[a-z][a-z0-9+.-]*:/i.test(d.lien) && !/^(https?|appliavis):\/\//i.test(d.lien)) refuser('lien_invalide');
      // La même demande renvoyée ne compte qu'une fois.
      if (t.demandes_retrait.some((x) => x.statut === 'en_attente' && Object.keys(d).every((c) => x[c] === d[c]))) return;
      if (uid) limiter(uid, 'retrait', 5); // sans compte : les limites par adresse et par heure ne sont pas imitées
      t.demandes_retrait.push({ id: nouvelId(), ...d, statut: 'en_attente', created_at: maintenant(), traite_le: null });
    },
    traiter_demande_retrait: ({ p_id, p_statut }, { uid }) => {
      if (!estAdmin(uid)) refuser('interdit');
      if (!['traitee', 'refusee'].includes(p_statut)) refuser('statut_invalide');
      const d = trouver('demandes_retrait', p_id);
      if (d?.statut !== 'en_attente') refuser('introuvable');
      Object.assign(d, { statut: p_statut, traite_le: maintenant() });
    },
    mes_donnees: (_, { uid }) => {
      const p = trouver('profiles', uid) ?? refuser('introuvable');
      const sans = (...cles) => (x) => Object.fromEntries(Object.entries(x).filter(([c]) => !cles.includes(c)));
      const garder = (...cles) => (x) => Object.fromEntries(cles.map((c) => [c, x[c] ?? null]));
      const date = (x) => ({ ...sans('created_at')(x), cree_le: x.created_at });
      const fiches = t.fiches.filter((f) => f.owner_id === uid), a_moi = fiches.map((f) => f.id);
      const retires = t.archives.flatMap((h) => (h.type === 'avis' ? [h.contenu] : h.contenu.avis ?? []).filter((a) => a.author_id === uid).map((a) => ({ ...a, retire_le: h.retire_le })));
      const archives = (type) => t.archives.filter((h) => h.type === type && h.contenu.owner_id === uid).map((h) => ({ ...h.contenu, retire_le: h.retire_le }));
      return {
        extrait_le: maintenant(),
        compte: { id: uid, pseudo: p.pseudo, courriel: trouver('comptes', uid).email, cree_le: p.created_at, derniere_connexion: null, is_admin: p.is_admin, inscription: {} },
        accord: t.accords.filter((a) => a.user_id === uid).map(garder('version_textes', 'accepte_le'))[0] ?? null,
        expulsion: t.expulsions.filter((e) => e.user_id === uid).map((e) => ({ le: e.created_at }))[0] ?? null,
        fiches: fiches.map((f) => ({ ...garder('id', 'nom', 'insta', 'region', 'dans_le_top')(f), ville: trouver('villes', f.ville_id)?.nom ?? null, cree_le: f.created_at,
          avis_recus: t.avis.filter((a) => a.fiche_id === f.id && publie(a) && !bloquesPar(uid).includes(a.author_id))
            .map((a) => ({ ...garder('id', 'note', 'texte', 'role', 'qualites')(a), pseudo: trouver('profiles', a.author_id).pseudo, cree_le: a.created_at })),
          palmares: t.palmares.filter((m) => m.fiche_id === f.id).map(sans('fiche_id')) })),
        fiches_creees: t.fiches.filter((f) => t.createurs?.[f.id] === uid).map((f) => date(garder('id', 'nom', 'insta', 'created_at')(f))),
        avis: t.avis.filter((a) => a.author_id === uid).map((a) => ({ ...sans('author_id')(a), fiche_nom: trouver('fiches', a.fiche_id).nom, fiche_insta: trouver('fiches', a.fiche_id).insta })),
        reponses: t.reponses.filter((r) => a_moi.includes(trouver('avis', r.avis_id).fiche_id)).map(date),
        signalements_et_contestations: t.signalements.filter((s) => s.reporter_id === uid)
          .map((s) => date(garder('id', 'fiche_id', 'avis_id', 'conteste', 'motif', 'motif_contestation', 'detail', 'statut', 'created_at', 'traite_le')(s))),
        recuperations: t.claims.filter((c) => c.user_id === uid).map(sans('user_id')),
        liens_proposes: t.liens.filter((l) => l.propose_par === uid).map(sans('propose_par')),
        blocages: t.blocages.filter((b) => b.bloqueur_id === uid).map((b) => ({ pseudo: trouver('profiles', b.bloque_id).pseudo, id: b.bloque_id, cree_le: b.created_at })),
        votes_utile: t.utiles.filter((v) => v.user_id === uid).map((v) => ({ avis_id: v.avis_id, cree_le: v.created_at ?? null })),
        retours: t.retours.filter((r) => r.user_id === uid).map(sans('user_id')),
        actions_recentes: t.actions.filter((a) => a.user_id === uid).map(garder('action', 'fait_le')),
        archives: { avis_retires: retires.map((a) => date(garder('retire_le', 'note', 'texte', 'role', 'created_at')(a))),
          fiches_retirees: archives('fiche').map(garder('retire_le', 'nom', 'insta')),
          reponses_retirees: archives('reponse').map((r) => date(garder('retire_le', 'avis_id', 'texte', 'created_at')(r))) },
        non_inclus: ['signalements_recus', 'exclusion_du_top', 'demandes_de_retrait', 'journaux_de_connexion'],
      };
    },
    // v7_retours
    envoyer_retour: ({ p_texte, p_ecran = null, p_appareil = null }, { uid }) => {
      const net = (x) => (x ?? '').replace(/[\u0001-\u001F\u007F-\u009F\u061C\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/g, '').slice(0, 100).trim() || null;
      const texte = (p_texte ?? '').replace(/[\u0001-\u0008\u000B-\u001F\u007F-\u009F\u061C\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/g, '').trim();
      if (t.expulsions.some((e) => e.user_id === uid)) refuser('expulse');
      if (!texte) refuser('texte_requis');
      if ([...texte].length > 2000) refuser('texte_trop_long');
      const ecran = net((p_ecran ?? '').split('?')[0].split('#')[0]);
      // Un double appui ne compte qu'une fois.
      if (t.retours.some((r) => r.user_id === uid && r.texte === texte && r.ecran === ecran && Date.now() - new Date(r.created_at) < 600000)) return;
      limiter(uid, 'retour', 20);
      t.retours.push({ id: nouvelId(), user_id: uid, texte, ecran, appareil: net(p_appareil), created_at: maintenant(), lu_le: null });
    },
    lister_retours: (_, { uid }) => {
      if (!estAdmin(uid)) refuser('interdit');
      return t.retours.map(({ user_id, ...r }) => ({ ...r, pseudo: trouver('profiles', user_id).pseudo }))
        .sort((a, b) => Number(!!a.lu_le) - Number(!!b.lu_le) || b.created_at.localeCompare(a.created_at));
    },
    marquer_retour_lu: ({ p_id }, { uid }) => {
      if (!estAdmin(uid)) refuser('interdit');
      (trouver('retours', p_id) ?? refuser('introuvable')).lu_le ??= maintenant();
    },
    // v6_identites
    mes_fiches: (_, { uid }) => t.fiches.filter((f) => f.owner_id === uid).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((f) => f.id),
    admin_moi: (_, { uid }) => estAdmin(uid),
    chercher_villes: ({ p_texte }) => {
      const m = sansAccents(p_texte.trim());
      const debut = (v) => sansAccents(v.nom).startsWith(m);
      return m.length < 2 ? [] : t.villes.filter((v) => sansAccents(v.nom).includes(m))
        .sort((a, b) => debut(b) - debut(a) || b.population - a.population).slice(0, 10);
    },
    a_la_une: ({ p_ville_id }, { uid }) => avisVus(uid).filter((a) => publie(a) && a.note >= 4 && a.texte)
      .map((a) => ({ a, f: trouver('fiches', a.fiche_id) }))
      .filter(({ f }) => f.owner_id && f.dans_le_top && (!p_ville_id || f.ville_id === p_ville_id))
      .sort((x, y) => y.a.created_at.localeCompare(x.a.created_at)).slice(0, 30)
      .map(({ a, f }) => ({ id: a.id, note: a.note, texte: a.texte, role: a.role, relation: a.relation, qualites: a.qualites, created_at: a.created_at,
        pseudo: trouver('profiles', a.author_id).pseudo, fiche_id: f.id, nom: f.nom, insta: f.insta, ville: trouver('villes', f.ville_id)?.nom ?? null })),
    top_du_mois: topDuMois,
    stats_par_role: ({ p_fiche_id }, { uid }) => compter(avisPublies(uid, p_fiche_id).map((a) => a.role))
      .map(([role, nb]) => ({ role, moyenne: arrondi(moyenne(avisPublies(uid, p_fiche_id, role).map((a) => a.note))), nb })),
    qualites_de: ({ p_fiche_id, p_role }, { uid }) => compter(avisPublies(uid, p_fiche_id, p_role).flatMap((a) => a.qualites))
      .map(([qualite, nb]) => ({ qualite, nb })),
    repartition_de: ({ p_fiche_id, p_role }, { uid }) => Array.from({ length: 10 }, (_, i) => (i + 1) / 2)
      .map((note) => ({ note, nb: avisPublies(uid, p_fiche_id, p_role).filter((a) => a.note === note).length })),

    noter_v4: (args, { uid }) => noter(args, uid),
    utile: ({ p_avis_id, p_oui }, { uid }) => {
      if (expulse(uid)) refuser('expulse');
      const a = trouver('avis', p_avis_id) ?? refuser('introuvable');
      if (a.author_id === uid) refuser('auto_utile');
      if (!publie(a)) refuser('introuvable');
      retirer('utiles', (v) => v.avis_id !== p_avis_id || v.user_id !== uid);
      if (p_oui) limiter(uid, 'vote', 200);
      if (p_oui) t.utiles.push({ avis_id: p_avis_id, user_id: uid, created_at: maintenant() });
    },
    contester: ({ p_avis_id, p_motif, p_raison }, { uid }) => {
      if (expulse(uid)) refuser('expulse');
      if (trouver('fiches', trouver('avis', p_avis_id)?.fiche_id)?.owner_id !== uid) refuser('interdit');
      const detail = p_raison?.trim() || null;
      if (!detail && p_motif === 'autre') refuser('raison_requise');
      if (!['faux', 'pas_moi', 'prive', 'insultant', 'autre'].includes(p_motif)) contrainte('signalements', 'motif_contestation_check');
      const deja = t.signalements.find((s) => s.avis_id === p_avis_id && s.reporter_id === uid && s.conteste && s.statut === 'en_attente');
      if (deja) return void Object.assign(deja, { detail, motif_contestation: p_motif });
      limiter(uid, 'contestation', 20);
      t.signalements.push({ id: nouvelId(), fiche_id: null, avis_id: p_avis_id, motif: 'autre', detail, reporter_id: uid, statut: 'en_attente',
        created_at: maintenant(), conteste: true, motif_contestation: p_motif, traite_le: null, avis_signale: copie(p_avis_id), signaleur_recent: recent(uid) });
    },
    demander_claim: ({ p_fiche_id, p_insta }, { uid }) => {
      if (expulse(uid)) refuser('expulse');
      const f = trouver('fiches', p_fiche_id);
      if (!f || f.owner_id) refuser('non_recuperable');
      const insta = f.insta ? null : instaPropre(p_insta) ?? refuser('insta_requis');
      if (insta && t.instas_bloques.includes(insta)) refuser('fiche_bloquee');
      // Un autre @ : une nouvelle demande, avec un nouveau code, remplace l'ancienne.
      const enCours = (x) => x.fiche_id === f.id && x.user_id === uid && x.statut === 'en_attente';
      const meme = t.claims.find((x) => enCours(x) && x.insta === insta);
      if (meme) return meme.code;
      retirer('claims', (x) => !enCours(x));
      limiter(uid, 'recuperation', 5);
      const code = `EF34A${'BCDEF'[t.actions.filter((a) => a.user_id === uid && a.action === 'recuperation').length - 1]}`;
      t.claims.push({ id: nouvelId(), fiche_id: f.id, user_id: uid, code, statut: 'en_attente', created_at: maintenant(), insta });
      return code;
    },
    regler_top: ({ p_fiche_id, p_oui }, { uid }) => {
      if (expulse(uid)) refuser('expulse');
      const f = trouver('fiches', p_fiche_id);
      if (!f || f.owner_id !== uid) refuser('interdit');
      f.dans_le_top = p_oui;
    },
    supprimer_ma_fiche: ({ p_fiche_id }, { uid }) => {
      const f = trouver('fiches', p_fiche_id);
      if (!f || f.owner_id !== uid) refuser('interdit');
      if (f.insta) t.instas_bloques.push(f.insta);
      effacerFiche(f.id);
    },
    supprimer_mon_compte: (_, { uid }) => {
      t.fiches.filter((f) => f.owner_id === uid).forEach((f) => { if (f.insta) t.instas_bloques.push(f.insta); effacerFiche(f.id); });
      effacerCompte(uid);
    },

    traiter_signalement: ({ p_id, p_supprimer }, { uid }) => {
      admin(uid);
      const s = t.signalements.find((x) => x.id === p_id && x.statut === 'en_attente') ?? refuser('introuvable');
      if (!p_supprimer) {
        t.signalements.filter((x) => x.id === p_id || (x.statut === 'en_attente' && s.avis_id && x.avis_id === s.avis_id && x.motif !== 'danger' && (s.conteste || !x.conteste)))
          .forEach((x) => Object.assign(x, { statut: 'rejete', traite_le: maintenant() }));
        majMasque(s.avis_id);
      } else if (s.avis_id) {
        archiver('avis', trouver('avis', s.avis_id), { ...s }, uid);
        s.statut = 'supprime'; // celui-ci est traité ; un autre danger reste dans la file
        effacerAvis(s.avis_id);
      } else {
        const f = trouver('fiches', s.fiche_id);
        archiver('fiche', f, s, uid);
        if (f.insta) t.instas_bloques.push(f.insta);
        effacerFiche(f.id);
      }
    },
    valider_claim: ({ p_claim_id, p_ok }, { uid }) => {
      admin(uid);
      const c = t.claims.find((x) => x.id === p_claim_id && x.statut === 'en_attente') ?? refuser('introuvable');
      if (p_ok) {
        const f = trouver('fiches', c.insta ? relier(c.fiche_id, c.insta) : c.fiche_id);
        if (f.owner_id) refuser('non_recuperable');
        f.owner_id = c.user_id;
        t.avis.filter((a) => a.fiche_id === f.id && a.author_id === c.user_id).forEach((a) => effacerAvis(a.id));
        t.claims.filter((x) => x.fiche_id === f.id && x.statut === 'en_attente').forEach((x) => { x.statut = 'rejete'; });
      }
      c.statut = p_ok ? 'valide' : 'rejete';
    },
    valider_lien: ({ p_lien_id, p_ok }, { uid }) => {
      admin(uid);
      const l = t.liens.find((x) => x.id === p_lien_id && x.statut === 'en_attente') ?? refuser('introuvable');
      if (p_ok) relier(l.fiche_id, l.insta);
      l.statut = p_ok ? 'valide' : 'rejete';
    },
    expulser: ({ p_user_id }, { uid }) => {
      admin(uid);
      if (estAdmin(p_user_id)) refuser('interdit');
      const p = trouver('profiles', p_user_id) ?? refuser('introuvable');
      if (!expulse(p.id)) t.expulsions.push({ user_id: p.id, par: uid, created_at: maintenant(), pseudo: p.pseudo });
      t.emails_bannis.push(emailNormal(trouver('comptes', p.id).email));
      t.avis.filter((a) => a.author_id === p.id).forEach((a) => { archiver('avis', a, { motif: 'expulsion' }, uid); a.masque = true; });
    },
    a_surveiller: (_, { uid }) => { admin(uid); return []; }, // aucun compte neuf ne domine dans les exemples
    exclure_du_top: ({ p_fiche_id, p_exclure }, { uid }) => {
      admin(uid);
      const mois = debutDuMois().slice(0, 7);
      retirer('exclusions_top', (e) => e.fiche_id !== p_fiche_id || e.mois !== mois);
      if (p_exclure) t.exclusions_top.push({ fiche_id: p_fiche_id, mois });
    },
    figer_palmares: (_, { uid }) => admin(uid),
  };

  // Tout ou rien, comme une transaction : une erreur annule ce qui a été écrit.
  function appeler(nom, args, uid) {
    appels.push({ nom, args });
    const f = rpc[nom] ?? (Object.hasOwn(RPC, nom) && !(avant && V6_IDENTITES.includes(nom)) ? RPC[nom] : null);
    if (!f) throw new ErreurBase(404, 'PGRST202', `Could not find the function public.${nom}(${Object.keys(args).join(', ')}) in the schema cache`);
    if (!uid && !rpc[nom] && !RPC_SANS_COMPTE.includes(nom)) throw new ErreurBase(401, '42501', `permission denied for function ${nom}`);
    const copie_ = structuredClone(t);
    try { return f(args, { uid, t }) ?? null; } catch (e) { t = copie_; throw e; }
  }

  // ——— Lire et écrire dans une table ———
  function ecrire(table, corps, uid, { fusionner }) {
    const interdit = () => { throw new ErreurBase(uid ? 403 : 401, '42501', `new row violates row-level security policy for table "${table}"`); };
    const l = [corps].flat().map((x) => { Object.keys(x).forEach((c) => colonne(table, c)); return { ...x }; });
    const ignores = new Set();
    for (const x of l) {
      if (!uid || expulse(uid)) interdit();
      x.created_at = maintenant();
      if (table === 'reponses') {
        if (trouver('fiches', trouver('avis', x.avis_id)?.fiche_id)?.owner_id !== uid) interdit();
        x.texte = filtrerTexte(x.texte);
        if ([...x.texte].length > 1000) contrainte('reponses', 'reponses_texte_check');
        const deja = t.reponses.find((r) => r.avis_id === x.avis_id);
        if (deja && !fusionner) doublon('reponses_pkey');
        retirer('reponses', (r) => r !== deja);
      } else if (table === 'blocages') {
        if (x.bloqueur_id !== uid) interdit();
        if (x.bloqueur_id === x.bloque_id) contrainte('blocages', 'blocages_check');
        if (t.blocages.some((b) => b.bloqueur_id === uid && b.bloque_id === x.bloque_id)) doublon('blocages_pkey');
        limiter(uid, 'blocage', 50);
      } else if (table === 'signalements') {
        if (x.reporter_id !== uid) interdit();
        if (!!x.fiche_id === !!x.avis_id) contrainte('signalements', 'signalements_check');
        if (!['harcelement', 'faux', 'mineur', 'cest_moi', 'autre', 'danger'].includes(x.motif)) {
          throw new ErreurBase(400, '22P02', `invalid input value for enum motif_signalement: "${x.motif}"`);
        }
        Object.assign(x, { id: nouvelId(), fiche_id: x.fiche_id ?? null, avis_id: x.avis_id ?? null, statut: 'en_attente', conteste: false, motif_contestation: null, traite_le: null, avis_signale: copie(x.avis_id), signaleur_recent: recent(uid) });
        // Le même envoi répété est ignoré.
        if (t.signalements.some((s) => s.statut === 'en_attente' && !s.conteste && ['reporter_id', 'motif', 'avis_id', 'fiche_id'].every((c) => s[c] === x[c])
          && (s.detail ?? null) === (x.detail ?? null))) { ignores.add(x); continue; }
        limiter(uid, x.motif === 'danger' ? 'danger' : 'signalement', 20);
      } else throw new ErreurBase(uid ? 403 : 401, '42501', `permission denied for table ${table}`);
      t[table].push(x);
      if (table === 'signalements') majMasque(x.avis_id, true);
    }
    return l.filter((x) => !ignores.has(x));
  }
  function effacer(table, l, uid) {
    if (table === 'avis') l = l.filter((a) => (a.author_id === uid && !expulse(uid)) || estAdmin(uid));
    else if (table === 'fiches') l = estAdmin(uid) ? l : [];
    else if (table === 'reponses') l = l.filter((r) => estAdmin(uid) || trouver('fiches', trouver('avis', r.avis_id).fiche_id).owner_id === uid);
    else if (table !== 'blocages') throw new ErreurBase(uid ? 403 : 401, '42501', `permission denied for table ${table}`);
    if (table === 'avis') l.forEach((a) => effacerAvis(a.id));
    else if (table === 'fiches') l.forEach((f) => effacerFiche(f.id));
    else if (table === 'reponses') {
      // Retirée par la modération : gardée un an (private.archiver_reponse).
      for (const r of l) {
        const a = trouver('avis', r.avis_id), f = trouver('fiches', a.fiche_id);
        if (!estAdmin(uid) || f.owner_id === uid) continue;
        const debut = `[Réponse] sous l'avis de ${trouver('profiles', a.author_id).pseudo} : « ${r.texte.slice(0, 80)}`;
        const s = t.signalements.filter((x) => x.fiche_id === f.id && x.detail?.startsWith(debut)).map((x) => completer('signalements', x));
        t.archives.push({ id: nouvelId(), type: 'reponse', objet_id: r.avis_id, signalement: s.at(-1) ?? null, retire_par: uid, retire_le: maintenant(),
          contenu: { avis_id: r.avis_id, texte: r.texte, created_at: r.created_at, fiche_id: f.id, fiche_nom: f.nom, fiche_insta: f.insta, owner_id: f.owner_id, signalements: s.length ? s : null } });
      }
      retirer('reponses', (r) => !l.some((x) => x.avis_id === r.avis_id));
    }
    else retirer('blocages', (b) => b.bloqueur_id !== uid || !l.some((x) => x.bloque_id === b.bloque_id));
    return l;
  }
  function table_(methode, table, params, entetes, corps, uid) {
    const prefere = entetes.prefer ?? '';
    const select = (params.get('select') ?? '*').replace(/\s/g, '');
    let l = lignes(table, uid);
    if (methode === 'POST') {
      l = ecrire(table, corps, uid, { fusionner: prefere.includes('merge-duplicates') });
      if (!prefere.includes('return=representation')) return { status: 201 };
    } else if (methode === 'DELETE') {
      l = effacer(table, filtrer(table, l, params, uid), uid);
      if (!prefere.includes('return=representation')) return { status: 204 };
    } else if (methode !== 'GET' && methode !== 'HEAD') {
      throw new ErreurBase(405, 'FAUSSE_BASE', `méthode non gérée par la fausse base : ${methode} ${table}`);
    } else l = ordonner(table, filtrer(table, l, params, uid), params.get('order'), uid);
    // Le total compte toutes les lignes trouvées ; il n'est donné que si on le demande.
    const total = prefere.includes('count=') ? l.length : '*';
    choisir(table, {}, select, uid); // une colonne inconnue est refusée même sans aucune ligne
    l = l.slice(0, Number(params.get('limit') ?? 1000)).map((x) => choisir(table, x, select, uid));
    const plage = { 'content-range': `${l.length ? `0-${l.length - 1}` : '*'}/${total}` };
    if (methode === 'HEAD') return { status: 200, entetes: plage };
    if ((entetes.accept ?? '').includes('pgrst.object')) {
      if (l.length !== 1) throw new ErreurBase(406, 'PGRST116', 'Cannot coerce the result to a single JSON object', `The result contains ${l.length} rows`);
      return { status: 200, corps: l[0] };
    }
    return { status: 200, corps: l, entetes: plage };
  }

  // ——— Les comptes (Supabase Auth) ———
  const utilisateur = (c) => ({ id: c.id, aud: 'authenticated', role: 'authenticated', email: c.email, app_metadata: {}, user_metadata: {}, created_at: ilYa(90) });
  function session(uid) {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const expires_at = Math.floor(Date.now() / 1000) + 99999;
    return {
      access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: uid, email: trouver('comptes', uid).email, role: 'authenticated', exp: expires_at })}.c2lnbmF0dXJl`,
      refresh_token: `r-${uid}`, token_type: 'bearer', expires_in: 99999, expires_at, user: utilisateur(trouver('comptes', uid)),
    };
  }
  function inscrire({ email, password, data = {} }) {
    if (password.length < 6) throw new ErreurAuth(422, 'weak_password', 'Password should be at least 6 characters.');
    if (t.comptes.some((c) => c.email === email.toLowerCase())) throw new ErreurAuth(422, 'user_already_exists', 'User already registered');
    const pseudo = data.pseudo ?? '';
    // private.handle_new_user : tout refus remonte avec ce seul message, sans la raison.
    if (data.majeur !== true || data.charte !== true || t.emails_bannis.includes(emailNormal(email)) || PSEUDO_RESERVE(pseudo) || !/^[a-zA-Z0-9_.]{3,20}$/.test(pseudo)
      || MOTS_INTERDITS.test(sansAccents(pseudo).replace(/[_.]/g, ' ')) || t.profiles.some((p) => p.pseudo.toLowerCase() === pseudo.toLowerCase())) {
      throw new ErreurAuth(500, 'unexpected_failure', 'Database error saving new user');
    }
    const id = nouvelId();
    t.comptes.push({ id, email: email.toLowerCase(), mot_de_passe: password, a_confirmer: confirmerCourriel });
    t.profiles.push({ id, pseudo, is_admin: false, created_at: maintenant() });
    t.accords.push({ user_id: id, version_textes: /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/.test(data.version_textes ?? '') ? data.version_textes : null, accepte_le: maintenant() });
    return confirmerCourriel ? utilisateur(trouver('comptes', id)) : session(id);
  }
  function compte(methode, chemin, params, corps, uid) {
    const moi = trouver('comptes', uid);
    switch (`${methode} ${chemin}`) {
      case 'POST signup': return { status: 200, corps: inscrire(corps) };
      case 'POST token': {
        const c = params.get('grant_type') === 'refresh_token' ? trouver('comptes', corps.refresh_token.slice(2))
          : t.comptes.find((x) => x.email === corps.email.toLowerCase() && x.mot_de_passe === corps.password);
        if (!c) throw new ErreurAuth(400, 'invalid_credentials', 'Invalid login credentials');
        if (c.a_confirmer) throw new ErreurAuth(400, 'email_not_confirmed', 'Email not confirmed');
        return { status: 200, corps: session(c.id) };
      }
      case 'POST recover': { // la réponse est la même que le compte existe ou non
        const c = t.comptes.find((x) => x.email === corps.email.toLowerCase());
        const s = c && session(c.id);
        if (c) courriels.push({ email: c.email, lien: `${params.get('redirect_to')}#access_token=${s.access_token}&expires_in=3600&refresh_token=${s.refresh_token}&token_type=bearer&type=recovery` });
        return { status: 200, corps: {} };
      }
      case 'POST logout': return { status: 204 };
      case 'GET user': case 'PUT user':
        if (!moi) throw new ErreurAuth(403, 'session_not_found', 'Session from session_id claim in JWT does not exist');
        if (methode === 'PUT' && corps.password) {
          if (corps.password === moi.mot_de_passe) throw new ErreurAuth(422, 'same_password', 'New password should be different from the old password.');
          if (corps.password.length < 6) throw new ErreurAuth(422, 'weak_password', 'Password should be at least 6 characters.');
          moi.mot_de_passe = corps.password;
        }
        return { status: 200, corps: utilisateur(moi) };
      default: throw new ErreurAuth(404, 'FAUSSE_BASE', `adresse non gérée par la fausse base : ${methode} auth/${chemin}`);
    }
  }

  // Répond à une requête de l'appli : { status, corps, entetes }.
  function repondre({ methode, url, entetes = {}, corps = null }) {
    const u = new URL(url);
    const jeton = (entetes.authorization ?? '').split('.')[1];
    let uid = null;
    try { uid = JSON.parse(Buffer.from(jeton, 'base64url').toString()).sub ?? null; } catch { /* clé publique : sans compte */ }
    const [, service, , ...reste] = u.pathname.split('/');
    try {
      if (service === 'auth') return compte(methode, reste.join('/'), u.searchParams, corps, uid);
      if (service === 'rest' && reste[0] === 'rpc') return { status: 200, corps: appeler(reste[1], corps ?? {}, uid) };
      if (service === 'rest') return table_(methode, reste[0], u.searchParams, entetes, corps, uid);
      throw new ErreurBase(404, 'FAUSSE_BASE', `adresse non gérée par la fausse base : ${methode} ${u.pathname}`);
    } catch (e) {
      if (!e.corps) throw e;
      return { status: e.status, corps: e.corps };
    }
  }

  return { repondre, session, appels, courriels, RPC, get tables() { return t; } };
}

module.exports = { creerBase, donnees, decouper, UID, MOT_DE_PASSE, COLONNES, QUALITES_DU_ROLE };
