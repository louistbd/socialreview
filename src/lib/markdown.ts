// Découpe un texte Markdown en blocs. Un titre, ou un paragraphe suivi d'une liste sans ligne vide entre les deux,
// devient plusieurs blocs (sinon la liste se fondrait dans le paragraphe).
const couper = (b: string): string[] => {
  const k = b.startsWith('#') ? b.indexOf('\n') : /^(- |\d+\. |\|)/.test(b) ? -1 : b.search(/\n(- |\d+\. )/);
  return k > 0 ? [b.slice(0, k).trim(), ...couper(b.slice(k + 1).trim())] : [b];
};
export const blocsMarkdown = (texte: string) => texte.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).flatMap(couper);

// Les puces d'une liste, avec un niveau d'imbrication : « - a » (0) et « ··- b » (1, indentée d'au moins 2 espaces).
export const itemsListe = (b: string) => b.split(/\n(?=\s*(?:- |\d+\. ))/).map((l) => ({
  niveau: /^\s{2,}/.test(l) ? 1 : 0,
  texte: l.trim().replace(/^(- |\d+\. )/, '').replace(/\n\s*/g, ' '),
}));
