// Un vrai PostgreSQL à la place de la fausse base : les requêtes de l'appli passent par les vraies migrations, les vrais
// droits et les vraies règles de sécurité par ligne. PostgreSQL local et jetable, jamais la base en ligne.
// Lancer : tests/navigateur/vraie-base.sh (il allume la base et rejoue les parcours de tests/navigateur).
// Traduit en SQL ce que l'appli demande à PostgREST. Même forme que creerBase (base-simulee.js) : repondre, session, tables.
/* eslint-env node */
const { spawnSync } = require('child_process');
const { createHash } = require('crypto');
const { donnees, decouper, MOT_DE_PASSE } = require('./base-simulee');

const psql = (base, sql) => {
  const r = spawnSync('psql', ['-XqAt', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose', '-U', 'maitre', base], {
    input: sql, encoding: 'utf8', maxBuffer: 64e6, env: { ...process.env, PGHOST: process.env.AVISE_PG, PGOPTIONS: '-c client_min_messages=error' },
  });
  if (r.error) throw r.error;
  if (!r.status) return r.stdout.trim();
  const [, code, message] = r.stderr.match(/ERROR:\s+(\w{5}): (.*)/) ?? [null, 'XX000', r.stderr];
  throw Object.assign(new Error(message), { code });
};
const lit = (x) => `'${String(x).replace(/'/g, "''")}'`;
const nom = (x) => { if (!/^\w+$/.test(x)) throw new Refus(400, 'PGRST100', `nom refusé : ${x}`); return `"${x}"`; };
class Refus extends Error {
  constructor(status, code, message, details = null) { super(message); this.status = status; this.corps = { code, details, hint: null, message }; }
}
class RefusAuth extends Error {
  constructor(status, error_code, msg) { super(msg); this.status = status; this.corps = { code: status, error_code, msg }; }
}

// Les ids courts des exemples (« f1 ») deviennent de vrais uuid dans la base, et redeviennent courts en sortie.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const courts = new Map();
const long = (id) => {
  if (id === null || id === undefined || UUID.test(id)) return id;
  const h = createHash('md5').update(String(id)).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20)}`;
};
const raccourcir = (texte) => texte.replace(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, (u) => courts.get(u) ?? u);

const VRAI_NOM = { instas_bloques: 'blocked_instas' };
const CATALOGUE = `select json_build_object(
  'colonnes', (select json_object_agg(t, c) from (select c.relname t, json_object_agg(a.attname, json_build_object('type', format_type(a.atttypid, null), 'calculee', a.attgenerated <> '')) c
    from pg_attribute a join pg_class c on c.oid = attrelid where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v') and attnum > 0 and not attisdropped group by 1) x),
  'cles', (select json_agg(json_build_object('nom', conname, 'type', contype, 'table', conrelid::regclass::text, 'vers', confrelid::regclass::text,
    'colonnes', (select json_agg(attname) from pg_attribute where attrelid = conrelid and attnum = any (conkey)))) from pg_constraint where connamespace = 'public'::regnamespace and contype in ('p', 'f', 'u')),
  'fonctions', (select json_agg(json_build_object('nom', proname, 'args', coalesce(proargnames[1:pronargs], '{}'), 'types', (select coalesce(json_agg(format_type(x, null) order by i), '[]') from unnest(proargtypes::oid[]) with ordinality u(x, i)),
    'facultatifs', pronargdefaults, 'ensemble', proretset, 'rien', prorettype = 'void'::regtype)) from pg_proc where pronamespace = 'public'::regnamespace))`;
let catalogue;
let suite = 0;

// Copie le modèle (toutes les migrations) et y met les personnes inventées de la fausse base, sans déclencher les règles.
function preparer(base, vide) {
  psql('postgres', `create database ${base} template avise;`);
  catalogue ??= JSON.parse(psql(base, CATALOGUE));
  const { comptes, actions, emails_bannis: _, ...tables } = donnees(vide); // eslint-disable-line no-unused-vars
  for (const l of Object.values(tables)) for (const x of l) for (const v of Object.values(x)) if (typeof v === 'string' && !UUID.test(v) && v.length < 30) courts.set(long(v), v);
  const lignes = Object.entries(tables).map(([t, l]) => {
    if (!l.length) return '';
    const table = VRAI_NOM[t] ?? t;
    const cols = Object.keys(l[0]).filter((c) => catalogue.colonnes[table][c] && !catalogue.colonnes[table][c].calculee);
    return `insert into public.${table} (${cols.map(nom)}) select ${cols.map(nom)} from json_populate_recordset(null::public.${table}, ${lit(JSON.stringify(l.map((x) => versBase(table, x))))});`;
  });
  psql(base, `begin; set local session_replication_role = replica;
    truncate ${Object.keys(catalogue.colonnes).filter((t) => t !== 'fiche_stats').map((t) => `public.${t}`)}, auth.users, private.actions, private.fiches_createurs cascade;
    insert into auth.users (id, email, raw_user_meta_data) select id, email, '{}' from json_to_recordset(${lit(JSON.stringify(comptes.map((c) => ({ id: long(c.id), email: c.email }))))}) x(id uuid, email text);
    ${lignes.join('\n')} commit;`);
  return comptes;
}
const estUuid = (table, c) => catalogue.colonnes[table]?.[c]?.type === 'uuid';
const versBase = (table, x) => Object.fromEntries(Object.entries(x).map(([c, v]) => [c, estUuid(table, c) ? long(v) : v]));

// ——— select=…, y compris les tables liées ———
function relation(table, cible, precision) {
  const cles = catalogue.cles.filter((c) => c.type === 'f' && c.vers !== '-');
  const choix = [
    ...cles.filter((c) => c.table === table && c.vers === cible).map((c) => ({ c, un: true })),
    ...cles.filter((c) => c.table === cible && c.vers === table)
      .map((c) => ({ c, inverse: true, un: catalogue.cles.some((k) => 'pu'.includes(k.type) && k.table === cible && String(k.colonnes) === String(c.colonnes)) })),
    // Une table de liaison (sa clé primaire est faite des deux liens) compte aussi, comme dans PostgREST.
    ...cles.filter((a) => a.vers === table && cles.some((b) => b !== a && b.table === a.table && b.vers === cible
      && catalogue.cles.some((k) => k.type === 'p' && k.table === a.table && [a, b].every((f) => k.colonnes.includes(f.colonnes[0])))))
      .map((c) => ({ c, liaison: true })),
  ].filter(({ c }) => !precision || c.nom === precision || String(c.colonnes) === precision);
  if (!choix.length) throw new Refus(400, 'PGRST200', `Could not find a relationship between '${table}' and '${cible}' in the schema cache`);
  if (choix.length > 1) throw new Refus(300, 'PGRST201', `Could not embed because more than one relationship was found for '${table}' and '${cible}'`);
  return choix[0];
}
function choisir(table, a, select, n = 0) {
  return decouper(select).map((m) => {
    if (m === '*') return `${a}.*`;
    const lie = m.match(/^(?:(\w+):)?(\w+)(?:!(\w+))?\((.*)\)$/);
    if (!lie) {
      const [, alias, c] = m.match(/^(?:(\w+):)?(\w+)$/) ?? [];
      if (!c) throw new Refus(400, 'PGRST100', `"failed to parse select parameter (${select})"`);
      return `${a}.${nom(c)} as ${nom(alias ?? c)}`;
    }
    const [, alias, cible, precision, dedans] = lie, b = `l${n + 1}`;
    const { c, un, inverse } = relation(table, cible, precision);
    const lien = inverse ? `${b}.${nom(c.colonnes[0])} = ${a}.id` : `${b}.id = ${a}.${nom(c.colonnes[0])}`;
    const requete = `select ${choisir(cible, b, dedans, n + 1)} from public.${nom(cible)} ${b} where ${lien}`;
    return `(select ${un ? 'row_to_json(z)' : "coalesce(json_agg(z), '[]')"} from (${requete}) z) as ${nom(alias ?? cible)}`;
  }).join(', ');
}
function filtres(table, a, params) {
  const l = [];
  for (const [cle, valeur] of params) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(cle)) continue;
    const [, non, op, x] = valeur.match(/^(not\.)?(\w+)\.([\s\S]*)$/) ?? [];
    const v = (y) => lit(estUuid(table, cle) ? long(y) : y), c = `${a}.${nom(cle)}`;
    const ecrit = {
      eq: () => `${c} = ${v(x)}`, neq: () => `${c} <> ${v(x)}`, gt: () => `${c} > ${v(x)}`, gte: () => `${c} >= ${v(x)}`, lt: () => `${c} < ${v(x)}`, lte: () => `${c} <= ${v(x)}`,
      ilike: () => `${c} ilike ${v(x.replace(/\*/g, '%'))}`,
      is: () => { if (!/^(null|true|false)$/.test(x)) throw new Refus(400, 'PGRST100', x); return `${c} is ${x}`; },
      in: () => `${c} in (${x.slice(1, -1).split(',').map((y) => v(y.replace(/^"|"$/g, '')))})`,
    }[op];
    if (!ecrit) throw new Refus(400, 'FAUSSE_BASE', `filtre non traduit : ${cle}=${valeur}`);
    l.push(`${non ? 'not ' : ''}(${ecrit()})`);
  }
  return l.length ? ` where ${l.join(' and ')}` : '';
}

function creerVraieBase({ vide = false, confirmerCourriel = false } = {}) {
  const base = `essai_${process.pid}_${++suite}`;
  const comptes = preparer(base, vide);
  const courriels = [], appels = [];
  let photo = null; // les tables telles que lues par un essai, pour reporter ce qu'il y change

  // Une requête, dans sa transaction, avec le rôle et l'identité de la personne : comme PostgREST.
  const executer = (uid, requete, { lecture = false, role } = {}) => {
    const claims = uid ? { sub: long(uid), role: 'authenticated' } : { role: 'anon' };
    try {
      return psql(base, `begin${lecture ? ' read only' : ''}; set local "request.jwt.claims" = ${lit(JSON.stringify(claims))}; set local role ${role ?? claims.role}; ${requete}; commit;`);
    } catch (e) {
      if (!e.code || e.corps) throw e;
      const status = e.code === '42501' ? (uid ? 403 : 401) : ['23505', '23503'].includes(e.code) ? 409 : 400;
      throw new Refus(status, e.code, e.message);
    }
  };
  const lireJson = (t) => (t ? JSON.parse(raccourcir(t)) : null);

  function reporter() {
    if (!photo) return;
    for (const [t, l] of Object.entries(photo.vues)) l.forEach((x, i) => {
      const avant = JSON.parse(photo.avant)[t][i];
      const cols = Object.keys(x).filter((c) => JSON.stringify(x[c]) !== JSON.stringify(avant[c]));
      if (!cols.length) return;
      const table = VRAI_NOM[t] ?? t;
      psql(base, `set session_replication_role = replica; update public.${table} t set (${cols.map(nom)}) = (select ${cols.map((c) => `n.${nom(c)}`)} from json_populate_record(null::public.${table}, ${lit(JSON.stringify(versBase(table, x)))}) n where true) where t.id = ${lit(estUuid(table, 'id') ? long(x.id) : x.id)}`);
    });
    photo = null;
  }

  function table_(methode, table, params, entetes, corps, uid) {
    if (!catalogue.colonnes[table]) throw new Refus(404, 'PGRST205', `Could not find the table 'public.${table}' in the schema cache`);
    const prefere = entetes.prefer ?? '', rendre = prefere.includes('return=representation');
    const select = (params.get('select') ?? '*').replace(/\s/g, ''), ou = filtres(table, 'a', params);
    let l, total = '*';
    if (methode === 'POST') {
      const lignes = [corps].flat(), cols = Object.keys(lignes[0]);
      const pk = catalogue.cles.find((c) => c.type === 'p' && c.table === table).colonnes;
      const ecrire = `insert into public.${nom(table)} (${cols.map(nom)}) select ${cols.map(nom)} from json_populate_recordset(null::public.${nom(table)}, ${lit(JSON.stringify(lignes.map((x) => versBase(table, x))))})`
        + (prefere.includes('merge-duplicates') ? ` on conflict (${pk.map(nom)}) do update set ${cols.map((c) => `${nom(c)} = excluded.${nom(c)}`)}` : '');
      if (!rendre) { executer(uid, ecrire); return { status: 201 }; }
      l = lireJson(executer(uid, `with a as (${ecrire} returning ${select === '*' ? '*' : select.split(',').map(nom)}) select coalesce(json_agg(a), '[]') from a`));
    } else if (methode === 'DELETE') {
      const effacer = `delete from public.${nom(table)} a${ou}`;
      if (!rendre) { executer(uid, effacer); return { status: 204 }; }
      l = lireJson(executer(uid, `with a as (${effacer} returning ${select.split(',').map((c) => `a.${nom(c)}`)}) select coalesce(json_agg(a), '[]') from a`));
    } else if (methode === 'GET' || methode === 'HEAD') {
      const ordre = (params.get('order') ?? '').split(',').filter(Boolean).map((o) => { const [c, ...sens] = o.split('.'); return `a.${nom(c)} ${sens.includes('desc') ? 'desc' : 'asc'}`; });
      const de = `from public.${nom(table)} a${ou}`, limite = Number(params.get('limit') ?? 1000);
      const r = lireJson(executer(uid, `select json_build_object('l', (select coalesce(json_agg(z), '[]') from (select ${choisir(table, 'a', select)} ${de}${ordre.length ? ` order by ${ordre}` : ''} limit ${limite}) z)`
        + `${prefere.includes('count=') ? `, 'n', (select count(*) from (select 1 ${de}) y)` : ''})`, { lecture: true }));
      l = r.l; total = r.n ?? '*';
    } else throw new Refus(405, 'FAUSSE_BASE', `méthode non traduite : ${methode} ${table}`);
    const plage = { 'content-range': `${l.length ? `0-${l.length - 1}` : '*'}/${total}` };
    if (methode === 'HEAD') return { status: 200, entetes: plage };
    if ((entetes.accept ?? '').includes('pgrst.object')) {
      if (l.length !== 1) throw new Refus(406, 'PGRST116', 'Cannot coerce the result to a single JSON object', `The result contains ${l.length} rows`);
      return { status: 200, corps: l[0] };
    }
    return { status: 200, corps: l, entetes: plage };
  }

  function appeler(fonction, args, uid) {
    appels.push({ nom: fonction, args });
    const donnes = Object.keys(args);
    const f = catalogue.fonctions.filter((x) => x.nom === fonction && donnes.every((d) => x.args.includes(d))
      && x.args.slice(0, x.args.length - x.facultatifs).every((a) => donnes.includes(a)));
    if (!f.length) throw new Refus(404, 'PGRST202', `Could not find the function public.${fonction}(${donnes.join(', ')}) in the schema cache`);
    if (f.length > 1) throw new Refus(300, 'PGRST203', `Could not choose the best candidate function for ${fonction}`);
    const type = (d) => f[0].types[f[0].args.indexOf(d)];
    const valeurs = lit(JSON.stringify(Object.fromEntries(donnes.map((d) => [d, type(d) === 'uuid' ? long(args[d]) : args[d]]))));
    const appel = `public.${nom(fonction)}(${donnes.map((d) => `${nom(d)} => (select v.x from json_to_record(${valeurs}) r(${nom(d)} ${type(d)}), lateral (select r.${nom(d)} x) v)`)})`;
    const texte = executer(uid, f[0].ensemble ? `select coalesce(json_agg(z), '[]') from ${appel} z` : f[0].rien ? `select ${appel}` : `select to_json(${appel})`);
    return f[0].rien ? null : lireJson(texte);
  }

  const trouver = (id) => comptes.find((c) => c.id === id && psql(base, `select 1 from auth.users where id = ${lit(long(id))}`));
  const utilisateur = (c) => ({ id: c.id, aud: 'authenticated', role: 'authenticated', email: c.email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
  function session(uid) {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), expires_at = Math.floor(Date.now() / 1000) + 99999;
    return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: uid, email: comptes.find((c) => c.id === uid).email, role: 'authenticated', exp: expires_at })}.c2lnbmF0dXJl`,
      refresh_token: `r-${uid}`, token_type: 'bearer', expires_in: 99999, expires_at, user: utilisateur(comptes.find((c) => c.id === uid)) };
  }
  function compte(quoi, params, corps, uid) {
    const moi = uid && trouver(uid);
    if (quoi === 'POST signup') {
      if (corps.password.length < 6) throw new RefusAuth(422, 'weak_password', 'Password should be at least 6 characters.');
      const email = corps.email.toLowerCase();
      if (psql(base, `select 1 from auth.users where email = ${lit(email)}`)) throw new RefusAuth(422, 'user_already_exists', 'User already registered');
      let id;
      try { id = executer(null, `insert into auth.users (email, raw_user_meta_data) values (${lit(email)}, ${lit(JSON.stringify(corps.data ?? {}))}) returning id`, { role: 'supabase_auth_admin' }); }
      catch { throw new RefusAuth(500, 'unexpected_failure', 'Database error saving new user'); }
      comptes.push({ id, email, mot_de_passe: corps.password, a_confirmer: confirmerCourriel });
      return { status: 200, corps: confirmerCourriel ? utilisateur(comptes.at(-1)) : session(id) };
    }
    if (quoi === 'POST token') {
      const c = params.get('grant_type') === 'refresh_token' ? trouver(corps.refresh_token.slice(2)) : comptes.find((x) => x.email === corps.email.toLowerCase() && x.mot_de_passe === corps.password && trouver(x.id));
      if (!c) throw new RefusAuth(400, 'invalid_credentials', 'Invalid login credentials');
      if (c.a_confirmer) throw new RefusAuth(400, 'email_not_confirmed', 'Email not confirmed');
      return { status: 200, corps: session(c.id) };
    }
    if (quoi === 'POST recover') {
      const c = comptes.find((x) => x.email === corps.email.toLowerCase()), s = c && session(c.id);
      if (c) courriels.push({ email: c.email, lien: `${params.get('redirect_to')}#access_token=${s.access_token}&expires_in=3600&refresh_token=${s.refresh_token}&token_type=bearer&type=recovery` });
      return { status: 200, corps: {} };
    }
    if (quoi === 'POST logout') return { status: 204 };
    if (!/^(GET|PUT) user$/.test(quoi)) throw new RefusAuth(404, 'FAUSSE_BASE', `adresse non traduite : ${quoi}`);
    if (!moi) throw new RefusAuth(403, 'session_not_found', 'Session from session_id claim in JWT does not exist');
    if (quoi === 'PUT user' && corps.password) {
      if (corps.password === moi.mot_de_passe) throw new RefusAuth(422, 'same_password', 'New password should be different from the old password.');
      if (corps.password.length < 6) throw new RefusAuth(422, 'weak_password', 'Password should be at least 6 characters.');
      moi.mot_de_passe = corps.password;
    }
    return { status: 200, corps: utilisateur(moi) };
  }

  function repondre({ methode, url, entetes = {}, corps = null }) {
    reporter();
    const u = new URL(url);
    let uid = null;
    try { uid = JSON.parse(Buffer.from((entetes.authorization ?? '').split('.')[1], 'base64url').toString()).sub ?? null; } catch { /* clé publique : sans compte */ }
    const [, service, , ...reste] = u.pathname.split('/');
    try {
      if (service === 'auth') return compte(`${methode} ${reste.join('/')}`, u.searchParams, corps, uid);
      if (reste[0] === 'rpc') return { status: 200, corps: appeler(reste[1], corps ?? {}, uid) };
      return table_(methode, reste[0], u.searchParams, entetes, corps, uid);
    } catch (e) {
      if (!e.corps) throw e;
      return { status: e.status, corps: e.corps };
    }
  }

  return {
    repondre, session, appels, courriels,
    fermer: () => psql('postgres', `drop database if exists ${base} with (force);`),
    // Toute la base, vue par son propriétaire. Un changement fait par l'essai est écrit avant la requête suivante.
    get tables() {
      reporter();
      const noms = Object.keys(catalogue.colonnes).filter((t) => t !== 'fiche_stats');
      const texte = raccourcir(psql(base, `select json_build_object(${noms.map((t) => `${lit(t)}, (select coalesce(json_agg(x${catalogue.colonnes[t].created_at ? ' order by x.created_at' : ''}), '[]') from public.${t} x)`)})`));
      photo = { avant: texte, vues: JSON.parse(texte) };
      return photo.vues;
    },
  };
}

module.exports = { creerVraieBase, MOT_DE_PASSE };
