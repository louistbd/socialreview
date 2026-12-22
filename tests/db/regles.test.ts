/** @jest-environment node */
import { adminClient, anonClient, cleanup, insta, makeUser, TestUser, uniq } from './helpers';

jest.setTimeout(60000);
let A: TestUser, B: TestUser, ADM: TestUser;
let montreal: number;

beforeAll(async () => {
  [A, B, ADM] = await Promise.all([makeUser('a'), makeUser('b'), makeUser('adm')]);
  const { error } = await adminClient().from('profiles').update({ is_admin: true }).eq('id', ADM.uid);
  if (error) throw error;
  const { data } = await anonClient().rpc('chercher_villes', { p_texte: 'montreal' });
  montreal = data?.[0]?.id;
});
afterAll(cleanup);

const noter = (c: TestUser, args: Record<string, unknown> = {}) =>
  // v4 : on note dans un rôle ; l'ancienne RPC noter refuse tout (role_requis).
  c.rpc('noter_v4', {
    p_fiche_id: null, p_nom: 't_Tom', p_insta: null, p_ville_id: montreal,
    p_adulte: true, p_note: 5, p_texte: 'top', p_role: 'coloc', p_qualites: [], ...args,
  });

test('lecture possible sans compte', async () => {
  const { error } = await anonClient().from('fiches').select('id').limit(1);
  expect(error).toBeNull();
});

test("pas d'écriture directe d'avis, même connecté", async () => {
  const row = { fiche_id: crypto.randomUUID(), author_id: A.uid, note: 5 };
  expect((await anonClient().from('avis').insert(row)).error).not.toBeNull();
  expect((await A.from('avis').insert(row)).error).not.toBeNull();
});

test('pseudo de moins de 3 caractères refusé', async () => {
  const { error } = await adminClient().auth.admin.createUser({
    email: `t_${uniq()}@example.com`, password: `Pw-${uniq()}${uniq()}`,
    email_confirm: true, user_metadata: { pseudo: 'ab' },
  });
  expect(error).not.toBeNull();
});

test('même @Insta = même fiche', async () => {
  const i = insta();
  const r1 = await noter(A, { p_insta: i });
  const r2 = await noter(B, { p_insta: '@' + i.toUpperCase() });
  expect(r1.error).toBeNull();
  expect(r2.data).toBe(r1.data);
});

test("renoter modifie l'avis au lieu d'en créer un second", async () => {
  const i = insta();
  const { data: fiche } = await noter(A, { p_insta: i, p_note: 5 });
  await noter(A, { p_fiche_id: fiche, p_note: 2 });
  const { data } = await A.from('avis').select('note').eq('fiche_id', fiche).eq('author_id', A.uid);
  expect(data).toEqual([{ note: 2 }]);
});

test('valeurs invalides refusées', async () => {
  expect((await noter(A, { p_insta: insta(), p_adulte: false })).error).not.toBeNull();
  expect((await noter(A, { p_insta: insta(), p_note: 0 })).error).not.toBeNull();
  expect((await noter(A, { p_insta: insta(), p_note: 6 })).error).not.toBeNull();
  expect((await noter(A, { p_insta: insta(), p_texte: 'x'.repeat(1001) })).error).not.toBeNull();
});

test("on ne supprime pas l'avis de quelqu'un d'autre", async () => {
  const { data: fiche } = await noter(A, { p_insta: insta() });
  const del = await B.from('avis').delete({ count: 'exact' }).eq('fiche_id', fiche);
  expect(del.count).toBe(0);
  const { data } = await B.from('avis').select('id').eq('fiche_id', fiche);
  expect(data).toHaveLength(1);
});

test('récupération de fiche puis suppression qui bloque le @Insta', async () => {
  const i = insta();
  const { data: fiche } = await noter(A, { p_insta: i });
  await noter(B, { p_fiche_id: fiche });

  const { data: code } = await B.rpc('demander_claim', { p_fiche_id: fiche });
  expect(code).toMatch(/^[0-9A-F]{6}$/);
  const { data: claim } = await B.from('claims').select('id').eq('fiche_id', fiche).single();

  expect((await A.rpc('valider_claim', { p_claim_id: claim!.id, p_ok: true })).error?.message).toBe('interdit');
  expect((await ADM.rpc('valider_claim', { p_claim_id: claim!.id, p_ok: true })).error).toBeNull();

  const { data: f } = await adminClient().from('fiches').select('owner_id').eq('id', fiche).single();
  expect(f!.owner_id).toBe(B.uid);
  const { data: avisB } = await B.from('avis').select('id').eq('fiche_id', fiche).eq('author_id', B.uid);
  expect(avisB).toHaveLength(0);
  expect((await noter(B, { p_fiche_id: fiche })).error?.message).toBe('auto_avis');

  expect((await A.rpc('supprimer_ma_fiche', { p_fiche_id: fiche })).error?.message).toBe('interdit');
  expect((await B.rpc('supprimer_ma_fiche', { p_fiche_id: fiche })).error).toBeNull();
  const { data: gone } = await B.from('fiches').select('id').eq('id', fiche);
  expect(gone).toHaveLength(0);
  expect((await noter(A, { p_insta: i })).error?.message).toBe('fiche_bloquee');
});

test("signalements lus et traités par l'admin seulement", async () => {
  const { data: fiche } = await noter(A, { p_insta: insta() });
  const { data: avis } = await B.from('avis').select('id').eq('fiche_id', fiche).single();
  // Pas de .select() : celui qui signale ne peut pas relire les signalements.
  const id = crypto.randomUUID();
  const ins = await B.from('signalements').insert({ id, avis_id: avis!.id, motif: 'harcelement', reporter_id: B.uid });
  expect(ins.error).toBeNull();

  expect((await B.from('signalements').select('id')).data).toEqual([]);
  expect((await B.rpc('traiter_signalement', { p_id: id, p_supprimer: true })).error?.message).toBe('interdit');
  expect((await ADM.rpc('traiter_signalement', { p_id: id, p_supprimer: true })).error).toBeNull();
  const { data: left } = await B.from('avis').select('id').eq('id', avis!.id);
  expect(left).toHaveLength(0);
});
