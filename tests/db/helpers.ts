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

export type TestUser = SupabaseClient & { uid: string };
const created: string[] = [];

// Tous les comptes et fiches de test commencent par « t_ » pour pouvoir les nettoyer.
export async function makeUser(base: string): Promise<TestUser> {
  const pseudo = `t_${base}_${uniq()}`;
  const email = `${pseudo}@example.com`;
  const password = `Pw-${uniq()}${uniq()}`;
  const { data, error } = await adminClient().auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { pseudo },
  });
  if (error) throw error;
  created.push(data.user.id);
  const c = anonClient();
  const r = await c.auth.signInWithPassword({ email, password });
  if (r.error) throw r.error;
  return Object.assign(c, { uid: data.user.id });
}

export async function cleanup() {
  const admin = adminClient();
  await admin.from('fiches').delete().like('nom', 't\\_%');
  await admin.from('blocked_instas').delete().like('insta', 't\\_%');
  for (const id of created) await admin.auth.admin.deleteUser(id);
}
