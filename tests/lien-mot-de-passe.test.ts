const { fabriquer } = require('../scripts/lien-mot-de-passe');

// Un faux Supabase : ce que l'appel envoie, et chaque réponse que le script doit expliquer.
const base = 'https://projet.example';
let recu: { url: string; cle: unknown; corps: unknown } | null = null;
let repondre: (retour: string) => [number, object];
const vraiFetch = global.fetch;
beforeAll(() => {
  global.fetch = (async (url: string, o: { headers: Record<string, string>; body: string }) => {
    recu = { url, cle: o.headers.apikey, corps: JSON.parse(o.body) };
    const [status, objet] = repondre(new URL(url).searchParams.get('redirect_to')!);
    return { status, ok: status < 300, json: async () => objet };
  }) as unknown as typeof fetch;
});
afterAll(() => { global.fetch = vraiFetch; });
const lien = (retour: string) => `${base}/auth/v1/verify?token=abc&type=recovery&redirect_to=${encodeURIComponent(retour)}`;
const demande = (plus = {}) => fabriquer({ base, cle: 'sb_secret_essai', courriel: 'Ami@example.com', site: 'https://site.example/top', ...plus });

test('le lien revient sur l’écran du nouveau mot de passe', async () => {
  repondre = (r) => [200, { action_link: lien(r) }];
  expect(await demande()).toBe(lien('https://site.example/nouveau-mot-de-passe'));
  expect(recu).toMatchObject({ cle: 'sb_secret_essai', corps: { type: 'recovery', email: 'ami@example.com' } });
  expect(recu!.url).toMatch(/^https:\/\/projet\.example\/auth\/v1\/admin\/generate_link\?/);
});

test('chaque problème se dit clairement', async () => {
  repondre = () => [200, { action_link: lien('https://autre.example') }];
  await expect(demande()).rejects.toThrow(/Redirect URLs/);
  repondre = () => [404, { error_code: 'user_not_found' }];
  await expect(demande()).rejects.toThrow(/Aucun compte/);
  repondre = () => [401, {}];
  await expect(demande()).rejects.toThrow(/clé secrète/);
  await expect(demande({ cle: 'sb_publishable_x' })).rejects.toThrow(/clé publique/);
  await expect(demande({ site: 'site' })).rejects.toThrow(/Écris/);
});
