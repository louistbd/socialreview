import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Etoiles } from '@/components/Etoiles';
import { Action, C, Champ, Ecran, Erreur, F, Groupe, Ligne, Monogramme, SqueletteLigne, T, Vide, virgule } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { normalizeInsta } from '@/lib/insta';
import { escapeLike } from '@/lib/recherche';
import { supabase } from '@/lib/supabase';
import { nomDe, SELECT_FICHE, type Fiche, type Stats } from '@/lib/types';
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

  useEffect(() => {
    // Un lien de profil Instagram collé tel quel devient le @.
    const texte = q.includes('instagram.com') ? normalizeInsta(q) ?? '' : q.trim().replace(/^@/, '');
    let perime = false;
    const t = setTimeout(async () => {
      if (texte.length < 3) { setResultats(null); setCherche(false); return; }
      setCherche(true);
      const motif = `%${escapeLike(texte)}%`;
      // Règle de visibilité : sans compte, seulement les fiches récupérées.
      const base = () => {
        const r = supabase.from('fiches').select(SELECT_FICHE).limit(20);
        return connecte ? r : r.not('owner_id', 'is', null);
      };
      const [parNom, parInsta] = await Promise.all([base().ilike('nom', motif), base().ilike('insta', motif)]);
      const fiches = [...(parNom.data ?? []), ...(parInsta.data ?? [])]
        .filter((f, i, tous) => tous.findIndex((g) => g.id === f.id) === i).slice(0, 20) as unknown as Fiche[];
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
        returnKeyType="search" inputMode="search" chargement={cherche} grand />
      {!connecte && (
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 4 }}>
          <Text style={T.doux}>Sans compte, tu ne vois que les fiches récupérées.</Text>
          <Action titre="Se connecter" onPress={() => router.push('/connexion')} />
        </View>
      )}
      <Erreur texte={erreur} />

      {resultats === null ? (
        cherche ? <Groupe>{[0, 1, 2].map((i) => <SqueletteLigne key={i} />)}</Groupe> : (
          <Vide icone="chercher" titre="Cherche quelqu'un"
            texte="Cherche une personne par son nom ou son @Instagram. Tu peux aussi coller le lien de son profil." />
        )
      ) : resultats.length === 0 ? (
        <Vide icone="plus" titre="Personne à ce nom pour l'instant"
          texte={connecte ? "Vérifie l'orthographe, ou cherche son @Insta. Tu as eu affaire à elle comme coloc, proprio, vendeur·se ou prestataire ? Laisse le premier avis." : 'Connecte-toi pour chercher parmi toutes les fiches, ou pour créer la sienne.'}
          action={connecte ? `Noter « ${tape} »` : 'Se connecter'} onAction={creer} />
      ) : (
        <>
          <Text style={T.mention}>{resultats.length} {resultats.length > 1 ? 'fiches' : 'fiche'}</Text>
          <Groupe>
            {resultats.map((f) => (
              <Ligne key={f.id} titre={nomDe(f)} onPress={() => router.push(`/fiche/${f.id}`)}
                label={`${nomDe(f)}${f.stats?.moyenne != null ? `, ${virgule(Number(f.stats.moyenne))} sur 5, ${f.stats.nb} avis` : ', pas encore de note'}`}
                gauche={<Monogramme nom={nomDe(f)} />}
                detail={[f.nom && f.insta && `@${f.insta}`, lieu(f)].filter(Boolean).join(', ') || undefined}
                droite={f.stats?.moyenne != null ? (
                  <View style={{ alignItems: 'flex-end', gap: 3 }}>
                    <Text style={{ fontFamily: F.demi, fontSize: 16, color: C.texte }}>{virgule(Number(f.stats.moyenne))}</Text>
                    <Etoiles valeur={Number(f.stats.moyenne)} taille={11} />
                  </View>
                ) : <Text style={T.mention}>Nouveau</Text>} />
            ))}
          </Groupe>
          {connecte && <Action titre="Ce n'est personne de cette liste ? Créer sa fiche" onPress={creer} />}
        </>
      )}
    </Ecran>
  );
}
