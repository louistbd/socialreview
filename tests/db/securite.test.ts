/** @jest-environment node */
// Ce qu'un utilisateur malin ne doit pas pouvoir faire avec la clé publique et son propre compte.
import { adminClient, anonClient, cleanup, insta, makeUser, TestUser } from './helpers';

jest.setTimeout(60000);
let A: TestUser, B: TestUser;

beforeAll(async () => {
  [A, B] = await Promise.all([makeUser('sa'), makeUser('sb')]);
});
afterAll(cleanup);

const noter = (c: TestUser, args: Record<string, unknown> = {}) =>
  // v4 : on note dans un rôle ; l'ancienne RPC noter refuse tout (role_requis).
  c.rpc('noter_v4', {
    p_fiche_id: null, p_nom: 't_Sec', p_insta: insta(), p_ville_id: null,
    p_adulte: true, p_note: 4, p_texte: null, p_role: 'coloc', p_qualites: [], ...args,
  });

test('on ne peut pas se rendre admin ni changer de pseudo', async () => {
  await A.from('profiles').update({ is_admin: true }).eq('id', A.uid);
  await A.from('profiles').update({ pseudo: 'loxis' }).eq('id', A.uid);
  await A.from('profiles').upsert({ id: A.uid, pseudo: 't_x', is_admin: true });
  const { data } = await adminClient().from('profiles').select('pseudo, is_admin').eq('id', A.uid).single();
  expect(data!.is_admin).toBe(false);
  expect(data!.pseudo).toMatch(/^t_sa_/);
});

test("on ne voit pas les codes de récupération des autres", async () => {
  const { data: fiche } = await noter(A);
  expect((await B.rpc('demander_claim', { p_fiche_id: fiche })).error).toBeNull();
  expect((await A.from('claims').select('code')).data).toEqual([]);
  expect((await anonClient().from('claims').select('code')).data ?? []).toEqual([]);
  const { data } = await A.from('fiches').select('claims(code)').eq('id', fiche).single();
  expect((data as unknown as { claims: unknown[] } | null)?.claims ?? []).toEqual([]);
});

test('pas de lecture ni d\'écriture directe des tables protégées', async () => {
  const { data: fiche } = await noter(A);
  expect((await A.from('fiches').insert({ nom: 't_direct', region: 'Bretagne', adulte: true })).error).not.toBeNull();
  await A.from('fiches').update({ owner_id: A.uid }).eq('id', fiche);
  await A.from('avis').update({ note: 1 }).eq('fiche_id', fiche);
  const { data: f } = await adminClient().from('fiches').select('owner_id').eq('id', fiche).single();
  expect(f!.owner_id).toBeNull();
  const { data: a } = await adminClient().from('avis').select('note').eq('fiche_id', fiche).single();
  expect(a!.note).toBe(4);
  expect((await A.from('claims').insert({ fiche_id: fiche, user_id: A.uid, code: 'AAAAAA' })).error).not.toBeNull();
  expect((await A.from('blocked_instas').select('insta')).error).not.toBeNull();
  expect((await A.from('blocked_instas').insert({ insta: insta() })).error).not.toBeNull();
  expect((await A.from('fiches').delete({ count: 'exact' }).eq('id', fiche)).count).toBe(0);
});

test('sans compte, aucune action', async () => {
  const anon = anonClient();
  expect((await anon.rpc('noter', {
    p_fiche_id: null, p_nom: 't_anon', p_insta: null, p_region: 'Bretagne', p_adulte: true, p_note: 5, p_texte: null,
  })).error).not.toBeNull();
  expect((await anon.from('signalements').insert({ fiche_id: crypto.randomUUID(), motif: 'autre', reporter_id: A.uid })).error).not.toBeNull();
});

test("on ne signale pas au nom de quelqu'un d'autre", async () => {
  const { data: fiche } = await noter(A);
  expect((await A.from('signalements').insert({ fiche_id: fiche, motif: 'autre', reporter_id: B.uid })).error).not.toBeNull();
});

test("seul le propriétaire de la fiche répond aux avis", async () => {
  const { data: fiche } = await noter(A);
  const { data: avis } = await A.from('avis').select('id').eq('fiche_id', fiche).single();
  expect((await B.from('reponses').insert({ avis_id: avis!.id, texte: 'usurpation' })).error).not.toBeNull();
  expect((await A.from('reponses').insert({ avis_id: avis!.id, texte: 'usurpation' })).error).not.toBeNull();

  await adminClient().from('fiches').update({ owner_id: B.uid }).eq('id', fiche);
  expect((await B.from('reponses').insert({ avis_id: avis!.id, texte: 'merci' })).error).toBeNull();
  expect((await A.from('reponses').delete({ count: 'exact' }).eq('avis_id', avis!.id)).count).toBe(0);
});

test("les fonctions admin refusent un simple compte", async () => {
  expect((await A.rpc('traiter_signalement', { p_id: crypto.randomUUID(), p_supprimer: true })).error?.message).toBe('interdit');
  expect((await A.rpc('valider_claim', { p_claim_id: crypto.randomUUID(), p_ok: true })).error?.message).toBe('interdit');
});
