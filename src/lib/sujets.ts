// Sujets interdits (Juridique, risques-v4.md § 7 n° 8) : un avertissement, jamais un refus.
// Mots entiers seulement : « beau » ne doit pas attraper « beaucoup ». Accents et majuscules ignorés.
const MOTS = [
  // physique
  'moche', 'gros', 'grosse', 'laid', 'laide', 'sexy', 'beau', 'belle',
  // santé
  'malade', 'dépression', 'bipolaire', 'cancer', 'enceinte',
  // religion
  'musulman', 'musulmane', 'juif', 'juive', 'chrétien', 'chrétienne', 'voile', 'kippa',
  // origines
  'arabe', 'noir', 'noire', 'immigré', 'immigrée',
  // vie amoureuse
  'couché', 'couchée', 'baise', 'mon ex', 'son ex', 'copain', 'copine',
];

const sansAccent = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const MOTIF = new RegExp(`(^|[^a-z0-9])(${MOTS.map(sansAccent).join('|')})(?=$|[^a-z0-9])`);

export const sujetInterdit = (texte: string) => MOTIF.test(sansAccent(texte));
