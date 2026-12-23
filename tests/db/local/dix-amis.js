// Dix personnes en même temps, chacune sur sa connexion, sur le PostgreSQL jetable : inscriptions, mêmes fiches, avis croisés,
// réponses, signalements, suppressions. Cherche doublons, blocages, lenteurs et messages que l'appli ne traduit pas.
// Lancer : COMMANDE="node tests/db/local/dix-amis.js" bash tests/db/local/lancer.sh
/* eslint-env node */
const { spawn } = require('child_process');
const { messageErreur } = require('../../../src/lib/erreurs.ts');

const N = 10, LENT = 1500, MELANGE = 'lire, modifier, supprimer à la fois', DELAI_APPLI = 20000;
const lit = (x) => (x === null || x === undefined ? 'null' : typeof x === 'number' || typeof x === 'boolean' ? String(x) : `'${String(x).replace(/'/g, "''")}'`);
const rates = [], durees = [];
const verifier = (nom, ok, detail = '') => { console.log(ok ? 'ok   ' : 'ÉCHEC', nom, ok ? '' : detail); if (!ok) rates.push(nom); };

// Une connexion par demande. Toutes attendent la même heure de départ : elles se croisent vraiment.
const psql = (sql) => new Promise((fini) => {
  const p = spawn('psql', ['-XqAt', '-v', 'ON_ERROR_STOP=1', '-U', 'maitre', 'avise'], { env: { ...process.env, PGHOST: process.env.AVISE_PG, PGOPTIONS: '-c client_min_messages=error' } });
  let sortie = '', erreur = '';
  p.stdout.on('data', (d) => { sortie += d; }); p.stderr.on('data', (d) => { erreur += d; });
  p.on('close', (code) => fini({ ok: !code, valeur: sortie.trim(), erreur: erreur.match(/ERROR:\s+(.*)/)?.[1] ?? erreur.trim() }));
  p.stdin.end(sql);
});
const maitre = async (sql) => { const r = await psql(sql); if (!r.ok) throw new Error(r.erreur); return r.valeur; };
const nombre = async (sql) => Number(await maitre(sql));

// Comme src/lib/supabase.ts : ce que la base a annulé parce que deux envois se croisent repart, 3 fois au plus.
const CROISES = /deadlock detected|fiches_insta_key/;
let renvois = 0;
async function ensemble(etape, demandes) {
  const depart = Date.now() / 1000 + 0.6;
  const r = await Promise.all(demandes.map(async ({ uid, sql, role }) => {
    const claims = JSON.stringify(uid ? { sub: uid, role: 'authenticated' } : { role: 'anon' });
    const envoyer = () => psql(`select pg_sleep(greatest(0, ${depart} - extract(epoch from clock_timestamp()))) \\g /dev/null
      begin; set local "request.jwt.claims" = ${lit(claims)}; set local role ${role ?? (uid ? 'authenticated' : 'anon')}; ${sql}; commit;`);
    let x = await envoyer();
    for (let n = 0; n < 3 && CROISES.test(x.erreur); n++) {
      renvois++;
      await new Promise((suite) => setTimeout(suite, 100 + Math.random() * 400));
      x = await envoyer();
    }
    return { ...x, ms: Date.now() - depart * 1000 };
  }));
  durees.push([etape, Math.round(Math.max(...r.map((x) => x.ms)))]);
  // Tout refus doit avoir une phrase claire dans l'appli.
  for (const m of new Set(r.filter((x) => !x.ok).map((x) => x.erreur))) {
    // Supabase cache l'erreur de la base derrière cette phrase à l'inscription.
    const phrase = messageErreur({ message: /^inscription|pseudo/.test(etape) ? 'Database error saving new user' : m });
    console.log(`      ${etape} : refusé ${r.filter((x) => x.erreur === m).length} fois, « ${phrase} »`);
    if (/Quelque chose n'a pas marché|deadlock/.test(`${phrase}${m}`)) verifier(`${etape} : message compréhensible`, false, m);
  }
  return r;
}
const rang = [...Array(N).keys()];
const noter = (uid, { fiche, nom, insta, ville = 1, note = 4.5, texte, role = 'coloc' }) => ({ uid,
  sql: `select public.noter_v4(${lit(fiche)}, ${lit(nom)}, ${lit(insta)}, ${fiche ? 'null' : lit(ville)}, true, ${note}, ${lit(texte)}, ${lit(role)}, '{}')` });

(async () => {
  const ville = await nombre("insert into public.villes (id, nom, region, pays, population) values (900001, 'Paris', 'Île-de-France', 'FR', 2138551) returning id");
  // 1. Inscriptions, dont deux personnes qui veulent le même pseudo.
  const inscrire = (pseudo, courriel) => ({ role: 'supabase_auth_admin', sql: `insert into auth.users (email, raw_user_meta_data) values (${lit(courriel)}, ${lit(JSON.stringify({ pseudo, majeur: true, charte: true }))}) returning id` });
  const comptes = await ensemble('inscriptions', rang.map((i) => inscrire(`ami_${i}`, `ami${i}@example.com`)));
  const amis = comptes.map((x) => x.valeur);
  verifier('10 inscriptions en même temps', comptes.every((x) => x.ok), comptes.find((x) => !x.ok)?.erreur);
  const memes = await ensemble('même pseudo', [0, 1].map((i) => inscrire('le_meme', `meme${i}@example.com`)));
  verifier('même pseudo : un seul passe', memes.filter((x) => x.ok).length === 1);

  // 2. Tous notent la même nouvelle personne, avec son @, au même instant.
  const camille = await ensemble('même @ créé par 10 personnes', amis.map((u) => noter(u, { nom: 'Camille Inventée', insta: 'camille.inventee', ville })));
  verifier('même @ : tous réussissent', camille.every((x) => x.ok), camille.find((x) => !x.ok)?.erreur);
  verifier('même @ : une seule fiche, 10 avis', await nombre("select count(*) from public.fiches where insta = 'camille.inventee'") === 1
    && await nombre("select count(*) from public.avis a join public.fiches f on f.id = a.fiche_id where f.insta = 'camille.inventee'") === N);
  // Double envoi de la même personne, sur deux onglets.
  const deux = await ensemble('double envoi', [0, 0].map((i) => noter(amis[i], { nom: 'Noa Double', insta: 'noa.double', ville })));
  verifier('double envoi : un seul avis', deux.every((x) => x.ok) && await nombre("select count(*) from public.avis a join public.fiches f on f.id = a.fiche_id where f.insta = 'noa.double'") === 1, JSON.stringify(deux));
  // Sans @, la base ne peut pas savoir que c'est la même personne : l'écran le dit, la recherche montre la fiche existante.
  await ensemble('même nom sans @', amis.map((u) => noter(u, { nom: 'Sacha Sans Arobase', ville })));
  console.log(`      même nom sans @, au même instant : ${await nombre("select count(*) from public.fiches where nom = 'Sacha Sans Arobase'")} fiches (prévu : seul le @ relie)`);

  // 3. Chacun crée sa fiche, la récupère, puis les amis se notent les uns les autres, tous en même temps.
  // La fiche d'un ami est créée par le suivant : on ne se note pas soi-même.
  const siennes = (await ensemble('10 fiches différentes', rang.map((i) => noter(amis[(i + 1) % N], { nom: `Ami Numéro ${i}`, insta: `ami.numero.${i}`, ville })))).map((x) => x.valeur);
  await ensemble('récupérer sa fiche', rang.map((i) => ({ uid: amis[i], sql: `select public.demander_claim(${lit(siennes[i])}, null)` })));
  await maitre('update public.fiches f set owner_id = c.user_id from public.claims c where c.fiche_id = f.id');
  // 3 avis déjà partis pour tous (4 pour une personne) : la limite de 10 par 24 h arrive au 7e ami.
  let passes = 0, limites = 0;
  for (let k = 2; k < N; k++) {
    const r = await ensemble(`tour ${k - 1} d'avis croisés`, rang.map((i) => noter(amis[i], { fiche: siennes[(i + k - 1) % N === i ? (i + k) % N : (i + k - 1) % N], texte: `Très bien, tour ${k}.`, role: 'vendeur' })));
    passes += r.filter((x) => x.ok).length; limites += r.filter((x) => x.erreur === 'limite_jour').length;
    const autres = r.filter((x) => !x.ok && x.erreur !== 'limite_jour');
    if (autres.length) verifier(`tour ${k - 1} : refus attendus`, false, autres[0].erreur);
  }
  console.log(`      avis croisés : ${passes} publiés, ${limites} arrêtés par la limite de 10 par 24 h`);
  verifier('aucun avis en double', await nombre('select count(*) from (select 1 from public.avis group by fiche_id, author_id, role having count(*) > 1) x') === 0);
  verifier('jamais plus de 10 avis par personne', await nombre('select coalesce(max(n), 0) from (select count(*) n from public.avis where author_id = any (select id from public.profiles where pseudo like \'ami\\_%\') group by author_id) x') <= 10);
  verifier('personne ne se note', await nombre('select count(*) from public.avis a join public.fiches f on f.id = a.fiche_id where f.owner_id = a.author_id') === 0);

  // 4. Réponses, votes et signalements croisés.
  const recus = JSON.parse(await maitre(`select json_agg(x) from (select distinct on (f.id) a.id avis, a.author_id auteur, f.owner_id proprio from public.avis a join public.fiches f on f.id = a.fiche_id where f.id in (${siennes.map(lit)}) order by f.id, a.id) x`));
  const reponses = await ensemble('réponses', recus.flatMap((x) => [0, 1].map(() => ({ uid: x.proprio, sql: `insert into public.reponses (avis_id, texte) values (${lit(x.avis)}, 'Merci !') on conflict (avis_id) do update set texte = excluded.texte` }))));
  verifier('réponses : toutes passent, une par avis', reponses.every((x) => x.ok) && await nombre('select count(*) from public.reponses r join public.avis a on a.id = r.avis_id where a.fiche_id in (' + siennes.map(lit) + ')') === N, reponses.find((x) => !x.ok)?.erreur);
  const cible = recus[0], votants = amis.filter((u) => u !== cible.auteur);
  const votes = await ensemble('9 votes « utile » sur le même avis', votants.map((u) => ({ uid: u, sql: `select public.utile(${lit(cible.avis)}, true)` })));
  verifier('votes : tous comptés', votes.every((x) => x.ok) && await nombre(`select count(*) from public.utiles where avis_id = ${lit(cible.avis)}`) === N - 1, votes.find((x) => !x.ok)?.erreur);
  const signaux = await ensemble('9 signalements du même avis', votants.map((u) => ({ uid: u, sql: `insert into public.signalements (reporter_id, avis_id, motif) values (${lit(u)}, ${lit(cible.avis)}, 'faux')` })));
  verifier('signalements : tous reçus', signaux.every((x) => x.ok), signaux.find((x) => !x.ok)?.erreur);
  verifier('signalé par des comptes neufs : l’avis reste visible', await maitre(`select masque from public.avis where id = ${lit(cible.avis)}`) === 'f');

  // 5. Tout à la fois : lectures, modifications, suppressions d'avis et de comptes. C'est là que naissent les blocages.
  const melange = await ensemble(MELANGE, rang.flatMap((i) => [
    { uid: amis[i], sql: `select public.stats_par_role(${lit(siennes[(i + 1) % N])})` },
    { uid: amis[i], sql: `select public.a_la_une(${ville})` },
    { uid: amis[i], sql: 'select public.mes_donnees()' },
    noter(amis[i], { nom: 'Camille Inventée', insta: 'camille.inventee', ville, note: 3 }),
    i % 2 ? { uid: amis[i], sql: 'select public.supprimer_mon_compte()' } : { uid: amis[i], sql: `delete from public.avis where author_id = ${lit(amis[i])} and role = 'vendeur'` },
  ]));
  verifier('à la fois : aucun blocage visible', !melange.some((x) => /deadlock|lock timeout/.test(x.erreur)), melange.find((x) => /deadlock/.test(x.erreur))?.erreur);
  // Un avis envoyé pendant la suppression de son compte ne doit rien laisser derrière.
  const partis = amis.filter((_, i) => i % 2).map(lit);
  verifier('comptes supprimés : plus rien à eux', await nombre(`select (select count(*) from public.profiles where id in (${partis})) + (select count(*) from public.avis where author_id in (${partis})) + (select count(*) from public.fiches where owner_id in (${partis}))`) === 0);
  verifier('la fiche commune existe toujours', await nombre("select count(*) from public.fiches where insta = 'camille.inventee'") === 1);

  // Le mélange fait 30 effacements à la même milliseconde : PostgreSQL met 1 s à voir chaque blocage. Il doit finir avant le délai de l'appli.
  const pire = durees.reduce((a, b) => (b[1] > a[1] ? b : a)), lents = durees.filter(([e, ms]) => ms > (e === MELANGE ? DELAI_APPLI : LENT));
  verifier(`aucune étape au-delà de ${LENT} ms`, !lents.length, JSON.stringify(lents));
  console.log(`      le plus long : ${pire[0]}, ${pire[1]} ms ; ${renvois} envois croisés, renvoyés tout seuls`);
  console.log(rates.length ? `${rates.length} problème(s).` : 'Dix amis en même temps : tout tient.');
  process.exitCode = rates.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });
