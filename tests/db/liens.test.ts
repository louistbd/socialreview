/** @jest-environment node */
// Une fiche porte un nom, un @Insta ou les deux ; relier un nom à un @Insta passe par l'admin.
import { adminClient, anonClient, cleanup, insta, makeUser, TestUser } from './helpers';

jest.setTimeout(120000);
let A: TestUser, B: TestUser, C: TestUser, ADM: TestUser;
let montreal: number;

beforeAll(async () => {
  [A, B, C, ADM] = await Promise.all([makeUser('la'), makeUser('lb'), makeUser('lc'), makeUser('ladm')]);
  const { error } = await adminClient().from('profiles').update({ is_admin: true }).eq('id', ADM.uid);
  if (error) throw error;
  const { data } = await anonClient().rpc('chercher_villes', { p_texte: 'montreal' });
  montreal = data?.[0]?.id;
});
afterAll(cleanup);

const noter = (c: TestUser, args: Record<string, unknown> = {}) =>
  // v4 : on note dans un rôle ; l'ancienne RPC noter refuse tout (role_requis).
  c.rpc('noter_v4', {
    p_fiche_id: null, p_nom: 't_Lien', p_insta: null, p_ville_id: montreal,
    p_adulte: true, p_note: 4, p_texte: null, p_role: 'coloc', p_qualites: [], ...args,
  });
const fiche = async (id: string) =>
  (await adminClient().from('fiches').select('nom, insta, owner_id').eq('id', id).maybeSingle()).data;
const nbAvis = async (id: string) =>
  (await adminClient().from('avis').select('id').eq('fiche_id', id)).data!.length;

describe('nom, @Insta ou les deux', () => {
  test('@Insta seul, sans nom ni ville', async () => {
    const { data, error } = await noter(A, { p_nom: null, p_insta: insta(), p_ville_id: null });
    expect(error).toBeNull();
    expect(await fiche(data)).toMatchObject({ nom: null });
  });

  test('un nom vide compte comme absent', async () => {
    const { data, error } = await noter(A, { p_nom: '  ', p_insta: insta() });
    expect(error).toBeNull();
    expect((await fiche(data))!.nom).toBeNull();
  });

  test('ni nom ni @Insta : refusé', async () => {
    expect((await noter(A, { p_nom: '', p_insta: null })).error?.message).toMatch(/fiches_nom_ou_insta_check/);
  });

  test('nom seul : la ville reste obligatoire', async () => {
    expect((await noter(A, { p_ville_id: null })).error?.message).toMatch(/fiches_lieu_check/);
  });
});

describe('récupérer une fiche qui n’a qu’un nom', () => {
  test('sans @Insta : refusé ; avec : code, puis validation qui relie et donne la fiche', async () => {
    const { data: id } = await noter(A);
    expect((await B.rpc('demander_claim', { p_fiche_id: id })).error?.message).toBe('insta_requis');

    const i = insta();
    const { data: code, error } = await B.rpc('demander_claim', { p_fiche_id: id, p_insta: '@' + i.toUpperCase() });
    expect(error).toBeNull();
    expect(code).toMatch(/^[0-9A-F]{6}$/);
    const { data: claim } = await adminClient().from('claims').select('id, insta').eq('fiche_id', id).single();
    expect(claim!.insta).toBe(i);

    expect((await ADM.rpc('valider_claim', { p_claim_id: claim!.id, p_ok: true })).error).toBeNull();
    expect(await fiche(id)).toMatchObject({ nom: 't_Lien', insta: i, owner_id: B.uid });
  });

  test('@Insta qui a déjà sa fiche : les deux fiches n’en font plus qu’une', async () => {
    const i = insta();
    const { data: ficheInsta } = await noter(A, { p_nom: null, p_insta: i, p_ville_id: null });
    const { data: ficheNom } = await noter(A); // A a noté les deux : un seul avis doit rester
    await noter(C, { p_fiche_id: ficheNom });

    await B.rpc('demander_claim', { p_fiche_id: ficheNom, p_insta: i });
    const { data: claim } = await adminClient().from('claims').select('id').eq('fiche_id', ficheNom).single();
    expect((await ADM.rpc('valider_claim', { p_claim_id: claim!.id, p_ok: true })).error).toBeNull();

    expect(await fiche(ficheNom)).toBeNull();
    expect(await fiche(ficheInsta)).toMatchObject({ nom: 't_Lien', insta: i, owner_id: B.uid });
    expect(await nbAvis(ficheInsta)).toBe(2); // A une fois, C
  });

  test('@Insta bloqué : refusé dès la demande', async () => {
    const i = insta();
    await adminClient().from('blocked_instas').insert({ insta: i });
    const { data: id } = await noter(A);
    expect((await B.rpc('demander_claim', { p_fiche_id: id, p_insta: i })).error?.message).toBe('fiche_bloquee');
  });
});

describe('lien proposé par quelqu’un qui connaît les deux', () => {
  test('rien ne change avant la validation ; l’admin relie', async () => {
    const { data: id } = await noter(A);
    const i = insta();
    expect((await noter(B, { p_fiche_id: id, p_insta: i })).error).toBeNull();
    expect((await fiche(id))!.insta).toBeNull();

    const { data: lien } = await adminClient().from('liens').select('id, statut, propose_par').eq('fiche_id', id).single();
    expect(lien).toMatchObject({ statut: 'en_attente', propose_par: B.uid });
    expect((await B.from('liens').select('id').eq('fiche_id', id)).data).toEqual([]); // réservé à l'admin
    expect((await B.rpc('valider_lien', { p_lien_id: lien!.id, p_ok: true })).error?.message).toBe('interdit');

    expect((await ADM.rpc('valider_lien', { p_lien_id: lien!.id, p_ok: true })).error).toBeNull();
    expect((await fiche(id))!.insta).toBe(i);
  });

  test('refusé : la fiche reste telle quelle', async () => {
    const { data: id } = await noter(A);
    await noter(B, { p_fiche_id: id, p_insta: insta() });
    const { data: lien } = await adminClient().from('liens').select('id').eq('fiche_id', id).single();
    expect((await ADM.rpc('valider_lien', { p_lien_id: lien!.id, p_ok: false })).error).toBeNull();
    expect((await fiche(id))!.insta).toBeNull();
    expect((await adminClient().from('liens').select('statut').eq('id', lien!.id).single()).data!.statut).toBe('rejete');
  });

  test('fiche qui a déjà un @Insta : pas de proposition', async () => {
    const { data: id } = await noter(A, { p_insta: insta() });
    await noter(B, { p_fiche_id: id, p_insta: insta() });
    expect((await adminClient().from('liens').select('id').eq('fiche_id', id)).data).toEqual([]);
  });
});
