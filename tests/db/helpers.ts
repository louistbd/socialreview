import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Lu à la main : jest isole process.env, et Expo remplace process.env.EXPO_PUBLIC_* à la compilation.
const env = parseEnv(readFileSync('.env', 'utf8')) as Record<string, string>;
const url = env['EXPO_PUBLIC_SUPABASE_URL']!;
const publishable = env['EXPO_PUBLIC_SUPABASE_KEY']!;
const secret = env['SUPABASE_SECRET_KEY']!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

export const adminClient = () => createClient(url, secret, opts);
export const anonClient = () => createClient(url, publishable, opts);
export const uniq = () => Math.random().toString(36).slice(2, 7);

// Jest charge ce module une fois par fichier de test : chaque fichier a son préfixe d'@Insta,
// et cleanup() n'efface que ses propres données (les fichiers tournent en parallèle).
const PREFIXE = `t_${uniq()}_`;
export const insta = () => PREFIXE + uniq();

export type TestUser = SupabaseClient & { uid: string };
const created: string[] = [];
const emails: string[] = [];

// Tous les comptes et fiches de test commencent par « t_ » pour pouvoir les nettoyer.
// Compte sans session : la connexion par mot de passe est limitée par Supabase Auth (par IP).
export async function makeCompte(base: string) {
  const pseudo = `t_${base}_${uniq()}`;
  const email = `${pseudo}@example.com`;
  const password = `Pw-${uniq()}${uniq()}`;
  const { data, error } = await adminClient().auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { pseudo, majeur: true, charte: true },
  });
  if (error) throw error;
  created.push(data.user.id);
  emails.push(email);
  return { uid: data.user.id, email, password };
}

export async function makeUser(base: string): Promise<TestUser> {
  const { uid, email, password } = await makeCompte(base);
  const c = anonClient();
  const r = await c.auth.signInWithPassword({ email, password });
  if (r.error) throw r.error;
  return Object.assign(c, { uid });
}

export async function cleanup() {
  const admin = adminClient();
  if (created.length) {
    const ids = created.join(',');
    // Depuis la v5, fiches.created_by est toujours vide : les fiches créées se retrouvent par leurs avis.
    const { data: notees } = await admin.from('avis').select('fiche_id, fiche:fiches!inner(nom)')
      .in('author_id', created).like('fiche.nom', 't\\_%');
    await admin.from('fiches').delete().or(`created_by.in.(${ids}),owner_id.in.(${ids})`);
    if (notees?.length) await admin.from('fiches').delete().in('id', notees.map((a) => a.fiche_id));
    await admin.from('archives').delete().in('retire_par', created);
    await admin.from('expulsions').delete().in('user_id', created); // gardées après suppression du compte
  }
  // Fiches sans créateur ni propriétaire (créées par la clé admin) : reconnues à leur @ de test.
  await admin.from('fiches').delete().like('insta', PREFIXE.replace(/_/g, '\\_') + '%');
  await admin.from('emails_bannis').delete().in('email', emails);
  await admin.from('blocked_instas').delete().like('insta', PREFIXE.replace(/_/g, '\\_') + '%');
  for (const id of created) await admin.auth.admin.deleteUser(id);
}
