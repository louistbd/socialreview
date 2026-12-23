// Un visage dessiné pour chaque nom : toujours le même pour le même nom, et rien d'autre que le nom n'y entre.
// Les couleurs de peau n'existent pas (bleu, vert, rose…) et les accessoires sortent au hasard, sans rien de religieux ni de genré :
// le portrait ne dit rien de la vraie personne.
export type Forme = { d: string; fond?: string; trait?: string; epais?: number; opacite?: number };
export type Humeur = 'penaud' | 'gene' | 'neutre' | 'content' | 'fier';
export type Tenue = { fond: string; motif: string; peau: string; habit: string; chapeau: string };

const NOIR = '#111111', BLANC = '#FFFFFF';

// Le jaune est à Avisé : aucun fond n'est jaune.
export const TENUES: Tenue[] = [
  { fond: '#FF5A36', motif: '#FF7D5C', peau: '#BFE4FA', habit: '#111111', chapeau: '#FFCF1A' },
  { fond: '#1C76DB', motif: '#3C90EE', peau: '#FFE392', habit: '#FFFFFF', chapeau: '#FF5A36' },
  { fond: '#17965A', motif: '#2DAE70', peau: '#FFC4DA', habit: '#FFCF1A', chapeau: '#111111' },
  { fond: '#FF9AC1', motif: '#FFB4D1', peau: '#FFFFFF', habit: '#D2263C', chapeau: '#17965A' },
  { fond: '#93D3F3', motif: '#B2E1F8', peau: '#FF9270', habit: '#123F8F', chapeau: '#FFFFFF' },
  { fond: '#8B1C3F', motif: '#A5325A', peau: '#FF9AC1', habit: '#93D3F3', chapeau: '#FF9A2B' },
  { fond: '#FF9A2B', motif: '#FFB25C', peau: '#C4EAD6', habit: '#1C76DB', chapeau: '#111111' },
  { fond: '#0F5240', motif: '#1F6B55', peau: '#FFE392', habit: '#FF9AC1', chapeau: '#FF5A36' },
];

// Noir ou blanc, selon le fond : seuls le bordeaux et le vert sombre demandent du blanc.
export const encreSur = (fond: string) => (fond === '#8B1C3F' || fond === '#0F5240' ? BLANC : NOIR);

const rond = (x: number, y: number, r: number, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0z`;
const plein = (d: string, fond: string): Forme => ({ d, fond });
const trait = (d: string, epais = 2.6, couleur = NOIR): Forme => ({ d, trait: couleur, epais });

// Demi-largeur de chaque tête à la hauteur des oreilles, pour y coller oreilles, cheveux et chapeaux.
const TETES: { d: string; l: number }[] = [
  { d: rond(50, 47, 21, 26), l: 21 },
  { d: 'M29 37Q29 21 44 21H56Q71 21 71 37V52Q71 73 50 73Q29 73 29 52Z', l: 21 },
  { d: 'M50 21C62 21 66 31 68 43C71 58 66 74 50 74C34 74 29 58 32 43C34 31 38 21 50 21Z', l: 19.5 },
  { d: rond(50, 47, 18.5, 27), l: 18.5 },
  { d: rond(50, 48, 24, 25), l: 24 },
];

const YEUX: ((peau: string) => Forme[])[] = [
  () => [plein(rond(42, 46, 2.7, 3.6), NOIR), plein(rond(58, 46, 2.7, 3.6), NOIR)],
  () => [plein(rond(41.5, 46, 5.4), BLANC), plein(rond(58.5, 46, 5.4), BLANC), plein(rond(43, 46.6, 2.7), NOIR), plein(rond(60, 46.6, 2.7), NOIR)],
  // Paupières lourdes.
  (peau) => [
    plein(rond(41.5, 46, 5.4), BLANC), plein(rond(58.5, 46, 5.4), BLANC), plein(rond(41.5, 47.4, 2.6), NOIR), plein(rond(58.5, 47.4, 2.6), NOIR),
    plein('M35.6 45.6Q36 40 41.5 40T47.4 45.6Z', peau), plein('M52.6 45.6Q53 40 58.5 40T64.4 45.6Z', peau),
    trait('M35.8 45.8H47.2M52.8 45.8H64.2', 2.4),
  ],
  () => [trait('M37.5 47.5Q42 42 46.5 47.5M53.5 47.5Q58 42 62.5 47.5', 2.8)],
  () => [plein(rond(42, 46.5, 2.7, 3.6), NOIR), trait('M53.5 47.5Q58 42.5 62.5 47.5', 2.8)],
  () => [plein(rond(42, 47, 2.4), NOIR), plein(rond(58, 47, 2.4), NOIR), trait('M37 40.5L46 39M54 39L63 40.5', 3.4)],
];

const NEZ: ((ombre: string) => Forme[])[] = [
  () => [trait('M50.5 46L46.5 56.5Q48.5 58.5 52 57.5', 2.4)],
  () => [trait('M46.5 55Q50 59.5 53.5 55', 2.6)],
  (o) => [plein('M50 43L44.5 57.5H55.5Z', o)],
  (o) => [plein(rond(50, 54.5, 4.4), o)],
];

const BOUCHES: Record<string, Forme[]> = {
  sourire: [trait('M42 63.5Q50 70 58 63.5', 2.8)],
  coin: [trait('M44 65.5Q52 67.5 57.5 62.5', 2.8)],
  dents: [plein('M41 62.5H59Q57.5 71 50 71T41 62.5Z', NOIR), plein('M43 62.5H57Q56.6 65.6 55.5 66H44.5Q43.4 65.6 43 62.5Z', BLANC)],
  droite: [trait('M45 65H55.5', 2.8)],
  large: [trait('M39.5 62.5Q50 72 60.5 62.5M38.5 61L40.8 64M61.5 61L59.2 64', 2.6)],
  moue: [trait('M44 67Q50 62.5 56 67', 2.8)],
  sifflote: [plein(rond(54, 65.5, 2.8, 3), NOIR)],
};

// Ce que la personne porte sur la tête. `derriere` passe sous le visage.
type Coiffe = (l: number, c: string) => { derriere?: Forme[]; devant: Forme[] };
const COIFFES: Coiffe[] = [
  // Bonnet à pompon
  (l, c) => ({ devant: [
    plein(rond(50, 9.5, 5.5), c === NOIR ? '#FFFFFF' : NOIR), plein(`M${50 - l - 2} 34C${50 - l - 2} 18 ${50 - l + 7} 12 50 12S${50 + l + 2} 18 ${50 + l + 2} 34Z`, c),
    plein(`M${50 - l - 4} 29H${50 + l + 4}Q${50 + l + 5} 33 ${50 + l + 4} 37H${50 - l - 4}Q${50 - l - 5} 33 ${50 - l - 4} 29Z`, c === NOIR ? '#FFFFFF' : NOIR),
  ] }),
  // Casquette de côté
  (l, c) => ({ devant: [
    plein(`M${50 - l - 1.5} 35C${50 - l - 1.5} 20 ${50 - l + 6} 14 50 14S${50 + l + 1.5} 20 ${50 + l + 1.5} 35Z`, c),
    plein(`M${50 + l - 14} 30.5H${50 + l + 8}Q${50 + l + 15} 31 ${50 + l + 15} 36.5H${50 + l - 14}Z`, c), trait(`M${50 - l - 1} 35H${50 + l + 14}`, 1.8, c === NOIR ? '#555555' : NOIR), plein(rond(50, 13.8, 2), NOIR),
  ] }),
  // Bob
  (l, c) => ({ devant: [
    plein(`M${50 - l + 3} 27L${50 - l + 6} 15Q50 10 ${50 + l - 6} 15L${50 + l - 3} 27Z`, c), plein(`M${50 - l + 1} 26H${50 + l - 1}L${50 + l + 9} 38Q50 33.5 ${50 - l - 9} 38Z`, c),
    trait(`M${50 - l + 2} 26.6H${50 + l - 2}`, 2, c === NOIR ? '#777777' : NOIR),
  ] }),
  // Béret
  (l, c) => ({ devant: [
    trait('M56 13L58 7.5', 3, c), plein(`M${50 - l - 3} 31C${50 - l - 11} 22 ${50 - l + 6} 11 52 11.5C${50 + l} 12 ${50 + l + 14} 20 ${50 + l + 5} 28Q50 25 ${50 - l - 3} 31Z`, c),
  ] }),
  // Boucles
  (l) => ({
    derriere: [[-l - 2, 36, 8], [l + 2, 36, 8], [-l - 3, 47, 7], [l + 3, 47, 7]].map(([x, y, r]) => plein(rond(50 + x, y, r), NOIR)),
    devant: [[-l + 2, 26, 8.5], [-l / 2 + 1, 19, 9], [2, 16, 9.5], [l / 2 + 3, 20, 9], [l - 1, 27, 8.5]].map(([x, y, r]) => plein(rond(50 + x, y, r), NOIR)),
  }),
  // Coupe au bol
  (l) => ({
    derriere: [plein(`M${50 - l - 5} 62V38C${50 - l - 5} 20 ${50 - 10} 13 50 13S${50 + l + 5} 20 ${50 + l + 5} 38V62Q${50 + l} 66 ${50 + l - 4} 62H${50 - l + 4}Q${50 - l} 66 ${50 - l - 5} 62Z`, NOIR)],
    devant: [plein(`M${50 - l - 1} 37.5C${50 - l - 1} 22 ${50 - 10} 16 50 16S${50 + l + 1} 22 ${50 + l + 1} 37.5Q50 34 ${50 - l - 1} 37.5Z`, NOIR)],
  }),
  // Chignon
  (l) => ({ devant: [plein(rond(50, 11, 8), NOIR), plein(`M${50 - l - 1.5} 42C${50 - l - 2} 24 ${50 - 11} 17 50 17S${50 + l + 2} 24 ${50 + l + 1.5} 42Q${50 + l - 3} 30 ${50 + 4} 28Q${50 - l + 5} 29 ${50 - l - 1.5} 42Z`, NOIR)] }),
  // Raie sur le côté
  (l) => ({ devant: [plein(`M${50 - l - 1.5} 42C${50 - l - 4} 20 ${50 - 8} 13 ${50 + 6} 15C${50 + l + 1} 16 ${50 + l + 4} 27 ${50 + l + 1.5} 41Q${50 + l - 1} 33 ${50 + l - 6} 30Q${50 - 2} 32 ${50 - 8} 25Q${50 - l + 1} 31 ${50 - l - 1.5} 42Z`, NOIR)] }),
  // Casque audio
  (l, c) => ({ devant: [
    plein(`M${50 - l + 1} 36C${50 - l + 2} 26 ${50 - 9} 20 50 20S${50 + l - 2} 26 ${50 + l - 1} 36Q50 27 ${50 - l + 1} 36Z`, NOIR),
    trait(`M${50 - l - 3} 46V38C${50 - l - 3} 20 ${50 - 12} 13 50 13S${50 + l + 3} 20 ${50 + l + 3} 38V46`, 4.4, c === NOIR ? '#FFFFFF' : c),
    plein(`M${50 - l - 8} 42Q${50 - l - 8} 38 ${50 - l - 3} 38H${50 - l + 1}V56H${50 - l - 3}Q${50 - l - 8} 56 ${50 - l - 8} 52ZM${50 + l + 8} 42Q${50 + l + 8} 38 ${50 + l + 3} 38H${50 + l - 1}V56H${50 + l + 3}Q${50 + l + 8} 56 ${50 + l + 8} 52Z`, c === NOIR ? '#FFFFFF' : c),
  ] }),
  // Bandeau de sport
  (l, c) => ({ devant: [
    plein(`M${50 - l - 1} 36C${50 - l - 1} 19 ${50 - 11} 13 50 13S${50 + l + 1} 19 ${50 + l + 1} 36Z`, NOIR),
    plein(`M${50 - l - 1.5} 29H${50 + l + 1.5}V37H${50 - l - 1.5}Z`, c === NOIR ? '#FFFFFF' : c),
  ] }),
  // Épis
  (l) => ({ devant: [plein(`M${50 - l - 1.5} 41L${50 - l - 5} 24L${50 - l + 4} 25L${50 - l + 5} 12L${50 - 5} 18L${50 + 2} 7L${50 + 7} 17L${50 + l - 1} 12L${50 + l - 2} 24L${50 + l + 6} 25L${50 + l + 1.5} 41Q${50 + l - 3} 31 50 30.5T${50 - l - 1.5} 41Z`, NOIR)] }),
  // Casque de vélo
  (l, c) => ({ devant: [
    trait(`M${50 - l + 1} 36L${50 - l + 5} 66M${50 + l - 1} 36L${50 + l - 5} 66`, 1.8),
    plein(`M${50 - l - 4} 35C${50 - l - 5} 17 ${50 - 13} 9 50 9S${50 + l + 5} 17 ${50 + l + 4} 35Q50 29 ${50 - l - 4} 35Z`, c === NOIR ? '#FFFFFF' : c),
    plein('M46.6 12H53.4L54.6 27H45.4ZM35.5 17L42 13.5L40.5 28L33 29.5ZM64.5 17L58 13.5L59.5 28L67 29.5Z', NOIR),
  ] }),
];
// Pour le n° 1 du mois.
const COURONNE: Coiffe = (l) => ({ devant: [
  plein(`M${50 - l - 1} 34L${50 - l - 5} 12L${50 - l / 2} 22L50 6L${50 + l / 2} 22L${50 + l + 5} 12L${50 + l + 1} 34Q50 29 ${50 - l - 1} 34Z`, '#FFCF1A'),
  trait(`M${50 - l - 1} 34L${50 - l - 5} 12L${50 - l / 2} 22L50 6L${50 + l / 2} 22L${50 + l + 5} 12L${50 + l + 1} 34Q50 29 ${50 - l - 1} 34Z`, 2.2),
] });

const LUNETTES: Forme[][] = [
  [], [], [],
  [trait(`${rond(41, 46.5, 7.2)}${rond(59, 46.5, 7.2)}M48.2 46.5H51.8`, 2.2)],
  [trait('M33.5 40.5H48V52H33.5ZM52 40.5H66.5V52H52ZM48 44.5H52', 2.2)],
  [plein('M33 41.5H48.6V46Q48 53 41 53T33 46ZM51.4 41.5H67V46Q66 53 59 53T51.4 46Z', NOIR), trait('M33 42.4H67', 2.4)],
];

const HABITS: ((c: string, autre: string) => Forme[])[] = [
  () => [],
  (_, a) => [trait('M39 81Q50 90 61 81', 3.2, a)], // col
  (_, a) => [trait('M17 95H83M24 88.5H37M63 88.5H76', 3, a)], // marinière
  (c, a) => [plein('M40 74H60V85Q50 90 40 85Z', c), trait('M40 78.5Q50 83 60 78.5', 1.8, a)], // col roulé
  (_, a) => [trait('M44 84L43 95M56 84L57 95', 2.4, a), plein(`${rond(43, 96, 1.8)}${rond(57, 96, 1.8)}`, a)], // capuche
];

// Le même nom donne toujours le même tirage, dans chaque appli et sur chaque appareil.
export function graine(nom: string) {
  let h = 2166136261;
  for (const c of nom.replace(/^@/, '').trim().toLowerCase()) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return h >>> 0; };
}
export const tenueDe = (nom: string) => TENUES[graine(nom)() % TENUES.length];

const HUMEURS: Record<Humeur, { yeux: number; bouche: keyof typeof BOUCHES }> = {
  penaud: { yeux: 1, bouche: 'moue' }, gene: { yeux: 2, bouche: 'sifflote' }, neutre: { yeux: 0, bouche: 'droite' },
  content: { yeux: 0, bouche: 'sourire' }, fier: { yeux: 3, bouche: 'dents' },
};

// Le buste, dans un carré de 100, posé sur le bord du bas. `humeur` ne sert qu'aux personnages inventés de la présentation :
// une vraie personne garde le visage tiré de son nom, quelle que soit sa note.
export function visage(nom: string, { humeur, couronne }: { humeur?: Humeur; couronne?: boolean } = {}): { tenue: Tenue; formes: Forme[] } {
  const de = graine(nom);
  const tenue = TENUES[de() % TENUES.length];
  const pige = <T,>(liste: readonly T[]) => liste[de() % liste.length];
  const tete = pige(TETES), coiffe = pige(COIFFES), nez = pige(NEZ), habit = pige(HABITS);
  let yeux = pige(YEUX), bouche = BOUCHES[pige(['sourire', 'coin', 'dents', 'droite', 'large'])];
  const lunettes = pige(LUNETTES), joues = de() % 3 === 0;
  if (humeur) { yeux = YEUX[HUMEURS[humeur].yeux]; bouche = BOUCHES[HUMEURS[humeur].bouche]; }
  const { peau, habit: tissu, chapeau } = tenue;
  const autre = tissu === NOIR ? BLANC : NOIR;
  const { derriere = [], devant } = (couronne ? COURONNE : coiffe)(tete.l, chapeau);
  return {
    tenue,
    formes: [
      ...derriere,
      plein('M8 102C9 87 24 82 38 79.5V66H62V79.5C76 82 91 87 92 102Z', tissu),
      plein('M41 62H59V79Q50 87.5 41 79Z', peau),
      { d: 'M41 73Q50 80 59 72V76Q50 83 41 77Z', fond: NOIR, opacite: 0.14 },
      ...habit(tissu, autre),
      plein(`${rond(50 - tete.l, 49, 5)}${rond(50 + tete.l, 49, 5)}`, peau),
      plein(tete.d, peau),
      ...(joues ? [{ d: `${rond(37, 57, 4)}${rond(63, 57, 4)}`, fond: tenue.fond, opacite: 0.35 }] : []),
      ...yeux(peau), ...nez(tenue.fond), ...bouche, ...lunettes, ...devant,
    ],
  };
}

// Le fond d'une vignette, dans un rectangle de 100 × 130 : un motif par nom, comme au dos d'un paquet de cartes.
export function motif(nom: string): Forme[] {
  const de = graine(`${nom}/motif`);
  const { motif: c } = tenueDe(nom);
  const genres: (() => Forme[])[] = [
    // Rayons
    () => [plein(Array.from({ length: 9 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 9, b = a + Math.PI / 9, p = (t: number) => `${(50 + 160 * Math.cos(t)).toFixed(1)} ${(78 + 160 * Math.sin(t)).toFixed(1)}`;
      return `M50 78L${p(a)}L${p(b)}Z`;
    }).join(''), c)],
    // Rayures en biais
    () => [plein(Array.from({ length: 8 }, (_, i) => `M${i * 32 - 130} 130L${i * 32} 0H${i * 32 + 16}L${i * 32 - 114} 130Z`).join(''), c)],
    // Pois
    () => [plein(Array.from({ length: 35 }, (_, i) => rond(10 + (i % 5) * 20 + (Math.floor(i / 5) % 2) * 10, 10 + Math.floor(i / 5) * 18, 4.6)).join(''), c)],
    // Damier
    () => [plein(Array.from({ length: 24 }, (_, i) => `M${(i % 4) * 25 + (Math.floor(i / 4) % 2 ? 12.5 : 0)} ${Math.floor(i / 4) * 22}h12.5v22h-12.5z`).join(''), c)],
    // Cercles
    () => [62, 46, 30].map((r) => trait(rond(50, 78, r), 8, c)),
    // Vagues
    () => [trait(Array.from({ length: 8 }, (_, i) => `M-10 ${i * 18 + 6}q15 -12 30 0t30 0t30 0t30 0`).join(''), 6, c)],
  ];
  return genres[de() % genres.length]();
}
