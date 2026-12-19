// Découpe un texte Markdown en blocs. Un titre, ou un paragraphe suivi d'une liste sans ligne vide entre les deux,
// devient plusieurs blocs (sinon la liste se fondrait dans le paragraphe).
const couper = (b: string): string[] => {
  const k = b.startsWith('#') ? b.indexOf('\n') : /^(- |\d+\. |\|)/.test(b) ? -1 : b.search(/\n(- |\d+\. )/);
  return k > 0 ? [b.slice(0, k).trim(), ...couper(b.slice(k + 1).trim())] : [b];
};
export const blocsMarkdown = (texte: string) => texte.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).flatMap(couper);
