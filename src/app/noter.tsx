import { Link, router, Stack, useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { Etoiles } from '@/components/Etoiles';
import { Icone } from '@/components/Icone';
import { Bouton, C, Case, Champ, Ecran, Erreur, F, T, useMoinsDeMouvement } from '@/components/ui';
import { messageErreur } from '@/lib/erreurs';
import { normalizeInsta } from '@/lib/insta';
import { escapeLike } from '@/lib/recherche';
import { supabase } from '@/lib/supabase';
import { type Avis, type Fiche, nomDe, SELECT_FICHE, type Ville } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { lieu, regionEtPays } from '@/lib/villes';

// Le libellé décrit l'expérience vécue, jamais la valeur de la personne.
const LIBELLES = ['Très mauvaise expérience', 'Mauvaise expérience', 'Expérience mitigée', 'Bonne expérience', 'Excellente expérience'];
const virgule = (n: number) => String(n).replace('.', ',');
const enListe = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`);

export default function Noter() {
  const params = useLocalSearchParams<{ fiche?: string }>();
  const { session, loading } = useSession();
  const largeur = useWindowDimensions().width;
  const large = largeur >= 900;
  const moins = useMoinsDeMouvement();
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [nom, setNom] = useState('');
  const [insta, setInsta] = useState('');
  const [ville, setVille] = useState<Ville | null>(null);
  const [rechVille, setRechVille] = useState('');
  const [villes, setVilles] = useState<Ville[] | null>(null);
  const [villesEtat, setVillesEtat] = useState<'repos' | 'chargement' | 'erreur'>('repos');
  const [adulte, setAdulte] = useState(false);
  const [note, setNote] = useState(0);
  const [texte, setTexte] = useState('');
  const [dejaNote, setDejaNote] = useState(false);
  const [pseudo, setPseudo] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Fiche[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState<'non' | 'en_cours' | 'publie'>('non');
  const verrou = useRef(false);

  useEffect(() => {
    if (!loading && !session) router.replace('/connexion');
  }, [loading, session]);

  // Fiche existante : on la charge.
  useEffect(() => {
    if (!params.fiche || !session) return;
    supabase.from('fiches').select(SELECT_FICHE).eq('id', params.fiche).maybeSingle()
      .then(({ data }) => setFiche(data as unknown as Fiche | null));
  }, [params.fiche, session]);

  // Mon pseudo, pour l'aperçu de l'avis.
  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) return;
    supabase.from('profiles').select('pseudo').eq('id', uid).maybeSingle().then(({ data }) => setPseudo(data?.pseudo ?? null));
  }, [uid]);

  // Fiche choisie (lien ou suggestion) : on reprend mon avis s'il y en a un, pour ne pas l'écraser sans le voir.
  useEffect(() => {
    if (!fiche || !uid) return;
    supabase.from('avis').select('note, texte').eq('fiche_id', fiche.id).eq('author_id', uid).maybeSingle()
      .then(({ data }) => { setDejaNote(!!data); if (data) { setNote(data.note); setTexte(data.texte ?? ''); } });
  }, [fiche, uid]);

  // Nouvelle fiche : on propose les fiches qui ressemblent, pour éviter les doublons.
  useEffect(() => {
    if (fiche) return;
    const i = normalizeInsta(insta);
    const n = nom.trim();
    const court = !i && n.length < 2;
    const t = setTimeout(async () => {
      if (court) return setSuggestions([]);
      const q = () => supabase.from('fiches').select(SELECT_FICHE).limit(5);
      const [parInsta, parNom] = await Promise.all([
        i ? q().eq('insta', i) : null,
        n.length >= 2 ? q().ilike('nom', `%${escapeLike(n)}%`) : null,
      ]);
      const toutes = [...(parInsta?.data ?? []), ...(parNom?.data ?? [])] as unknown as Fiche[];
      setSuggestions(toutes.filter((f, k) => toutes.findIndex((g) => g.id === f.id) === k).slice(0, 5));
    }, court ? 0 : 300);
    return () => clearTimeout(t);
  }, [nom, insta, fiche]);

  // Ville : autocomplétion dès 2 lettres.
  useEffect(() => {
    const t = rechVille.trim();
    const court = !!ville || t.length < 2;
    let actuel = true;
    const minuteur = setTimeout(async () => {
      if (court) { setVilles(null); setVillesEtat('repos'); return; }
      const { data, error } = await supabase.rpc('chercher_villes', { p_texte: t });
      if (!actuel) return;
      setVilles(error ? null : (data as Ville[]) ?? []);
      setVillesEtat(error ? 'erreur' : 'repos');
    }, court ? 0 : 250);
    return () => { actuel = false; clearTimeout(minuteur); };
  }, [rechVille, ville]);

  const instaNorm = insta.trim() ? normalizeInsta(insta) : null;
  const instaInvalide = insta.trim() !== '' && !instaNorm;
  const manque = [
    ...(fiche ? [] : [
      !nom.trim() && !instaNorm && 'son nom ou son Instagram', !ville && !instaNorm && 'la ville',
      !adulte && 'la confirmation des 18 ans',
    ]),
    instaInvalide && 'un Instagram valide',
    !note && 'ta note',
  ].filter((x): x is string => !!x);

  const publier = async () => {
    if (verrou.current || manque.length) return;
    verrou.current = true;
    setErreur(null); setEnvoi('en_cours');
    const { data, error } = await supabase.rpc('noter', {
      p_fiche_id: fiche?.id ?? null,
      p_nom: nom.trim(), p_insta: instaNorm, p_ville_id: ville?.id ?? null, p_adulte: adulte,
      p_note: note, p_texte: texte.trim(),
    });
    if (error) { verrou.current = false; setEnvoi('non'); return setErreur(messageErreur(error)); }
    setEnvoi('publie');
    setTimeout(() => router.replace(`/fiche/${data}`), moins ? 0 : 450);
  };

  const changerDePersonne = () => {
    setFiche(null); setDejaNote(false);
    if (dejaNote) { setNote(0); setTexte(''); }
  };

  const retour = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const nomAffiche = fiche ? nomDe(fiche) : nom.trim() || (instaNorm ? `@${instaNorm}` : '');

  // ——— 1. Qui ———
  const qui = fiche ? (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={T.titre}>{dejaNote ? `Ton avis sur ${nomDe(fiche)}` : `Noter ${nomDe(fiche)}`}</Text>
      <View style={{ gap: 6 }}>
        {fiche.nom && fiche.insta && <Ligne icone="instagram">@{fiche.insta}</Ligne>}
        {!!lieu(fiche) && <Ligne icone="lieu">{lieu(fiche)}</Ligne>}
      </View>
      {!fiche.insta && (
        <ChampInsta valeur={insta} onChange={setInsta} norm={instaNorm} invalide={instaInvalide}
          aide={instaNorm ? `On proposera de relier cette fiche à @${instaNorm}. Rien ne change avant notre vérification.`
            : 'Si tu connais son Instagram, on pourra le relier à cette fiche après vérification.'} />
      )}
      {!params.fiche && (
        <Pressable onPress={changerDePersonne} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
          <Text style={[T.doux, { color: C.accent, fontFamily: F.moyen }]}>Ce n'est pas cette personne ? Changer</Text>
        </Pressable>
      )}
    </View>
  ) : (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 10 }}>
        <Text accessibilityRole="header" style={T.titre}>Qui veux-tu noter ?</Text>
        <Text style={T.doux}>Donne son nom, son Instagram ou les deux. Une expérience que tu as vraiment vécue, racontée avec respect.</Text>
      </View>

      <Champ label="Nom de la personne" optionnel={!!instaNorm} placeholder="ex. Camille Tremblay" value={nom} onChangeText={setNom} maxLength={60}
        autoCapitalize="words" autoComplete="off" autoCorrect={false} textContentType="none"
        aide="Prénom et nom, comme tout le monde la connaît." />

      <ChampInsta valeur={insta} onChange={setInsta} norm={instaNorm} invalide={instaInvalide} optionnel={!!nom.trim()}
        aide={instaNorm ? `Profil reconnu : instagram.com/${instaNorm}` : 'Pour la retrouver plus facilement. Tu peux coller le lien de son profil.'} />

      {suggestions.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={T.label}>Déjà sur Avisé ?</Text>
          <Liste>
            {suggestions.map((f, i) => (
              <Option key={f.id} dernier={i === suggestions.length - 1} titre={nomDe(f)} detail={[f.insta && `@${f.insta}`, lieu(f)].filter(Boolean).join(', ')}
                onPress={() => { setFiche(f); setSuggestions([]); }} label={`Noter ${nomDe(f)}, qui a déjà une fiche`} />
            ))}
          </Liste>
        </View>
      )}

      {ville ? (
        <View style={{ gap: 8 }}>
          <Text style={T.label}>Ville</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, backgroundColor: C.carte, borderRadius: 14, borderWidth: 1, borderColor: C.bord, paddingLeft: 16 }}>
            <Icone nom="lieu" couleur={C.accent} />
            <View style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 8 }}>
              <Text style={T.corps} numberOfLines={1}>{ville.nom}</Text>
              <Text style={T.mention} numberOfLines={1}>{regionEtPays(ville)}</Text>
            </View>
            <Pressable onPress={() => { setVille(null); setRechVille(''); }} accessibilityRole="button" accessibilityLabel="Changer de ville"
              style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: 16, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Text style={[T.doux, { color: C.accent, fontFamily: F.moyen }]}>Changer</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Champ label="Ville" optionnel={!!instaNorm} icone="lieu" placeholder="ex. Montréal" value={rechVille} onChangeText={(v) => { setRechVille(v); if (v.trim().length >= 2) setVillesEtat('chargement'); }}
            autoCorrect={false} autoComplete="off" chargement={villesEtat === 'chargement'}
            erreur={villesEtat === 'erreur' ? 'La recherche de villes ne répond pas. Vérifie ta connexion et réessaie.' : null}
            aide={rechVille.trim().length < 2 ? 'Tape au moins 2 lettres, puis choisis dans la liste.' : undefined} />
          {villes && (villes.length ? (
            <Liste pied={
              <Text style={[T.mention, { paddingHorizontal: 16, paddingVertical: 10 }]}>
                Villes : <Text style={{ textDecorationLine: 'underline' }} accessibilityRole="link"
                  onPress={() => Linking.openURL('https://www.geonames.org')}>GeoNames</Text>, licence CC BY 4.0
              </Text>
            }>
              {villes.map((v) => (
                <Option key={v.id} dernier={false} titre={v.nom} detail={regionEtPays(v)} onPress={() => setVille(v)} />
              ))}
            </Liste>
          ) : (
            <Text style={T.doux}>Aucune ville ne correspond à « {rechVille.trim()} ». Vérifie l'orthographe ou essaie une ville proche.</Text>
          ))}
        </View>
      )}

      <Case coche={adulte} onChange={setAdulte} label="Je confirme que cette personne a 18 ans ou plus."
        aide="Avisé est réservé aux adultes. C'est ta déclaration : l'appli ne vérifie pas l'âge." />
    </View>
  );

  // ——— 2. L'expérience ———
  const experience = (
    <View style={{ gap: 16 }}>
      <Text accessibilityRole="header" style={T.section}>Ton expérience</Text>
      <View style={{ alignItems: 'center', gap: 12, paddingVertical: 8 }}>
        <Etoiles valeur={note} onChange={setNote} taille={largeur < 360 ? 38 : 44} demi />
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, minHeight: 28 }}>
          {note ? (
            <>
              <Text style={{ fontFamily: F.demi, fontSize: 22, lineHeight: 28, color: C.accent }}>{virgule(note)}</Text>
              <Text style={T.corps}>{LIBELLES[Math.ceil(note) - 1]}</Text>
            </>
          ) : (
            <Text style={T.doux}>Touche une étoile ou fais glisser ton doigt</Text>
          )}
        </View>
      </View>
    </View>
  );

  // ——— 3. L'avis ———
  const avis = (
    <View style={{ gap: 16 }}>
      <Text accessibilityRole="header" style={T.section}>Ton avis</Text>
      <Champ label="Ce qui s'est passé" optionnel multiline max={1000} value={texte} onChangeText={setTexte}
        placeholder={`Décris ton expérience avec ${nomAffiche || 'cette personne'}…`}
        aide="Reste sur les faits et ce que tu as ressenti. Pas d'insulte, de rumeur ni d'info privée (adresse, santé, vie intime)." />
    </View>
  );

  const apercu: Avis = {
    id: 'apercu', note, texte: texte.trim() || null, created_at: new Date().toISOString(), author_id: uid ?? '',
    fiche_id: '', masque: false, auteur: { pseudo: pseudo ?? 'toi' },
  };

  // Ce qui sera public : seulement ce que l'appli fait vraiment.
  const confiance = (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icone nom="bouclier" couleur={C.doux} />
        <Text accessibilityRole="header" style={T.section}>Ce qui sera public</Text>
      </View>
      <View style={{ gap: 10 }}>
        <Point>Tout le monde peut lire ton avis, même sans compte, signé de ton pseudo{pseudo ? <Text style={{ color: C.texte }}> {pseudo}</Text> : null}.</Point>
        <Point>La fiche montre le nom, l'Instagram et la ville de la personne, jamais ton e-mail.</Point>
        <Point>La personne peut récupérer sa fiche et te répondre. Un avis signalé par 3 personnes est masqué en attendant la modération.</Point>
        <Point>Tu peux modifier ou supprimer ton avis à tout moment, depuis Mon compte.</Point>
      </View>
      {note > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={T.label}>Aperçu</Text>
          <AvisCard avis={apercu} />
        </View>
      )}
      <Text style={T.doux}>
        Avant de publier, lis la{' '}
        <Link href="/charte" style={{ color: C.accent, fontFamily: F.moyen, textDecorationLine: 'underline' }}>charte de la communauté</Link>
        {' '}: pas d'insulte, pas d'accusation de crime, pas d'info privée.
      </Text>
    </View>
  );

  const publication = (
    <View style={{ gap: 12 }}>
      <Erreur texte={erreur} />
      {manque.length > 0 && envoi === 'non' && (
        <Text style={[T.doux, { textAlign: 'center' }]} accessibilityLiveRegion="polite">Pour publier, il manque {enListe(manque)}.</Text>
      )}
      <Bouton titre={dejaNote ? 'Mettre à jour mon avis' : 'Publier mon avis'} onPress={publier}
        desactive={manque.length > 0} chargement={envoi === 'en_cours'} titreChargement="Publication…"
        etat={envoi === 'publie' ? 'publie' : undefined} />
    </View>
  );

  return (
    <>
      <Stack.Screen options={{
        title: dejaNote ? 'Modifier ton avis' : 'Nouvel avis',
        headerLeft: () => (
          <Pressable onPress={retour} accessibilityRole="button" accessibilityLabel="Retour" hitSlop={4}
            style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: Platform.OS === 'web' ? 8 : -8, opacity: pressed ? 0.5 : 1 })}>
            <Icone nom="retour" taille={24} couleur={C.texte} />
          </Pressable>
        ),
      }} />
      <Ecran large={large}>
        {large ? (
          <View style={{ flexDirection: 'row', gap: 64, alignItems: 'flex-start', paddingTop: 24 }}>
            <View style={{ flex: 1, maxWidth: 560, gap: 40 }}>{qui}{experience}{avis}{publication}</View>
            <View style={[{ width: 380, gap: 16 }, { position: 'sticky', top: 24 } as object]}>{confiance}</View>
          </View>
        ) : (
          <View style={{ gap: 40, paddingTop: 8 }}>{qui}{experience}{avis}{confiance}{publication}</View>
        )}
      </Ecran>
    </>
  );
}

function ChampInsta({ valeur, onChange, norm, invalide, optionnel = true, aide }: {
  valeur: string; onChange: (v: string) => void; norm: string | null; invalide: boolean; optionnel?: boolean; aide: string;
}) {
  return (
    <Champ label="Instagram" optionnel={optionnel} icone="instagram" prefixe="@" placeholder="nom.utilisateur"
      value={valeur} onChangeText={(v) => onChange(v.replace(/^@+/, ''))}
      autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="off" inputMode="url" maxLength={120}
      valide={!!norm} aide={aide}
      erreur={invalide ? 'Utilise seulement des lettres, des chiffres, des points et des _ (30 au maximum).' : null} />
  );
}

function Ligne({ icone, children }: { icone: 'instagram' | 'lieu'; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icone nom={icone} taille={18} />
      <Text style={[T.doux, { flex: 1 }]}>{children}</Text>
    </View>
  );
}

function Point({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: C.faible, marginTop: 9 }} />
      <Text style={[T.doux, { flex: 1 }]}>{children}</Text>
    </View>
  );
}

// Liste de choix (villes, fiches existantes) : une surface, des lignes séparées par un filet.
function Liste({ children, pied }: { children: ReactNode; pied?: ReactNode }) {
  return (
    <View style={{ backgroundColor: C.carte, borderRadius: 14, borderWidth: 1, borderColor: C.bord, overflow: 'hidden' }}>
      {children}
      {pied}
    </View>
  );
}

function Option({ titre, detail, onPress, label, dernier }: { titre: string; detail?: string; onPress: () => void; label?: string; dernier: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label ?? [titre, detail].filter(Boolean).join(', ')}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        minHeight: 56, paddingHorizontal: 16, paddingVertical: 9, justifyContent: 'center',
        backgroundColor: pressed || hovered ? C.haute : 'transparent', borderBottomWidth: dernier ? 0 : 1, borderBottomColor: C.bord,
      })}>
      <Text style={T.corps} numberOfLines={1}>{titre}</Text>
      {!!detail && <Text style={T.mention} numberOfLines={1}>{detail}</Text>}
    </Pressable>
  );
}
