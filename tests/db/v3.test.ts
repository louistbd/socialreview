/** @jest-environment node */
// v3 : relation, qualités, délai de 24 h, « Utile », contester, top du mois, à la une, visibilité, charte.
import { adminClient, anonClient, cleanup, insta, makeCompte, makeUser, TestUser, uniq } from './helpers';

jest.setTimeout(240000);
const admin = adminClient();
let A: TestUser, B: TestUser, O: TestUser, ADM: TestUser;
let montreal: number;

beforeAll(async () => {
  [A, B, O, ADM] = await Promise.all([makeUser('va'), makeUser('vb'), makeUser('vo'), makeUser('vadm')]);
  const { error } = await admin.from('profiles').update({ is_admin: true }).eq('id', ADM.uid);
  if (error) throw error;
  const { data } = await anonClient().rpc('chercher_villes', { p_texte: 'montreal' });
  montreal = data?.[0]?.id;
});
afterAll(async () => {
  // Le palmarès figé pendant le test porte sur le mois en cours : aucune vraie donnée n'y est encore.
  await admin.from('palmares').delete().eq('mois', moisCourant());
  await cleanup();
});

const moisCourant = () => {
  const m = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Montreal', year: 'numeric', month: '2-digit' }).format(new Date());
  return `${m}-01`;
};
const noterV3 = (c: TestUser, args: Record<string, unknown> = {}) =>
  c.rpc('noter_v3', {
    p_fiche_id: null, p_nom: 't_V3', p_insta: insta(), p_ville_id: montreal,
    p_adulte: true, p_note: 4, p_texte: null, p_relation: 'coloc', p_qualites: [], ...args,
  });
const avisDe = async (fiche: string, auteur: TestUser) =>
  (await admin.from('avis').select('*').eq('fiche_id', fiche).eq('author_id', auteur.uid).single()).data!;
// Fiche récupérée par `owner`, créée directement, top activé (le défaut et la récupération sont testés à part).
async function ficheA(owner: TestUser | null, ville = montreal) {
  const { data, error } = await admin.from('fiches')
    .insert({ nom: 't_V3', insta: insta(), ville_id: ville, adulte: true, owner_id: owner?.uid ?? null, dans_le_top: true })
    .select('id').single();
  if (error) throw error;
  return data.id as string;
}

describe('comment tu le connais ? et qualités', () => {
  test('noter_v3 enregistre relation, rôle et qualités, sans doublon', async () => {
    const { data: fiche, error } = await noterV3(A, { p_relation: 'coloc', p_qualites: ['propre', 'fiable', 'propre'] });
    expect(error).toBeNull();
    expect(await avisDe(fiche, A)).toMatchObject({ relation: 'coloc', role: 'coloc', qualites: ['fiable', 'propre'] });
  });

  test('relation obligatoire et dans la liste', async () => {
    expect((await noterV3(A, { p_relation: null })).error?.message).toBe('relation_requise');
    // v4 : seules les relations qui sont des rôles (coloc, client) passent encore par noter_v3.
    expect((await noterV3(A, { p_relation: 'amant' })).error?.message).toBe('relation_hors_role');
    // « date » et « ex » sont devenus « perso » (vie amoureuse : renseignement sensible).
    for (const r of ['date', 'ex', 'ami', 'perso']) expect((await noterV3(A, { p_relation: r })).error?.message).toBe('relation_hors_role');
  });

  test('4 qualités ou une qualité inventée : refusé', async () => {
    expect((await noterV3(A, { p_qualites: ['propre', 'fiable', 'partage_bien', 'communique_bien'] })).error?.message)
      .toMatch(/avis_qualites_check/);
    expect((await noterV3(A, { p_qualites: ['menteur'] })).error?.message).toBe('qualite_hors_role');
  });

  test("l'ancienne RPC noter refuse : un avis doit avoir un rôle (v4)", async () => {
    const { error } = await A.rpc('noter', {
      p_fiche_id: null, p_nom: 't_Old', p_insta: insta(), p_ville_id: montreal, p_adulte: true, p_note: 4, p_texte: null,
    });
    expect(error?.message).toBe('role_requis');
  });

  test('qualites_de : les plus citées en premier', async () => {
    const fiche = await ficheA(O);
    await noterV3(A, { p_fiche_id: fiche, p_qualites: ['propre', 'fiable'] });
    await noterV3(B, { p_fiche_id: fiche, p_qualites: ['propre'] });
    const { data, error } = await A.rpc('qualites_de', { p_fiche_id: fiche });
    expect(error).toBeNull();
    expect(data).toEqual([{ qualite: 'propre', nb: 2 }, { qualite: 'fiable', nb: 1 }]);
  });
});

describe('délai de 24 h sous 2 ★', () => {
  test("visible tout de suite pour l'auteur et l'admin, après 24 h pour les autres", async () => {
    const fiche = await ficheA(O);
    await noterV3(A, { p_fiche_id: fiche, p_note: 2 });
    const a = await avisDe(fiche, A);
    expect(new Date(a.visible_le).getTime() - new Date(a.created_at).getTime()).toBe(24 * 3600 * 1000);

    expect((await A.from('avis').select('id').eq('id', a.id)).data).toHaveLength(1);
    expect((await ADM.from('avis').select('id').eq('id', a.id)).data).toHaveLength(1);
    expect((await B.from('avis').select('id').eq('id', a.id)).data).toEqual([]);
    expect((await O.from('avis').select('id').eq('id', a.id)).data).toEqual([]);
    expect((await anonClient().from('avis').select('id').eq('id', a.id)).data).toEqual([]);

    await admin.from('avis').update({ visible_le: new Date(Date.now() - 1000).toISOString() }).eq('id', a.id);
    expect((await B.from('avis').select('id').eq('id', a.id)).data).toHaveLength(1);
  });

  test('2,5 ★ : tout de suite ; passer de 5 à 1 ★ relance le délai', async () => {
    const fiche = await ficheA(O);
    await noterV3(A, { p_fiche_id: fiche, p_note: 2.5 });
    expect((await B.from('avis').select('id').eq('fiche_id', fiche)).data).toHaveLength(1);
    await noterV3(A, { p_fiche_id: fiche, p_note: 1 });
    expect((await B.from('avis').select('id').eq('fiche_id', fiche)).data).toEqual([]);
    await noterV3(A, { p_fiche_id: fiche, p_note: 4 });
    expect((await B.from('avis').select('id').eq('fiche_id', fiche)).data).toHaveLength(1);
  });
});

describe('bouton « Utile »', () => {
  test('un vote par compte, retirable, lisible sur l’avis', async () => {
    const fiche = await ficheA(O);
    await noterV3(A, { p_fiche_id: fiche });
    const { id } = await avisDe(fiche, A);
    expect((await B.rpc('utile', { p_avis_id: id, p_oui: true })).error).toBeNull();
    expect((await B.rpc('utile', { p_avis_id: id, p_oui: true })).error).toBeNull();
    expect((await B.from('avis').select('nb_utiles, mon_utile').eq('id', id).single()).data)
      .toEqual({ nb_utiles: 1, mon_utile: true });
    expect((await O.from('avis').select('nb_utiles, mon_utile').eq('id', id).single()).data)
      .toEqual({ nb_utiles: 1, mon_utile: false });
    expect((await B.rpc('utile', { p_avis_id: id, p_oui: false })).error).toBeNull();
    expect((await B.from('avis').select('nb_utiles').eq('id', id).single()).data).toEqual({ nb_utiles: 0 });
  });

  test('pas sur son propre avis, pas sans compte, pas sur un avis encore caché', async () => {
    const fiche = await ficheA(O);
    await noterV3(A, { p_fiche_id: fiche, p_note: 1 });
    const { id } = await avisDe(fiche, A);
    expect((await A.rpc('utile', { p_avis_id: id, p_oui: true })).error?.message).toBe('auto_utile');
    expect((await anonClient().rpc('utile', { p_avis_id: id, p_oui: true })).error).not.toBeNull();
    expect((await B.rpc('utile', { p_avis_id: id, p_oui: true })).error?.message).toBe('introuvable');
    expect((await B.from('utiles').insert({ avis_id: id, user_id: A.uid })).error).not.toBeNull();
    expect((await B.from('utiles').select('user_id')).data ?? []).toEqual([]); // qui a voté reste secret
  });
});

describe('contester un avis', () => {
  test('la propriétaire de la fiche conteste : en tête de la file, avis toujours visible', async () => {
    const fiche = await ficheA(O);
    await noterV3(A, { p_fiche_id: fiche, p_note: 3, p_texte: 'bof' });
    const { id } = await avisDe(fiche, A);
    expect((await O.rpc('contester', { p_avis_id: id, p_raison: 'Je ne connais pas cette personne' })).error).toBeNull();
    expect((await O.rpc('contester', { p_avis_id: id, p_raison: 'Encore' })).error).toBeNull(); // pas de doublon

    const { data: file } = await ADM.from('signalements').select('avis_id, conteste, detail')
      .eq('statut', 'en_attente').order('conteste', { ascending: false }).order('created_at').limit(50);
    const miens = file!.filter((s) => s.avis_id === id);
    expect(miens).toEqual([{ avis_id: id, conteste: true, detail: 'Encore' }]);
    expect(file![0].conteste).toBe(true);
    expect((await B.from('avis').select('masque').eq('id', id).single()).data).toEqual({ masque: false });
  });

  test("ni un autre compte, ni la propriétaire d'une autre fiche, ni un faux signalement prioritaire", async () => {
    const fiche = await ficheA(O);
    const autre = await ficheA(B);
    // ADM écrit ici : A atteindrait la limite de 10 avis par jour.
    await noterV3(ADM, { p_fiche_id: fiche });
    await noterV3(ADM, { p_fiche_id: autre });
    const { id } = await avisDe(fiche, ADM);
    expect((await B.rpc('contester', { p_avis_id: id, p_raison: 'x' })).error?.message).toBe('interdit');
    expect((await ADM.rpc('contester', { p_avis_id: id, p_raison: 'x' })).error?.message).toBe('interdit');
    expect((await O.rpc('contester', { p_avis_id: (await avisDe(autre, ADM)).id, p_raison: 'x' })).error?.message).toBe('interdit');
    expect((await O.rpc('contester', { p_avis_id: id, p_raison: '' })).error).not.toBeNull();
    expect((await B.from('signalements').insert({ avis_id: id, motif: 'autre', reporter_id: B.uid, conteste: true })).error).not.toBeNull();
  });
});

describe('visibilité', () => {
  test('sans compte : fiches récupérées seulement ; connecté : tout', async () => {
    const libre = (await noterV3(B)).data as string;
    const prise = await ficheA(O);
    await noterV3(B, { p_fiche_id: prise });
    const anon = anonClient();
    expect((await anon.from('fiches').select('id').eq('id', libre)).data).toEqual([]);
    expect((await anon.from('avis').select('id').eq('fiche_id', libre)).data).toEqual([]);
    expect((await anon.from('fiche_stats').select('nb').eq('fiche_id', libre)).data).toEqual([]);
    expect((await anon.rpc('qualites_de', { p_fiche_id: libre })).data).toEqual([]);
    expect((await anon.from('fiches').select('id').eq('id', prise)).data).toHaveLength(1);
    expect((await anon.from('avis').select('id').eq('fiche_id', prise)).data).toHaveLength(1);
    expect((await A.from('fiches').select('id').eq('id', libre)).data).toHaveLength(1);
    expect((await A.from('avis').select('id').eq('fiche_id', libre)).data).toHaveLength(1);
  });
});

describe('accord à la charte', () => {
  test("inscription refusée sans la charte, acceptée avec la charte et la case 18 ans", async () => {
    for (const meta of [{ majeur: true }, { majeur: true, charte: false }, { charte: true }]) {
      const { data, error } = await admin.auth.admin.createUser({
        email: `t_${uniq()}@example.com`, password: `Pw-${uniq()}${uniq()}`,
        email_confirm: true, user_metadata: { pseudo: `t_ch_${uniq()}`, ...meta },
      });
      if (data.user) await admin.auth.admin.deleteUser(data.user.id);
      expect(error).not.toBeNull();
    }
  });
});

describe('à la une', () => {
  test('bons avis avec texte sur des fiches récupérées qui acceptent le top', async () => {
    const prise = await ficheA(O);
    const coupee = await ficheA(B);
    const libre = (await noterV3(B, { p_note: 5, p_texte: 't_libre' })).data as string;
    await noterV3(B, { p_fiche_id: prise, p_note: 4.5, p_texte: 't_bien' });
    await noterV3(O, { p_fiche_id: coupee, p_note: 5, p_texte: 't_coupee' });
    expect((await B.rpc('regler_top', { p_fiche_id: coupee, p_oui: false })).error).toBeNull();

    const { data, error } = await anonClient().rpc('a_la_une', { p_ville_id: montreal });
    expect(error).toBeNull();
    const fiches = (data as { fiche_id: string }[]).map((r) => r.fiche_id);
    expect(fiches).toContain(prise);
    expect(fiches).not.toContain(libre);
    expect(fiches).not.toContain(coupee);
    expect((data as { fiche_id: string; pseudo: string }[]).find((r) => r.fiche_id === prise)).toMatchObject({ pseudo: expect.stringMatching(/^t_vb_/), relation: 'coloc', role: 'coloc' });
  });

  test("regler_top : seulement la propriétaire", async () => {
    const prise = await ficheA(O);
    expect((await A.rpc('regler_top', { p_fiche_id: prise, p_oui: false })).error?.message).toBe('interdit');
  });
});

describe('comptes récents (moins de 7 jours)', () => {
  test('avis visibles et marqués « nouveau compte », comptés dans la moyenne et la répartition', async () => {
    const fiche = await ficheA(O);
    const [vieux, recent] = await Promise.all([makeCompte('cv'), makeCompte('cr')]);
    await admin.from('profiles').update({ created_at: new Date(Date.now() - 8 * 86400e3).toISOString() }).eq('id', vieux.uid);
    const { error } = await admin.from('avis').insert([
      { fiche_id: fiche, author_id: vieux.uid, note: 4.5, role: 'coloc' },
      { fiche_id: fiche, author_id: recent.uid, note: 2.5, role: 'coloc' },
    ]);
    expect(error).toBeNull();

    const { data: avis } = await A.from('avis').select('author_id, compte_recent').eq('fiche_id', fiche);
    expect(avis).toEqual(expect.arrayContaining([
      { author_id: vieux.uid, compte_recent: false }, { author_id: recent.uid, compte_recent: true }]));
    expect((await anonClient().from('fiche_stats').select('moyenne, nb, nb_total').eq('fiche_id', fiche).single()).data)
      .toEqual({ moyenne: 3.5, nb: 2, nb_total: 2 });

    const { data: rep, error: e2 } = await anonClient().rpc('repartition_de', { p_fiche_id: fiche });
    expect(e2).toBeNull();
    expect(rep).toHaveLength(10);
    expect(rep![0]).toEqual({ note: 0.5, nb: 0 });
    expect((rep as { note: number; nb: number }[]).filter((r) => r.nb > 0)).toEqual([{ note: 2.5, nb: 1 }, { note: 4.5, nb: 1 }]);
  });
});

describe('top désactivé par défaut (Loi 25, art. 9.1)', () => {
  test('nouvelle fiche et fiche récupérée : hors du top tant que la personne ne l’active pas', async () => {
    const fiche = (await noterV3(A)).data as string;
    expect((await admin.from('fiches').select('dans_le_top').eq('id', fiche).single()).data).toEqual({ dans_le_top: false });
    await B.rpc('demander_claim', { p_fiche_id: fiche });
    const { data: claim } = await admin.from('claims').select('id').eq('fiche_id', fiche).single();
    expect((await ADM.rpc('valider_claim', { p_claim_id: claim!.id, p_ok: true })).error).toBeNull();
    expect((await admin.from('fiches').select('dans_le_top').eq('id', fiche).single()).data).toEqual({ dans_le_top: false });
    expect((await B.rpc('regler_top', { p_fiche_id: fiche, p_oui: true })).error).toBeNull();
    expect((await admin.from('fiches').select('dans_le_top').eq('id', fiche).single()).data).toEqual({ dans_le_top: true });
  });
});

describe('expulser', () => {
  test("le compte expulsé ne note, ne vote, ne signale, ne conteste ni ne répond plus ; ses avis sont masqués", async () => {
    const E = await makeUser('vexp');
    const chezO = await ficheA(O);
    const chezE = await ficheA(E);
    expect((await noterV3(E, { p_fiche_id: chezO })).error).toBeNull();
    await noterV3(B, { p_fiche_id: chezE, p_note: 3 });
    const avisB = (await avisDe(chezE, B)).id;

    expect((await A.rpc('expulser', { p_user_id: E.uid })).error?.message).toBe('interdit');
    expect((await ADM.rpc('expulser', { p_user_id: ADM.uid })).error?.message).toBe('interdit');
    expect((await ADM.rpc('expulser', { p_user_id: E.uid })).error).toBeNull();
    expect((await ADM.rpc('expulser', { p_user_id: E.uid })).error).toBeNull(); // rejouable

    // Ses avis sont archivés dès l'expulsion.
    const avisE = (await avisDe(chezO, E)).id;
    const { data: arch } = await ADM.from('archives').select('type, signalement').eq('objet_id', avisE);
    expect(arch).toEqual([{ type: 'avis', signalement: { motif: 'expulsion' } }]);
    // Plus aucune action : récupérer une fiche, régler le top, bloquer, supprimer ses avis.
    expect((await E.rpc('demander_claim', { p_fiche_id: chezO })).error?.message).toBe('expulse');
    expect((await E.rpc('regler_top', { p_fiche_id: chezE, p_oui: true })).error?.message).toBe('expulse');
    expect((await E.from('blocages').insert({ bloqueur_id: E.uid, bloque_id: B.uid })).error).not.toBeNull();
    expect((await E.from('avis').delete({ count: 'exact' }).eq('id', avisE)).count).toBe(0);

    expect((await B.from('avis').select('id').eq('fiche_id', chezO).eq('author_id', E.uid)).data).toEqual([]);
    // Même requête que expulses() dans api.ts.
    const { data: liste } = await ADM.from('expulsions').select('user_id, pseudo').eq('user_id', E.uid);
    expect(liste).toEqual([{ user_id: E.uid, pseudo: expect.stringMatching(/^t_vexp_/) }]);
    expect((await B.from('expulsions').select('user_id')).data ?? []).toEqual([]);

    expect((await noterV3(E)).error?.message).toBe('expulse');
    expect((await E.rpc('noter_v4', {
      p_fiche_id: chezO, p_nom: null, p_insta: null, p_ville_id: montreal, p_adulte: true, p_note: 5, p_texte: null,
      p_role: 'vendeur', p_qualites: [],
    })).error?.message).toBe('expulse');
    expect((await E.rpc('utile', { p_avis_id: avisB, p_oui: true })).error?.message).toBe('expulse');
    expect((await E.rpc('contester', { p_avis_id: avisB, p_raison: 'x' })).error?.message).toBe('expulse');
    expect((await E.from('signalements').insert({ avis_id: avisB, motif: 'faux', reporter_id: E.uid })).error).not.toBeNull();
    expect((await E.from('reponses').insert({ avis_id: avisB, texte: 'merci' })).error).not.toBeNull();

    // Un signalement rejeté ne démasque pas l'avis d'un compte expulsé.
    const { data: s } = await adminClient().from('signalements')
      .insert({ avis_id: (await avisDe(chezO, E)).id, motif: 'faux', reporter_id: B.uid }).select('id').single();
    expect((await ADM.rpc('traiter_signalement', { p_id: s!.id, p_supprimer: false })).error).toBeNull();
    expect((await avisDe(chezO, E)).masque).toBe(true);

    // L'expulsé supprime son compte : l'expulsion, l'archive et l'e-mail banni restent.
    const email = (await admin.auth.admin.getUserById(E.uid)).data.user!.email!;
    expect((await E.rpc('supprimer_mon_compte')).error).toBeNull();
    expect((await admin.from('expulsions').select('user_id').eq('user_id', E.uid)).data).toEqual([{ user_id: E.uid }]);
    expect((await admin.from('archives').select('id').eq('objet_id', avisE)).data).toHaveLength(1);

    // Il ne revient ni avec le même e-mail (casse comprise) ni avec un alias +suffixe.
    const [local, domaine] = email.split('@');
    for (const autre of [email.toUpperCase(), `${local}+bis@${domaine}`]) {
      const { data: retour, error } = await admin.auth.admin.createUser({
        email: autre, password: `Pw-${uniq()}${uniq()}`, email_confirm: true,
        user_metadata: { pseudo: `t_ret_${uniq()}`, majeur: true, charte: true },
      });
      if (retour.user) await admin.auth.admin.deleteUser(retour.user.id);
      expect(error).not.toBeNull();
    }
  });

  test('Gmail : points et +suffixe ne contournent pas le bannissement', async () => {
    const base = `tgm${uniq()}`;
    // La base range les e-mails bannis sous leur forme normalisée.
    expect((await admin.from('emails_bannis').insert({ email: `t.gm.${base}@gmail.com` })).error).not.toBeNull();
    expect((await admin.from('emails_bannis').insert({ email: `tgm${base}@gmail.com` })).error).toBeNull();
    try {
      for (const autre of [`T.GM.${base}+x@gmail.com`, `tgm.${base}@googlemail.com`]) {
        const { data: retour, error } = await admin.auth.admin.createUser({
          email: autre, password: `Pw-${uniq()}${uniq()}`, email_confirm: true,
          user_metadata: { pseudo: `t_gm_${uniq()}`, majeur: true, charte: true },
        });
        if (retour.user) await admin.auth.admin.deleteUser(retour.user.id);
        expect(error).not.toBeNull();
      }
    } finally {
      await admin.from('emails_bannis').delete().eq('email', `tgm${base}@gmail.com`);
    }
  });
});

describe('modération (liste de publication, section B)', () => {
  test('un signalement ne peut pas forger sa priorité ni naître déjà traité', async () => {
    const fiche = await ficheA(O);
    await noterV3(ADM, { p_fiche_id: fiche, p_note: 3 });
    const { id } = await avisDe(fiche, ADM);
    const base = { avis_id: id, motif: 'faux', reporter_id: B.uid };
    expect((await B.from('signalements').insert({ ...base, motif_contestation: 'prive' })).error).not.toBeNull();
    expect((await B.from('signalements').insert({ ...base, statut: 'rejete' })).error).not.toBeNull();
    expect((await B.from('signalements').insert({ ...base, traite_le: '2020-01-01' })).error).not.toBeNull();
    expect((await B.from('signalements').insert({ ...base, detail: 'ok' })).error).toBeNull();
    expect((await ADM.from('signalements').select('statut, priorite, motif_contestation').eq('avis_id', id).single()).data)
      .toEqual({ statut: 'en_attente', priorite: 0, motif_contestation: null });
  });

  test('filtre : ni téléphone ni adresse dans les avis, les réponses et les noms', async () => {
    for (const texte of [
      'Appelle-la au 514-555-1234', 'Son numéro : (438) 555 9876', '+1 514 555 1234',
      'Son 06 12 34 56 78', 'Au +33 6 12 34 56 78', 'Elle habite au 12 rue des Lilas',
      'Il vit au 1234, boul. Saint-Laurent', 'Au 45 bis avenue Foch', 'au 3 chemin du Lac', '7 rang Saint-Joseph',
    ]) expect([texte, (await noterV3(ADM, { p_texte: texte })).error?.message]).toEqual([texte, 'info_privee']);
    expect((await noterV3(ADM, { p_nom: 't_Julie 8 avenue Foch' })).error?.message).toBe('info_privee');
    expect((await noterV3(ADM, { p_texte: 'Note 4,5 : 2 ans de coloc rue calme, 3 cours ensemble en 2024.' })).error).toBeNull();

    const fiche = await ficheA(O);
    await noterV3(ADM, { p_fiche_id: fiche, p_note: 4 });
    const { id } = await avisDe(fiche, ADM);
    expect((await O.from('reponses').insert({ avis_id: id, texte: 'Écris-moi au 514.555.1234' })).error?.message).toBe('info_privee');
  });

  test('contester : motif dans une liste fermée, « info privée » tout en haut de la file', async () => {
    const fiche = await ficheA(O);
    await noterV3(ADM, { p_fiche_id: fiche, p_note: 3 });
    const { id } = await avisDe(fiche, ADM);
    expect((await O.rpc('contester', { p_avis_id: id, p_motif: 'menteur', p_raison: null })).error?.message)
      .toMatch(/motif_contestation_check/);
    expect((await O.rpc('contester', { p_avis_id: id, p_motif: 'autre', p_raison: null })).error?.message).toBe('raison_requise');
    expect((await O.rpc('contester', { p_avis_id: id, p_motif: 'prive', p_raison: null })).error).toBeNull();

    const { data: file } = await ADM.from('signalements').select('avis_id, motif_contestation, priorite')
      .eq('statut', 'en_attente').order('priorite', { ascending: false }).order('created_at').limit(1);
    expect(file![0].priorite).toBe(2);
    expect((await ADM.from('signalements').select('motif_contestation, priorite').eq('avis_id', id).single()).data)
      .toEqual({ motif_contestation: 'prive', priorite: 2 });
  });

  test("les réponses d'un avis masqué sont masquées avec lui", async () => {
    const fiche = await ficheA(O);
    await noterV3(B, { p_fiche_id: fiche, p_note: 3 });
    const { id } = await avisDe(fiche, B);
    expect((await O.from('reponses').insert({ avis_id: id, texte: 't_reponse' })).error).toBeNull();
    expect((await A.from('reponses').select('texte').eq('avis_id', id)).data).toHaveLength(1);
    await admin.from('avis').update({ masque: true }).eq('id', id);
    expect((await A.from('reponses').select('texte').eq('avis_id', id)).data).toEqual([]);
    // Même l'auteur de l'avis, qui voit encore son avis masqué, ne voit plus la réponse.
    expect((await B.from('reponses').select('texte').eq('avis_id', id)).data).toEqual([]);
    expect((await anonClient().from('reponses').select('texte').eq('avis_id', id)).data).toEqual([]);
    expect((await ADM.from('reponses').select('texte').eq('avis_id', id)).data).toHaveLength(1);
  });

  test('la propriétaire bloque : les avis de la personne sont cachés pour elle seule, les autres les voient', async () => {
    const fiche = await ficheA(O);
    await noterV3(B, { p_fiche_id: fiche, p_note: 3 });
    const { id } = await avisDe(fiche, B);
    expect((await O.from('blocages').insert({ bloqueur_id: O.uid, bloque_id: B.uid })).error).toBeNull();
    expect((await O.from('avis').select('id').eq('id', id)).data).toEqual([]);
    expect((await A.from('avis').select('id').eq('id', id)).data).toHaveLength(1);
    expect((await anonClient().from('avis').select('id').eq('id', id)).data).toHaveLength(1);
    expect((await avisDe(fiche, B)).masque).toBe(false);
    // L'auteur bloqué ne peut plus rien écrire sur la fiche.
    expect((await noterV3(B, { p_fiche_id: fiche, p_note: 1 })).error?.message).toBe('bloque');
    await O.from('blocages').delete().eq('bloque_id', B.uid);
    expect((await O.from('avis').select('id').eq('id', id)).data).toHaveLength(1);
  });

  test("retrait par la modération : copie dans l'archive, lisible par l'admin seulement", async () => {
    const fiche = await ficheA(O);
    await noterV3(ADM, { p_fiche_id: fiche, p_note: 3, p_texte: 't_archive' });
    const { id } = await avisDe(fiche, ADM);
    const sid = crypto.randomUUID();
    await B.from('signalements').insert({ id: sid, avis_id: id, motif: 'faux', reporter_id: B.uid });
    expect((await ADM.rpc('traiter_signalement', { p_id: sid, p_supprimer: true })).error).toBeNull();

    const { data } = await ADM.from('archives').select('type, objet_id, contenu, signalement').eq('objet_id', id);
    expect(data).toEqual([expect.objectContaining({ type: 'avis', objet_id: id })]);
    expect(data![0].contenu).toMatchObject({ texte: 't_archive', note: 3 });
    expect(data![0].signalement).toMatchObject({ motif: 'faux' });
    expect((await B.from('archives').select('id')).data ?? []).toEqual([]);

    // Une fiche retirée part dans l'archive avec ses avis.
    const autre = await ficheA(O);
    await noterV3(B, { p_fiche_id: autre, p_note: 4 });
    const sf = crypto.randomUUID();
    await B.from('signalements').insert({ id: sf, fiche_id: autre, motif: 'faux', reporter_id: B.uid });
    expect((await ADM.rpc('traiter_signalement', { p_id: sf, p_supprimer: true })).error).toBeNull();
    const { data: f } = await ADM.from('archives').select('type, contenu').eq('objet_id', autre).single();
    expect(f!.type).toBe('fiche');
    expect(f!.contenu.avis).toHaveLength(1);
  });

  test('purge : archive après 1 an, signalements traités après 12 mois ; admin seulement', async () => {
    const fiche = await ficheA(O);
    await noterV3(ADM, { p_fiche_id: fiche, p_note: 3 });
    const { id } = await avisDe(fiche, ADM);
    const vieux = new Date(Date.now() - 400 * 86400e3).toISOString();
    const recent = new Date(Date.now() - 300 * 86400e3).toISOString();
    const { data: arch } = await admin.from('archives').insert([
      { type: 'avis', objet_id: crypto.randomUUID(), contenu: {}, retire_par: ADM.uid, retire_le: vieux },
      { type: 'avis', objet_id: crypto.randomUUID(), contenu: {}, retire_par: ADM.uid, retire_le: recent },
    ]).select('id, retire_le');
    expect(arch).toHaveLength(2);
    const { data: sig } = await admin.from('signalements').insert([
      { avis_id: id, motif: 'faux', reporter_id: B.uid, statut: 'rejete', traite_le: vieux, created_at: vieux },
      { avis_id: id, motif: 'faux', reporter_id: A.uid, statut: 'rejete', traite_le: recent, created_at: vieux },
      { avis_id: id, motif: 'faux', reporter_id: O.uid, statut: 'en_attente', traite_le: null, created_at: vieux },
    ]).select('id');
    expect(sig).toHaveLength(3);

    expect((await A.rpc('purger')).error?.message).toBe('interdit');
    expect((await ADM.rpc('purger')).error).toBeNull();
    const restantes = (await admin.from('archives').select('id').in('id', arch!.map((a) => a.id))).data!;
    expect(restantes.map((a) => a.id)).toEqual([arch!.find((a) => a.retire_le.startsWith(recent.slice(0, 10)))!.id]);
    expect((await admin.from('signalements').select('id').in('id', sig!.map((s) => s.id))).data).toHaveLength(2);
  });
});

describe('top du mois', () => {
  type Ligne = { rang: number; fiche_id: string; score: number; nb: number; moyenne: number; qualites: string[]; meilleur_avis: { texte: string; pseudo: string } | null };
  let ville: number;
  const f: Record<string, string> = {};

  beforeAll(async () => {
    // Ville la moins peuplée : aucune vraie fiche n'y sera.
    const { data: v } = await admin.from('villes').select('id').order('population').limit(1).single();
    ville = v!.id;
    // Comptes sans session ; les avis sont écrits avec la clé admin (les règles d'écriture sont testées plus haut).
    const U = (await Promise.all([1, 2, 3, 4, 5, 6].map((i) => makeCompte(`tu${i}`)))).map((c) => c.uid);
    const Y = (await makeCompte('ty')).uid; // compte neuf
    const OWN = (await Promise.all([1, 2, 3, 4, 5, 6, 7].map((i) => makeCompte(`to${i}`)))).map((c) => c.uid);
    const vieux = new Date(Date.now() - 10 * 86400e3).toISOString();
    const { error } = await admin.from('profiles').update({ created_at: vieux }).in('id', U);
    if (error) throw error;

    const fiche = async (owner: string | null) => {
      const { data, error } = await admin.from('fiches')
        .insert({ nom: 't_Top', insta: insta(), ville_id: ville, adulte: true, owner_id: owner, created_by: OWN[0], dans_le_top: true })
        .select('id').single();
      if (error) throw error;
      return data.id as string;
    };
    const noteTous = async (fiche_id: string, auteurs: string[], note: number, extra: Record<string, unknown> = {}) => {
      const { error } = await admin.from('avis')
        .insert(auteurs.map((author_id) => ({ fiche_id, author_id, note, relation: 'coloc', role: 'coloc', ...extra })));
      if (error) throw error;
    };
    const [u1, u2, u3, u4, u5, u6] = U;
    f.top1 = await fiche(OWN[0]);
    await noteTous(f.top1, [u1, u2, u3, u4], 5, { qualites: ['propre', 'fiable'] });
    await noteTous(f.top1, [u5], 5, { texte: 't_super', qualites: ['fiable'] });
    f.top3 = await fiche(OWN[1]);
    await noteTous(f.top3, [u1, u2, u3, u4, u5, u6], 4);
    f.top2 = await fiche(OWN[2]);
    await noteTous(f.top2, [u1, u2, u3, u4, u5], 4.5);
    f.libre = await fiche(null);
    await noteTous(f.libre, [u1, u2, u3, u4, u5], 5);
    f.quatre = await fiche(OWN[3]);
    await noteTous(f.quatre, [u1, u2, u3, u4], 5);
    // Réciproque : u1 note la fiche de u6, u6 note la fiche de u1.
    f.reciproque = await fiche(u6);
    await noteTous(f.reciproque, [u1, u2, u3, u4, u5], 5);
    f.deU1 = await fiche(u1);
    await noteTous(f.deU1, [u6], 5);
    f.neuf = await fiche(OWN[4]);
    await noteTous(f.neuf, [u2, u3, u4, u5, Y], 5);
    f.masque = await fiche(OWN[5]);
    await noteTous(f.masque, [u1, u2, u3, u4, u5], 5);
    await admin.from('avis').update({ masque: true }).eq('fiche_id', f.masque).eq('author_id', u1);
    f.coupee = await fiche(OWN[6]);
    await noteTous(f.coupee, [u2, u3, u4, u5, u6], 5);
    await admin.from('fiches').update({ dans_le_top: false }).eq('id', f.coupee);
    // Un « Utile » désigne le meilleur avis de top1.
    const { data: best } = await admin.from('avis').select('id').eq('fiche_id', f.top1).eq('author_id', u5).single();
    await admin.from('utiles').insert({ avis_id: best!.id, user_id: u1 });

    // v4 : une fiche notée seulement comme vendeuse, par 5 autres comptes vieillis.
    const V = (await Promise.all([1, 2, 3, 4, 5].map((i) => makeCompte(`tv${i}`)))).map((c) => c.uid);
    await admin.from('profiles').update({ created_at: vieux }).in('id', V);
    f.vendeur = await fiche(OWN[0]);
    const { error: ev } = await admin.from('avis').insert(V.map((author_id) =>
      ({ fiche_id: f.vendeur, author_id, note: 5, role: 'vendeur', qualites: ['conforme_annonce'] })));
    if (ev) throw ev;
  });

  const top = async (p: Record<string, unknown> = { p_ville_id: ville }) => {
    const { data, error } = await anonClient().rpc('top_du_mois', { p_role: 'coloc', p_mois: moisCourant(), ...p });
    if (error) throw error;
    return data as Ligne[];
  };

  test('ordre des scores pondérés ; exclusions : non récupérée, < 5 avis, réciproques, compte neuf, masqué, interrupteur coupé', async () => {
    const t = await top();
    expect(t.map((l) => l.fiche_id)).toEqual([f.top1, f.top2, f.top3]);
    expect(t[0]).toMatchObject({ rang: 1, nb: 5, moyenne: 5, score: 4.25, qualites: ['fiable', 'propre'] });
    expect(t[0].meilleur_avis).toMatchObject({ texte: 't_super', pseudo: expect.stringMatching(/^t_tu5_/) });
    expect(t[1]).toMatchObject({ rang: 2, score: 4 });
    expect(t[2]).toMatchObject({ rang: 3, nb: 6, score: 3.77 });
  });

  test('top monde : contient la ville, sans les fiches exclues', async () => {
    const ids = (await top({})).map((l) => l.fiche_id);
    for (const x of [f.libre, f.quatre, f.reciproque, f.neuf, f.masque, f.coupee]) expect(ids).not.toContain(x);
  });

  test('par rôle : une fiche notée comme vendeuse n’entre que dans le top des vendeurs', async () => {
    expect((await top({})).map((l) => l.fiche_id)).not.toContain(f.vendeur);
    const monde = await top({ p_role: 'vendeur' });
    expect(monde.find((l) => l.fiche_id === f.vendeur)).toMatchObject({ role: 'vendeur', nb: 5, qualites: ['conforme_annonce'] });
    expect(await top({ p_role: 'vendeur', p_ville_id: ville })).toEqual([]); // 1 fiche éligible : pas de top de ville
    expect((await anonClient().rpc('top_du_mois', { p_role: null })).error?.message).toBe('role_requis');
  });

  test('un mois sans avis est vide', async () => {
    expect(await top({ p_ville_id: ville, p_mois: '2000-01-01' })).toEqual([]);
  });

  test("l'admin exclut une fiche du mois ; sous 3 fiches éligibles, la ville n'a pas de top", async () => {
    expect((await A.rpc('exclure_du_top', { p_fiche_id: f.top3, p_exclure: true })).error?.message).toBe('interdit');
    expect((await ADM.rpc('exclure_du_top', { p_fiche_id: f.top3, p_exclure: true })).error).toBeNull();
    expect(await top()).toEqual([]);
    expect((await ADM.rpc('exclure_du_top', { p_fiche_id: f.top3, p_exclure: false })).error).toBeNull();
    expect(await top()).toHaveLength(3);
  });

  test('« À surveiller » : plus de la moitié des avis du mois par des comptes de moins de 30 jours ; admin seulement', async () => {
    expect((await A.rpc('a_surveiller')).error?.message).toBe('interdit');
    const { data, error } = await ADM.rpc('a_surveiller');
    expect(error).toBeNull();
    const ids = (data as { fiche_id: string }[]).map((r) => r.fiche_id);
    // Tous les comptes de test ont moins de 30 jours : les fiches de la ville y sont.
    expect(ids).toContain(f.top1);
    expect((data as { fiche_id: string; nb: number; nb_neufs: number }[]).find((r) => r.fiche_id === f.top1))
      .toMatchObject({ nb: 5, nb_neufs: 5 });
  });

  test('palmarès figé par l’admin, badge lisible, masqué si l’interrupteur est coupé', async () => {
    expect((await A.rpc('figer_palmares', { p_mois: moisCourant() })).error?.message).toBe('interdit');
    expect((await ADM.rpc('figer_palmares', { p_mois: moisCourant() })).error).toBeNull();
    expect((await ADM.rpc('figer_palmares', { p_mois: moisCourant() })).error).toBeNull(); // rejouable

    const { data } = await anonClient().from('palmares').select('mois, rang, ville_id, role').eq('fiche_id', f.top1);
    expect(data).toEqual(expect.arrayContaining([{ mois: moisCourant(), rang: 1, ville_id: ville, role: 'coloc' }]));
    const { data: v } = await anonClient().from('palmares').select('ville_id, role').eq('fiche_id', f.vendeur);
    expect(v).toEqual(expect.arrayContaining([{ ville_id: null, role: 'vendeur' }]));
    await admin.from('fiches').update({ dans_le_top: false }).eq('id', f.top1);
    expect((await anonClient().from('palmares').select('rang').eq('fiche_id', f.top1)).data).toEqual([]);
    await admin.from('fiches').update({ dans_le_top: true }).eq('id', f.top1);
  });
});
