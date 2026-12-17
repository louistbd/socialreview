// Remplit la table villes depuis GeoNames (CC BY 4.0, https://www.geonames.org).
// Télécharger dans un dossier : export/dump/cities1000.zip (dézippé) et admin1CodesASCII.txt, puis :
//   node scripts/importer-villes.mjs <dossier>
// On garde tout le Canada (petites municipalités du Québec) et les villes de 5000 hab. et plus ailleurs.
// Idempotent (upsert sur le geonameid).
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

const dossier = process.argv[2];
const env = parseEnv(readFileSync('.env', 'utf8'));
const db = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const lignes = (f) => readFileSync(join(dossier, f), 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t'));
const regions = new Map(lignes('admin1CodesASCII.txt').map(([code, nom]) => [code, nom]));
const villes = lignes('cities1000.txt')
  .map((c) => ({ id: +c[0], nom: c[1], pays: c[8], region: regions.get(`${c[8]}.${c[10]}`) ?? null, population: +c[14] || 0 }))
  .filter((v) => /^[A-Z]{2}$/.test(v.pays) && (v.pays === 'CA' || v.population >= 5000));

for (let i = 0; i < villes.length; i += 1000) {
  const { error } = await db.from('villes').upsert(villes.slice(i, i + 1000));
  if (error) throw error;
}
console.log(`${villes.length} villes importées`);
