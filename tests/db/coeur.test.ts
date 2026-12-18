/** @jest-environment node */
// Cœur v2 : villes, demi-étoiles, modération forte.
import { adminClient, anonClient, cleanup, insta, makeUser, TestUser, uniq } from './helpers';

jest.setTimeout(120000);
let A: TestUser, B: TestUser, C: TestUser, ADM: TestUser;
let montreal: number;

beforeAll(async () => {
  [A, B, C, ADM] = await Promise.all([makeUser('ca'), makeUser('cb'), makeUser('cc'), makeUser('cadm')]);
  const { error } = await adminClient().from('profiles').update({ is_admin: true }).eq('id', ADM.uid);
  if (error) throw error;
  const { data } = await anonClient().rpc('chercher_villes', { p_texte: 'montreal' });
  montreal = data?.[0]?.id;
});
afterAll(cleanup);

const noter = (c: TestUser, args: Record<string, unknown> = {}) =>
  c.rpc('noter', {
    p_fiche_id: null, p_nom: 't_Coeur', p_insta: insta(), p_ville_id: montreal,
    p_adulte: true, p_note: 4, p_texte: null, ...args,
  });
const avisDe = async (fiche: string, auteur = A) =>
  (await adminClient().from('avis').select('id').eq('fiche_id', fiche).eq('author_id', auteur.uid).single()).data!.id as string;

// Fiche récupérée par `owner` (flux réel : demande puis validation admin).
async function ficheDe(owner: TestUser) {
  const { data: fiche } = await noter(ADM);
  await owner.rpc('demander_claim', { p_fiche_id: fiche });
  const { data: claim } = await owner.from('claims').select('id').eq('fiche_id', fiche).single();
  await ADM.rpc('valider_claim', { p_claim_id: claim!.id, p_ok: true });
  return fiche as string;
}

describe('villes', () => {
  test('recherche sans accents, la plus peuplée en premier', async () => {
    const { data, error } = await anonClient().rpc('chercher_villes', { p_texte: 'montreal' });
    expect(error).toBeNull();
    expect(data[0]).toMatchObject({ nom: 'Montréal', pays: 'CA' });
    const { data: q } = await anonClient().rpc('chercher_villes', { p_texte: 'QUEBEC' });
    expect(q.map((v: { nom: string }) => v.nom)).toContain('Québec');
  });

  test('texte trop court ou jokers : rien', async () => {
    expect((await anonClient().rpc('chercher_villes', { p_texte: 'a' })).data).toEqual([]);
    expect((await anonClient().rpc('chercher_villes', { p_texte: '%%' })).data).toEqual([]);
  });

  test('une nouvelle fiche a une ville, sans région', async () => {
    const { data: fiche, error } = await noter(A);
    expect(error).toBeNull();
    const { data } = await anonClient().from('fiches').select('region, ville:villes(nom)').eq('id', fiche).single();
    expect(data).toEqual({ region: null, ville: { nom: 'Montréal' } });
    expect((await noter(A, { p_ville_id: null, p_insta: null })).error?.message).toMatch(/fiches_lieu_check/);
  });
});

describe('demi-étoiles', () => {
  test('de 0,5 à 5 par pas de 0,5', async () => {
    expect((await noter(A, { p_note: 0.5 })).error).toBeNull();
    for (const n of [0, 0.3, 5.5]) expect((await noter(A, { p_note: n })).error).not.toBeNull();
  });

  test('la moyenne tient compte des demi-étoiles', async () => {
    const { data: fiche } = await noter(A, { p_note: 3.5 });
    await noter(B, { p_fiche_id: fiche, p_note: 4 });
    const { data } = await anonClient().from('fiche_stats').select('moyenne, nb').eq('fiche_id', fiche).single();
    expect(data).toEqual({ moyenne: 3.8, nb: 2 });
  });
});

describe('filtre', () => {
  test('insultes refusées partout, mots proches acceptés', async () => {
    expect((await noter(A, { p_texte: 'Quel CONNARD' })).error?.message).toBe('texte_interdit');
    expect((await noter(A, { p_texte: 'what a bitch' })).error?.message).toBe('texte_interdit');
    expect((await noter(A, { p_texte: "C'est un violeur" })).error?.message).toBe('texte_interdit');
    expect((await noter(A, { p_nom: 'Enculé Tom' })).error?.message).toBe('texte_interdit');
    // L'ancienne signature passe aussi par le filtre.
    expect((await A.rpc('noter', {
      p_fiche_id: null, p_nom: 't_Old', p_insta: insta(), p_region: 'Bretagne', p_adulte: true, p_note: 3, p_texte: 'salope',
    })).error?.message).toBe('texte_interdit');
    expect((await noter(A, { p_texte: 'Contrat respecté, super concert, classe.' })).error).toBeNull();
  });

  test('réponse filtrée', async () => {
    const fiche = await ficheDe(B);
    await noter(A, { p_fiche_id: fiche });
    const avis = await avisDe(fiche);
    expect((await B.from('reponses').insert({ avis_id: avis, texte: 'ta gueule connasse' })).error?.message).toBe('texte_interdit');
  });
});

test('limite de 10 nouveaux avis par jour, modifier reste possible', async () => {
  const U = await makeUser('lim');
  let derniere: string | null = null;
  for (let i = 0; i < 10; i++) {
    const r = await noter(U);
    expect(r.error).toBeNull();
    derniere = r.data;
  }
  expect((await noter(U)).error?.message).toBe('limite_jour');
  expect((await noter(U, { p_fiche_id: derniere, p_note: 2 })).error).toBeNull();
});

describe('signalements', () => {
  const signaler = (c: TestUser, avis_id: string, motif = 'faux') =>
    c.from('signalements').insert({ avis_id, motif, reporter_id: c.uid });

  test('masqué dès 3 signaleurs distincts, visible après rejet admin', async () => {
    const { data: fiche } = await noter(A, { p_note: 1 });
    const avis = await avisDe(fiche);
    for (let i = 0; i < 3; i++) await signaler(B, avis); // un seul signaleur ne suffit pas
    expect((await anonClient().from('avis').select('id').eq('id', avis)).data).toHaveLength(1);

    await signaler(C, avis);
    expect((await signaler(ADM, avis, 'danger')).error).toBeNull();
    expect((await anonClient().from('avis').select('id').eq('id', avis)).data).toEqual([]);
    expect((await anonClient().from('fiche_stats').select('nb').eq('fiche_id', fiche)).data).toEqual([]);
    expect((await A.from('avis').select('masque').eq('id', avis).single()).data).toEqual({ masque: true });
    expect((await ADM.from('avis').select('id').eq('id', avis)).data).toHaveLength(1);

    const { data: s } = await ADM.from('signalements').select('id').eq('avis_id', avis).limit(1).single();
    expect((await ADM.rpc('traiter_signalement', { p_id: s!.id, p_supprimer: false })).error).toBeNull();
    expect((await anonClient().from('avis').select('id').eq('id', avis)).data).toHaveLength(1);
    const { data: restants } = await ADM.from('signalements').select('id').eq('avis_id', avis).eq('statut', 'en_attente');
    expect(restants).toEqual([]);
  });
});

test('bloquer : avis cachés au bloqueur, le bloqué ne note plus sa fiche', async () => {
  const fiche = await ficheDe(C);
  const autre = (await noter(B)).data;
  expect((await C.from('blocages').insert({ bloqueur_id: A.uid, bloque_id: B.uid })).error).not.toBeNull();
  expect((await C.from('blocages').insert({ bloqueur_id: C.uid, bloque_id: B.uid })).error).toBeNull();

  expect((await C.from('avis').select('id').eq('fiche_id', autre)).data).toEqual([]);
  expect((await A.from('avis').select('id').eq('fiche_id', autre)).data).toHaveLength(1);
  expect((await noter(B, { p_fiche_id: fiche })).error?.message).toBe('bloque');
  expect((await B.from('blocages').select('bloque_id')).data).toEqual([]);

  await C.from('blocages').delete().eq('bloque_id', B.uid);
  expect((await C.from('avis').select('id').eq('fiche_id', autre)).data).toHaveLength(1);
});

test('supprimer mon compte', async () => {
  expect((await anonClient().rpc('supprimer_mon_compte')).error).not.toBeNull();
  const U = await makeUser('del');
  const { data: fiche } = await noter(U);
  expect((await U.rpc('supprimer_mon_compte')).error).toBeNull();
  expect((await adminClient().from('profiles').select('id').eq('id', U.uid)).data).toEqual([]);
  expect((await adminClient().from('avis').select('id').eq('fiche_id', fiche)).data).toEqual([]);
  expect((await adminClient().auth.admin.getUserById(U.uid)).data.user).toBeNull();
  await adminClient().from('fiches').delete().eq('id', fiche);
});

test("inscription refusée sans la case « J'ai 18 ans ou plus »", async () => {
  for (const meta of [{}, { majeur: false }]) {
    const { data, error } = await adminClient().auth.admin.createUser({
      email: `t_${uniq()}@example.com`, password: `Pw-${uniq()}${uniq()}`,
      email_confirm: true, user_metadata: { pseudo: `t_min_${uniq()}`, ...meta },
    });
    if (data.user) await adminClient().auth.admin.deleteUser(data.user.id);
    expect(error).not.toBeNull();
  }
});

// En attente de la migration 20261217100004_durcissement, pas encore appliquée (accord de Louis).
test.skip('pseudo insultant refusé, même avec _ ou .', async () => {
  for (const pseudo of [`connard_${uniq()}`, `gros_connard${uniq().slice(0, 3)}`, `t.salope.${uniq()}`]) {
    const { data, error } = await adminClient().auth.admin.createUser({
      email: `t_${uniq()}@example.com`, password: `Pw-${uniq()}${uniq()}`,
      email_confirm: true, user_metadata: { pseudo, majeur: true },
    });
    if (data.user) await adminClient().auth.admin.deleteUser(data.user.id);
    expect(error).not.toBeNull();
  }
});
