// La fausse base doit suivre la vraie : mêmes tables, colonnes, fonctions et qualités que supabase/migrations.
import fs from 'fs';
import path from 'path';
import { QUALITES_PAR_ROLE } from '../src/lib/api';

jest.mock('../src/lib/supabase', () => ({ supabase: {} })); // api.ts crée sinon un vrai client

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { creerBase, COLONNES, QUALITES_DU_ROLE } = require('../scripts/base-simulee');
const racine = path.join(__dirname, '..');
const lire = (dossier: string): string[] => fs.readdirSync(path.join(racine, dossier), { withFileTypes: true })
  .flatMap((f) => (f.isDirectory() ? lire(`${dossier}/${f.name}`) : [fs.readFileSync(path.join(racine, dossier, f.name), 'utf8')]));
const sql = lire('supabase/migrations').join('\n');
const appli = lire('src').join('\n');
const uniques = (motif: RegExp, texte: string) => [...new Set([...texte.matchAll(motif)].map((m) => m[1]))].sort();

test('chaque table et chaque fonction utilisées par l’appli existent dans la fausse base', () => {
  const tables = uniques(/\.from\('(\w+)'\)/g, appli);
  const fonctions = uniques(/\brpc\('(\w+)'/g, appli);
  expect(tables.length).toBeGreaterThan(5);
  expect(tables.filter((t) => !COLONNES[t])).toEqual([]);
  expect(fonctions.filter((f) => !creerBase().RPC[f])).toEqual([]);
});

// Écrit par Sécurité dans 20261223100000_v6_droits_personnes.sql, d'après un contrat commun. Sans effet dès que ce fichier est là.
const V6 = /create table public\.demandes_retrait/.test(sql) ? [] : ['demandes_retrait', 'mes_donnees', 'demander_retrait', 'traiter_demande_retrait'];

if (!/function public\.mes_fiches/.test(sql)) V6.push('mes_fiches', 'admin_moi', 'fiches.recuperee');

if (!/create table public\.retours/.test(sql)) V6.push('retours', 'envoyer_retour', 'lister_retours', 'marquer_retour_lu');

test('chaque colonne et chaque fonction de la fausse base existent dans les migrations', () => {
  const absentes = Object.entries(COLONNES as Record<string, string[]>)
    .filter(([table]) => !V6.includes(table)).flatMap(([table, colonnes]) => colonnes.filter((c) => !new RegExp(`\\b${c}\\b`).test(sql)).map((c) => `${table}.${c}`)).filter((c) => !V6.includes(c));
  expect(absentes).toEqual([]);
  expect(Object.keys(creerBase().RPC).filter((f) => !V6.includes(f) && !sql.includes(`function public.${f}(`))).toEqual([]);
});

test('les qualités par rôle sont les mêmes dans l’appli, la fausse base et les migrations', () => {
  const definitions = sql.split('function private.qualites_du_role(p_role text)');
  const derniere = definitions[definitions.length - 1].split('$$')[1];
  const enBase = Object.fromEntries([...derniere.matchAll(/when '(\w+)' then array\[([^\]]+)\]/g)]
    .map((m) => [m[1], [...m[2].matchAll(/'(\w+)'/g)].map((q) => q[1])]));
  expect(QUALITES_DU_ROLE).toEqual(enBase);
  expect(Object.fromEntries(Object.entries(QUALITES_PAR_ROLE).map(([r, q]) => [r, Object.keys(q)]))).toEqual(enBase);
});

test('une colonne ou une fonction inconnue est refusée comme par la vraie base', () => {
  const lireAdresse = (methode: string, chemin: string) =>
    creerBase().repondre({ methode, url: `https://exemple.supabase.co/rest/v1/${chemin}`, corps: {} }).corps.code;
  expect(lireAdresse('GET', 'fiches?select=photo')).toBe('42703');
  expect(lireAdresse('GET', 'photos?select=*')).toBe('PGRST205');
  expect(lireAdresse('POST', 'rpc/noter_v9')).toBe('PGRST202');
});
