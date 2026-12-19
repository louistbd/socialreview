/** @jest-environment node */
// v4 : on note quelqu'un dans un rôle (docs/produit/v4-roles.md). Le top par rôle est testé dans v3.test.ts.
import { adminClient, anonClient, cleanup, insta, makeUser, TestUser } from './helpers';

jest.setTimeout(120000);
const admin = adminClient();
let A: TestUser, B: TestUser, ADM: TestUser;
let montreal: number;

beforeAll(async () => {
  [A, B, ADM] = await Promise.all([makeUser('4a'), makeUser('4b'), makeUser('4adm')]);
  const { error } = await admin.from('profiles').update({ is_admin: true }).eq('id', ADM.uid);
  if (error) throw error;
  const { data } = await anonClient().rpc('chercher_villes', { p_texte: 'montreal' });
  montreal = data?.[0]?.id;
});
afterAll(cleanup);

const noterV4 = (c: TestUser, args: Record<string, unknown> = {}) =>
  c.rpc('noter_v4', {
    p_fiche_id: null, p_nom: 't_V4', p_insta: insta(), p_ville_id: montreal, p_adulte: true,
    p_note: 4, p_texte: null, p_role: 'coloc', p_qualites: [], ...args,
  });
const avisDe = async (fiche: string, auteur: TestUser) =>
  (await admin.from('avis').select('role, relation, note, qualites').eq('fiche_id', fiche).eq('author_id', auteur.uid)
    .order('role')).data!;
async function fichePrise(owner: TestUser) {
  const { data, error } = await admin.from('fiches')
    .insert({ nom: 't_V4', insta: insta(), ville_id: montreal, adulte: true, owner_id: owner.uid, dans_le_top: true })
    .select('id').single();
  if (error) throw error;
  return data.id as string;
}

describe('rôles et qualités', () => {
  test('rôle obligatoire et dans la liste ; qualités propres au rôle, 3 au plus', async () => {
    expect((await noterV4(A, { p_role: null })).error?.message).toBe('role_requis');
    expect((await noterV4(A, { p_role: 'ami' })).error?.message).toBe('role_invalide');
    expect((await noterV4(A, { p_qualites: ['repond_vite'] })).error?.message).toBe('qualite_hors_role');
    expect((await noterV4(A, { p_qualites: ['propre', 'fiable', 'partage_bien', 'communique_bien'] })).error?.message)
      .toMatch(/avis_qualites_check/);

    const { data: fiche, error } = await noterV4(A, { p_role: 'proprio', p_qualites: ['repond_vite', 'prix_juste', 'repond_vite'] });
    expect(error).toBeNull();
    expect(await avisDe(fiche, A)).toEqual([{ role: 'proprio', relation: 'autre', note: 4, qualites: ['prix_juste', 'repond_vite'] }]);
  });

  test('un avis par auteur, par fiche et par rôle', async () => {
    const { data: fiche } = await noterV4(A, { p_note: 4 });
    expect((await noterV4(A, { p_fiche_id: fiche, p_role: 'vendeur', p_note: 3 })).error).toBeNull();
    expect((await noterV4(A, { p_fiche_id: fiche, p_note: 5 })).error).toBeNull(); // modifie l'avis de coloc
    expect((await avisDe(fiche, A)).map((a) => [a.role, a.note])).toEqual([['coloc', 5], ['vendeur', 3]]);
  });

  test('2 rôles au plus par auteur et par fiche ; ses 2 avis restent modifiables', async () => {
    const { data: fiche } = await noterV4(B, { p_note: 4 });
    expect((await noterV4(B, { p_fiche_id: fiche, p_role: 'vendeur', p_note: 3 })).error).toBeNull();
    expect((await noterV4(B, { p_fiche_id: fiche, p_role: 'proprio', p_note: 1 })).error?.message).toBe('trop_de_roles');
    expect((await noterV4(B, { p_fiche_id: fiche, p_note: 2 })).error).toBeNull();
    expect((await noterV4(B, { p_fiche_id: fiche, p_role: 'vendeur', p_note: 5 })).error).toBeNull();
    expect((await avisDe(fiche, B)).map((a) => [a.role, a.note])).toEqual([['coloc', 2], ['vendeur', 5]]);
  });

  test('noter_v3 : « client » devient le rôle prestataire', async () => {
    const { data: fiche, error } = await A.rpc('noter_v3', {
      p_fiche_id: null, p_nom: 't_V4', p_insta: insta(), p_ville_id: montreal, p_adulte: true,
      p_note: 4, p_texte: null, p_relation: 'client', p_qualites: ['travail_soigne'],
    });
    expect(error).toBeNull();
    expect(await avisDe(fiche, A)).toEqual([{ role: 'prestataire', relation: 'client', note: 4, qualites: ['travail_soigne'] }]);
  });
});

describe('avis sans rôle (anciennes relations de la vie privée)', () => {
  test("invisibles pour tous sauf leur auteur (Loi 25 : consulter, supprimer) et l'admin ; hors des statistiques", async () => {
    const fiche = await fichePrise(B);
    const { data: a, error } = await admin.from('avis')
      .insert({ fiche_id: fiche, author_id: A.uid, note: 5, texte: 't_sans_role', relation: 'ami' }).select('id, role').single();
    expect(error).toBeNull();
    expect(a!.role).toBeNull();

    for (const c of [B, anonClient()]) expect((await c.from('avis').select('id').eq('id', a!.id)).data).toEqual([]);
    for (const c of [A, ADM]) expect((await c.from('avis').select('id').eq('id', a!.id)).data).toHaveLength(1);
    expect((await ADM.rpc('stats_par_role', { p_fiche_id: fiche })).data).toEqual([]);
    expect((await ADM.from('fiche_stats').select('nb').eq('fiche_id', fiche)).data).toEqual([]);
    const une = (await ADM.rpc('a_la_une', { p_ville_id: montreal })).data as { texte: string }[];
    expect(une.map((r) => r.texte)).not.toContain('t_sans_role');

    expect((await A.from('avis').delete().eq('id', a!.id).select('id')).data).toHaveLength(1);
    expect((await admin.from('avis').select('id').eq('id', a!.id)).data).toEqual([]);
  });
});

describe('statistiques par rôle', () => {
  test('moyenne, qualités et répartition rôle par rôle', async () => {
    const { data: fiche } = await noterV4(A, { p_note: 4, p_qualites: ['propre'] });
    await noterV4(B, { p_fiche_id: fiche, p_note: 5, p_qualites: ['propre', 'fiable'] });
    await noterV4(A, { p_fiche_id: fiche, p_role: 'vendeur', p_note: 3, p_qualites: ['ponctuel'] });

    expect((await B.rpc('stats_par_role', { p_fiche_id: fiche })).data).toEqual([
      { role: 'coloc', moyenne: 4.5, nb: 2 }, { role: 'vendeur', moyenne: 3, nb: 1 }]);
    expect((await B.rpc('qualites_de', { p_fiche_id: fiche, p_role: 'coloc' })).data)
      .toEqual([{ qualite: 'propre', nb: 2 }, { qualite: 'fiable', nb: 1 }]);
    expect((await B.rpc('qualites_de', { p_fiche_id: fiche, p_role: 'vendeur' })).data).toEqual([{ qualite: 'ponctuel', nb: 1 }]);

    const rep = async (p: Record<string, unknown>) =>
      ((await B.rpc('repartition_de', { p_fiche_id: fiche, ...p })).data as { note: number; nb: number }[]).filter((r) => r.nb);
    expect(await rep({ p_role: 'vendeur' })).toEqual([{ note: 3, nb: 1 }]);
    expect(await rep({})).toEqual([{ note: 3, nb: 1 }, { note: 4, nb: 1 }, { note: 5, nb: 1 }]);
  });
});

describe('à la une', () => {
  test('le rôle est renvoyé avec chaque avis', async () => {
    const fiche = await fichePrise(B);
    await noterV4(ADM, { p_fiche_id: fiche, p_role: 'vendeur', p_note: 5, p_texte: 't_vendeuse_top' });
    const une = (await anonClient().rpc('a_la_une', { p_ville_id: montreal })).data as { texte: string; role: string }[];
    expect(une.find((r) => r.texte === 't_vendeuse_top')).toMatchObject({ role: 'vendeur' });
  });
});
