import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Etoiles } from '@/components/Etoiles';
import { Bouton, C, Carte, Champ, Doux, Ecran, Erreur, Titre } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { normalizeInsta } from '@/lib/insta';
import { escapeLike } from '@/lib/recherche';
import { supabase } from '@/lib/supabase';
import { SELECT_FICHE, type Fiche, type Ville } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { libelleVille, lieu } from '@/lib/villes';

export default function Noter() {
  const params = useLocalSearchParams<{ fiche?: string }>();
  const { session, loading } = useSession();
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [nom, setNom] = useState('');
  const [insta, setInsta] = useState('');
  const [ville, setVille] = useState<Ville | null>(null);
  const [rechVille, setRechVille] = useState('');
  const [villes, setVilles] = useState<Ville[]>([]);
  const [adulte, setAdulte] = useState(false);
  const [note, setNote] = useState(0);
  const [texte, setTexte] = useState('');
  const [suggestions, setSuggestions] = useState<Fiche[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    if (!loading && !session) router.replace('/connexion');
  }, [loading, session]);

  // Fiche existante : on la charge.
  useEffect(() => {
    if (!params.fiche || !session) return;
    supabase.from('fiches').select(SELECT_FICHE).eq('id', params.fiche).maybeSingle()
      .then(({ data }) => setFiche(data as unknown as Fiche | null));
  }, [params.fiche, session]);

  // Fiche choisie (lien ou suggestion) : on reprend mon avis s'il y en a un, pour ne pas l'écraser sans le voir.
  const uid = session?.user.id;
  useEffect(() => {
    if (!fiche || !uid) return;
    supabase.from('avis').select('note, texte').eq('fiche_id', fiche.id).eq('author_id', uid).maybeSingle()
      .then(({ data }) => { if (data) { setNote(data.note); setTexte(data.texte ?? ''); } });
  }, [fiche, uid]);

  // Nouvelle fiche : on propose les fiches qui ressemblent, pour éviter les doublons.
  useEffect(() => {
    if (fiche) return;
    const i = normalizeInsta(insta);
    const n = nom.trim();
    const court = !i && n.length < 2;
    const t = setTimeout(async () => {
      if (court) return setSuggestions([]);
      const q = supabase.from('fiches').select(SELECT_FICHE).limit(5);
      const { data } = i ? await q.eq('insta', i) : await q.ilike('nom', `%${escapeLike(n)}%`);
      setSuggestions((data as unknown as Fiche[]) ?? []);
    }, court ? 0 : 300);
    return () => clearTimeout(t);
  }, [nom, insta, fiche]);

  // Ville : autocomplétion dès 2 lettres.
  useEffect(() => {
    const t = rechVille.trim();
    const court = !!ville || t.length < 2;
    let actuel = true;
    const minuteur = setTimeout(async () => {
      if (court) return setVilles([]);
      const { data } = await supabase.rpc('chercher_villes', { p_texte: t });
      if (actuel) setVilles((data as Ville[]) ?? []);
    }, court ? 0 : 250);
    return () => { actuel = false; clearTimeout(minuteur); };
  }, [rechVille, ville]);

  const instaNorm = insta.trim() ? normalizeInsta(insta) : null;
  const instaInvalide = insta.trim() !== '' && !instaNorm;
  const pret = note > 0 && (fiche || (nom.trim() && ville && adulte && !instaInvalide));

  const publier = async () => {
    setErreur(null); setChargement(true);
    const { data, error } = await supabase.rpc('noter', {
      p_fiche_id: fiche?.id ?? null,
      p_nom: nom.trim(), p_insta: instaNorm, p_ville_id: ville?.id ?? null, p_adulte: adulte,
      p_note: note, p_texte: texte.trim(),
    });
    setChargement(false);
    if (error) return setErreur(messageErreur(error));
    router.replace(`/fiche/${data}`);
  };

  return (
    <Ecran>
      {fiche ? (
        <>
          <Titre>Noter {fiche.nom}</Titre>
          <Doux>{fiche.insta ? `@${fiche.insta} · ` : ''}{lieu(fiche)}</Doux>
        </>
      ) : (
        <>
          <Titre>Qui veux-tu noter ?</Titre>
          <Champ label="Nom" placeholder="Prénom Nom" value={nom} onChangeText={setNom} maxLength={60} />
          <Champ label="@Insta (facultatif)" placeholder="@pseudo ou lien du profil" value={insta}
            onChangeText={setInsta} autoCapitalize="none" autoCorrect={false} />
          {instaInvalide && <Erreur texte="Ce @Insta n'est pas valide (lettres, chiffres, . et _)." />}

          {suggestions.length > 0 && (
            <Carte>
              <Doux>C'est peut-être quelqu'un qui a déjà sa fiche :</Doux>
              {suggestions.map((s) => (
                <Pressable key={s.id} accessibilityRole="button" onPress={() => { setFiche(s); setSuggestions([]); }}>
                  <Text style={{ color: C.accent, fontWeight: '700', paddingVertical: 4 }}>
                    {s.nom}{s.insta ? ` @${s.insta}` : ''} · {lieu(s)}
                  </Text>
                </Pressable>
              ))}
            </Carte>
          )}

          {ville ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Changer de ville" onPress={() => { setVille(null); setRechVille(''); }}>
              <Text style={{ fontWeight: '600', color: C.texte }}>Ville</Text>
              <Text style={{ color: C.texte, paddingVertical: 4 }}>{libelleVille(ville)}  <Text style={{ color: C.accent, fontWeight: '700' }}>Changer</Text></Text>
            </Pressable>
          ) : (
            <>
              <Champ label="Ville" placeholder="Montréal, Québec, Sherbrooke…" value={rechVille}
                onChangeText={setRechVille} autoCorrect={false} />
              {villes.map((v) => (
                <Pressable key={v.id} accessibilityRole="button" onPress={() => setVille(v)}>
                  <Text style={{ color: C.texte, paddingVertical: 6 }}>{libelleVille(v)}</Text>
                </Pressable>
              ))}
              <Text style={{ color: C.doux, fontSize: 11 }}>Villes : GeoNames (CC BY 4.0)</Text>
            </>
          )}

          <Pressable onPress={() => setAdulte(!adulte)} accessibilityRole="checkbox" accessibilityLabel="Cette personne a 18 ans ou plus" accessibilityState={{ checked: adulte }}
            style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, color: adulte ? C.accent : C.doux }}>{adulte ? '☑' : '☐'}</Text>
            <Text style={{ color: C.texte, flexShrink: 1 }}>Cette personne a 18 ans ou plus</Text>
          </Pressable>
        </>
      )}

      <Text style={{ fontWeight: '600', color: C.texte }}>Ta note</Text>
      <Etoiles valeur={note} onChange={setNote} taille={36} demi />
      <Champ label={`Ton avis (facultatif) · ${texte.length}/1000`} value={texte} onChangeText={setTexte}
        multiline maxLength={1000} style={{ minHeight: 110, textAlignVertical: 'top' }} />
      <Doux>Ton pseudo sera affiché avec ton avis.</Doux>
      <Erreur texte={erreur} />
      <Bouton titre="Publier" onPress={publier} desactive={!pret} chargement={chargement} />
      <Link href="/charte" style={{ color: C.doux, fontSize: 12, textAlign: 'center' }}>Lis la charte</Link>
    </Ecran>
  );
}
