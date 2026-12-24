import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { DemanderAvis } from '@/components/DemanderAvis';
import { LignePersonne, useSuggestions, useVusRecemment, type Personne } from '@/components/Suggestions';
import { TuilesRoles } from '@/components/TuilesRoles';
import { Action, Champ, Ecran, Erreur, Section, SqueletteLigne, T, Vide } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { normalizeInsta } from '@/lib/insta';
import { escapeLike } from '@/lib/recherche';
import { lireFiches } from '@/lib/identite';
import { supabase } from '@/lib/supabase';
import type { Fiche, Stats } from '@/lib/types';
import { recupereesSeulement } from '@/lib/reglages';
import { useSession } from '@/lib/useSession';

export default function Chercher() {
  const { session } = useSession();
  const [q, setQ] = useState('');
  const [resultats, setResultats] = useState<Personne[] | null>(null);
  const [cherche, setCherche] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const connecte = !!session;
  const suggestions = useSuggestions();
  const { vus, effacer } = useVusRecemment();
  const proposes = (suggestions ?? []).filter((f) => !vus.some((v) => v.id === f.id));
  // Venu du champ de l'accueil : on tape tout de suite, sans toucher un deuxième champ.
  const { saisir } = useLocalSearchParams<{ saisir?: string }>();

  useEffect(() => {
    // Un lien de profil Instagram collé tel quel devient le @.
    const texte = q.includes('instagram.com') ? normalizeInsta(q) ?? '' : q.trim().replace(/^@/, '');
    let perime = false;
    const t = setTimeout(async () => {
      if (texte.length < 3) { setResultats(null); setCherche(false); return; }
      setCherche(true);
      const motif = `%${escapeLike(texte)}%`;
      // Règle de visibilité : sans compte, seulement les fiches récupérées.
      const par = (colonne: 'nom' | 'insta') => lireFiches((select, recuperees) => {
        const r = supabase.from('fiches').select(select).ilike(colonne, motif).limit(20);
        return connecte && !recupereesSeulement ? r : recuperees(r);
      });
      const [parNom, parInsta] = await Promise.all([par('nom'), par('insta')]);
      const fiches = ([...(parNom.data ?? []), ...(parInsta.data ?? [])] as unknown as Fiche[])
        .filter((f, i, tous) => tous.findIndex((g) => g.id === f.id) === i).slice(0, 20);
      // v4 : pas de moyenne globale (une note de coloc ne dit rien d'une vendeuse) ; ici, seulement le nombre d'avis.
      const { data: stats } = await supabase.from('fiche_stats').select('*').in('fiche_id', fiches.map((f) => f.id));
      // Une réponse lente ne doit pas remplacer celle d'une recherche plus récente.
      if (perime) return;
      const e = parNom.error ?? parInsta.error;
      setErreur(e ? messageErreur(e) : null);
      setResultats(fiches.map((f) => ({ ...f, nb: (stats as Stats[] | null)?.find((s) => s.fiche_id === f.id)?.nb })));
      setCherche(false);
    }, texte ? 280 : 0);
    return () => { perime = true; clearTimeout(t); };
  }, [q, connecte]);

  const [demande, setDemande] = useState(false);
  const tape = q.trim();
  const commeInsta = tape.startsWith('@') || /^[a-z0-9._]+$/.test(tape) && /[._0-9]/.test(tape);
  const creer = () => {
    haptique.leger();
    if (!session) return router.push('/connexion');
    const insta = normalizeInsta(tape);
    router.push(commeInsta && insta ? `/noter?insta=${encodeURIComponent(insta)}` : `/noter?nom=${encodeURIComponent(tape)}`);
  };

  return (
    <Ecran tete={
      <View style={{ flex: 1, paddingVertical: 6 }}>
        <Champ recherche label="Nom ou @" value={q} onChangeText={setQ} onEffacer={() => setQ('')} autoCapitalize="none" autoCorrect={false} spellCheck={false}
          returnKeyType="search" inputMode="search" chargement={cherche}
          viser={!!saisir} onFocus={() => { if (saisir) router.setParams({ saisir: undefined }); }} />
      </View>
    }>
      <Erreur texte={erreur} />

      {resultats === null ? (
        cherche || !suggestions ? <View>{[0, 1, 2].map((i) => <SqueletteLigne key={i} />)}</View> : (
          // Rien d'écrit : les gens d'abord, puis les six rôles. Jamais un écran blanc.
          <>
            {vus.length > 0 && (
              <View>
                <Section premiere titre="Vus récemment" action={<Action titre="Effacer" onPress={effacer} />} />
                {vus.map((f) => <LignePersonne key={f.id} f={f} court />)}
              </View>
            )}
            {proposes.length > 0 && (
              <View>
                <Section premiere titre="Suggestions" />
                {proposes.map((f) => <LignePersonne key={f.id} f={f} court />)}
              </View>
            )}
            <View style={{ gap: 8 }}>
              <Section premiere titre="Les mieux notés par rôle" />
              <TuilesRoles haut={!vus.length && !proposes.length} label="Les mieux notés, par rôle" onRole={(r) => router.navigate(`/top?role=${r}`)} />
            </View>
            {/* Règle de visibilité : dite en clair, sans le mot « récupérée » qu'on ne connaît pas à la première visite. */}
            {!connecte && <Action titre="Avec un compte, tu vois tout le monde" onPress={() => router.push('/connexion?mode=inscription')} />}
          </>
        )
      ) : resultats.length === 0 ? (
        <View>
          <Vide titre="Personne à ce nom"
            texte={connecte ? "Vérifie l'orthographe, ou laisse le premier avis." : 'Sans compte, tu ne vois pas toutes les fiches.'}
            action={recupereesSeulement ? undefined : connecte ? `Noter «\u00a0${tape}\u00a0»` : 'Se connecter'} onAction={creer} />
          {/* On cherche souvent son propre nom en premier : sans ça, la seule suite serait de se noter soi-même. */}
          {connecte && !recupereesSeulement && (
            <View style={{ alignItems: 'center' }}>
              <Action titre="C'est toi ? Demande ton premier avis" onPress={() => setDemande(true)} />
              <DemanderAvis visible={demande} onClose={() => setDemande(false)} nomDepart={commeInsta ? '' : tape} />
            </View>
          )}
        </View>
      ) : (
        <>
          <Text accessibilityLiveRegion="polite" style={[T.mention, { marginBottom: -8 }]}>{resultats.length} {resultats.length > 1 ? 'fiches' : 'fiche'}</Text>
          <View>
            {resultats.map((f) => <LignePersonne key={f.id} f={f} />)}
          </View>
          {connecte && !recupereesSeulement && <Action titre="Ce n'est personne de cette liste ? Créer sa fiche" onPress={creer} />}
          {!connecte && <Action titre="Avec un compte, tu vois tout le monde" onPress={() => router.push('/connexion?mode=inscription')} />}
        </>
      )}
    </Ecran>
  );
}
