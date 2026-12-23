import { DemanderAvis } from '@/components/DemanderAvis';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Action, Bouton, C, Champ, Ecran, Erreur, Groupe, Ligne, Monogramme, NIVEAU_2, Points, Section, SqueletteLigne, T, Vide } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { normalizeInsta } from '@/lib/insta';
import { escapeLike } from '@/lib/recherche';
import { lireFiches } from '@/lib/identite';
import { supabase } from '@/lib/supabase';
import { nomDe, type Fiche, type Stats } from '@/lib/types';
import { recupereesSeulement } from '@/lib/reglages';
import { useSession } from '@/lib/useSession';
import { lieu } from '@/lib/villes';

type Resultat = Fiche & { stats?: Stats };

export default function Chercher() {
  const { session } = useSession();
  const [q, setQ] = useState('');
  const [resultats, setResultats] = useState<Resultat[] | null>(null);
  const [cherche, setCherche] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const connecte = !!session;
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
      setResultats(fiches.map((f) => ({ ...f, stats: (stats as Stats[] | null)?.find((s) => s.fiche_id === f.id) })));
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
    <Ecran plein titre="Chercher">
      <Champ label="Nom ou @" value={q} onChangeText={setQ} autoCapitalize="none" autoCorrect={false} spellCheck={false}
        returnKeyType="search" inputMode="search" chargement={cherche} grand
        viser={!!saisir} onFocus={() => { if (saisir) router.setParams({ saisir: undefined }); }} />
      <Erreur texte={erreur} />

      {resultats === null ? (
        cherche ? <Groupe>{[0, 1, 2].map((i) => <SqueletteLigne key={i} />)}</Groupe> : (
          <>
            <Section titre="Trois façons de trouver quelqu'un" />
            <Points points={[
              ['moi', 'Son nom', 'Trois lettres suffisent pour commencer.'],
              ['chercher', 'Son @ Instagram', 'Le plus sûr quand plusieurs personnes ont le même nom.'],
              ['lien', 'Le lien de son profil', 'Copie-le dans Instagram et colle-le ici.'],
            ]} />
          </>
        )
      ) : resultats.length === 0 ? (
        <>
        <Vide icone="plus" titre="Personne à ce nom pour l'instant"
          texte={connecte ? "Vérifie l'orthographe, ou cherche son @Insta. Tu as eu affaire à elle comme coloc, proprio, vendeur(se) ou prestataire ? Laisse le premier avis." : 'Connecte-toi pour chercher parmi toutes les fiches, ou pour créer la sienne.'}
          action={recupereesSeulement ? undefined : connecte ? `Noter «\u00a0${tape}\u00a0»` : 'Se connecter'} onAction={creer} />
          {/* On cherche souvent son propre nom en premier : sans ça, la seule suite serait de se noter soi-même. */}
          {connecte && !recupereesSeulement && (
            <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
              <Action titre="C'est toi ? Demande ton premier avis" onPress={() => setDemande(true)} />
              <DemanderAvis visible={demande} onClose={() => setDemande(false)} nomDepart={commeInsta ? '' : tape} />
            </View>
          )}
          </>
      ) : (
        <>
          <Text accessibilityLiveRegion="polite" style={T.mention}>{resultats.length} {resultats.length > 1 ? 'fiches' : 'fiche'}</Text>
          <Groupe>
            {resultats.map((f) => (
              <Ligne key={f.id} titre={nomDe(f)} onPress={() => router.push(`/fiche/${f.id}`)}
                label={`${nomDe(f)}, ${f.stats?.nb ? `${f.stats.nb} avis` : 'pas encore d’avis'}`}
                gauche={<Monogramme nom={nomDe(f)} />}
                detail={[f.nom && f.insta && `@${f.insta}`, lieu(f)].filter(Boolean).join(', ') || undefined}
                droite={<Text style={T.mention}>{f.stats?.nb ? `${f.stats.nb} avis` : 'Nouveau'}</Text>} />
            ))}
          </Groupe>
          {connecte && !recupereesSeulement && <Action titre="Ce n'est personne de cette liste ? Créer sa fiche" onPress={creer} />}
        </>
      )}

      {/* Règle de visibilité : dite en clair, sans le mot « récupérée » qu'on ne connaît pas à la première visite. */}
      {!connecte && !(resultats && !resultats.length) && (
        <View style={{ marginTop: 16, padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
          <Text accessibilityRole="header" {...NIVEAU_2} style={T.section}>Cherche parmi tout le monde</Text>
          <Text style={[T.doux, { color: C.texte }]}>Sans compte, tu ne vois que les personnes qui gèrent elles-mêmes leur fiche.</Text>
          <Bouton titre="Créer mon compte" variante="secondaire" onPress={() => router.push('/connexion?mode=inscription')} />
          <Action titre="J'ai déjà un compte" onPress={() => router.push('/connexion')} />
        </View>
      )}
    </Ecran>
  );
}
