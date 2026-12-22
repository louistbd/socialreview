export type Suite = 'telecharge' | 'annule';

export async function enregistrerFichier(nom: string, contenu: string): Promise<Suite> {
  const url = URL.createObjectURL(new Blob([contenu], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = nom;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000); // Safari lit l'adresse après le clic
  return 'telecharge';
}
