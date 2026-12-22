// Le lien « Mot de passe oublié » reçu par courriel : Supabase met la session (ou l'erreur) après le #.
export type LienRecu = { access_token: string; refresh_token: string } | null;

// null : lien absent, expiré, déjà utilisé, ou d'un autre type (confirmation d'inscription…).
export function lireLien(url: string | null): LienRecu {
  const p = new URLSearchParams(url?.split('#')[1] ?? '');
  const access_token = p.get('access_token'), refresh_token = p.get('refresh_token');
  return p.get('type') === 'recovery' && access_token && refresh_token ? { access_token, refresh_token } : null;
}

// Après la connexion, on ne reprend que le parcours Noter : jamais une adresse quelconque reçue par un lien.
export const suiteSure = (suite?: string) => (suite && /^\/noter(\?|$)/.test(suite) ? suite : null);

// L'adresse de Noter avec ses paramètres, à passer en `suite` : le lien « Note-moi » survit à la création du compte.
export function cheminNoter(p: Record<string, string | undefined>) {
  const q = ['fiche', 'role', 'nom', 'insta'].filter((k) => p[k]).map((k) => `${k}=${encodeURIComponent(p[k]!)}`).join('&');
  return `/noter${q ? `?${q}` : ''}`;
}
