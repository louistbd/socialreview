import { Link, router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvisCard } from '@/components/AvisCard';
import { PuceVille, useVilleAccueil, type VilleCourte } from '@/components/ChoixVille';
import { Etoiles } from '@/components/Etoiles';
import { Icone } from '@/components/Icone';
import {
  Action, Bouton, BoutonIcone, C, Case, Champ, Erreur, F, Groupe, Ligne, Monogramme, Puce, Squelette, SqueletteLigne, T, Vide,
  useMarge, useMoinsDeMouvement, useOrdi, virgule,
} from '@/components/ui';
import { MAX_QUALITES, noterV4, QUALITES, ROLES, SELECT_AVIS_V3, type AvisV3, type Qualite, type Role } from '@/lib/api';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { normalizeInsta } from '@/lib/insta';
import { recupereesSeulement } from '@/lib/reglages';
import { sujetInterdit } from '@/lib/sujets';
import { AIDE_ROLE, estRole, MAX_ROLES, ORDRE_ROLES, qualitesDuRole } from '@/lib/roles';
import { escapeLike } from '@/lib/recherche';
import { supabase } from '@/lib/supabase';
import { type Fiche, nomDe, SELECT_FICHE } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { lieu } from '@/lib/villes';

// Le libellé décrit l'expérience vécue, jamais la valeur de la personne.
const LIBELLES = ['Très mauvaise expérience', 'Mauvaise expérience', 'Expérience mitigée', 'Bonne expérience', 'Excellente expérience'];
type Etape = 'qui' | 'role' | 'note' | 'mot';
const natif = Platform.OS !== 'web';
// « @x », un lien de profil, ou un mot sans espace avec . _ ou chiffre : c'est un Instagram.
const resembleInsta = (t: string) => t.startsWith('@') || t.includes('instagram.com') || (/^[A-Za-z0-9._]+$/.test(t) && /[._0-9]/.test(t));

export default function Noter() {
  const params = useLocalSearchParams<{ fiche?: string; nom?: string; insta?: string; role?: string }>();
  const { session, profil, loading } = useSession();
  const { top, bottom } = useSafeAreaInsets();
  const marge = useMarge();
  const ordi = useOrdi();
  const etroit = useWindowDimensions().width < 360;
  const moins = useMoinsDeMouvement();
  const [villeDefaut] = useVilleAccueil();

  // Qui
  const [recherche, setRecherche] = useState(params.insta ? `@${params.insta}` : params.nom ?? '');
  const [resultats, setResultats] = useState<Fiche[] | null>(null);
  const [fiche, setFiche] = useState<Fiche | null>(null);
  // Plan B iOS : pas de nouvelle fiche, même par un lien /noter?nom=… (elle ne serait pas récupérée).
  const [nouvelle, setNouvelle] = useState(!recupereesSeulement && !!(params.nom || params.insta));
  const [nom, setNom] = useState(params.nom ?? '');
  const [insta, setInsta] = useState(params.insta ?? '');
  const [villeChoisie, setVille] = useState<VilleCourte | null>(null);
  const ville = villeChoisie ?? villeDefaut ?? null;
  const [adulte, setAdulte] = useState(false);
  // Note et contexte
  const [note, setNote] = useState(0);
  const [role, setRole] = useState<Role | null>(estRole(params.role) ? params.role : null);
  const [qualites, setQualites] = useState<Qualite[]>([]);
  const [texte, setTexte] = useState('');
  // Un avis par rôle : mes avis déjà publiés sur cette fiche, rangés par rôle.
  const [mesAvis, setMesAvis] = useState<Partial<Record<Role, AvisV3>>>({});
  // Le rôle dont l'avis a été chargé dans le formulaire : sa note et son texte ne passent pas à un autre rôle.
  const [chargesDe, setChargesDe] = useState<string | null>(null);
  const [chargeDe, setChargeDe] = useState<Role | null>(null);
  const [i, setI] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState<'non' | 'en_cours' | 'publie'>('non');
  const verrou = useRef(false);
  const [entree] = useState(() => new Animated.Value(1));
  const uid = session?.user.id;

  useEffect(() => { if (!loading && !session) router.replace('/connexion'); }, [loading, session]);

  // Fiche passée en lien : on la charge.
  useEffect(() => {
    if (!params.fiche || !session) return;
    supabase.from('fiches').select(SELECT_FICHE).eq('id', params.fiche).maybeSingle()
      .then(({ data }) => setFiche(data as unknown as Fiche | null));
  }, [params.fiche, session]);

  // Fiche choisie : mes avis sur elle, par rôle. Venu avec un rôle déjà noté, on reprend cet avis pour ne pas l'écraser sans le voir.
  useEffect(() => {
    if (!fiche || !uid) return;
    supabase.from('avis').select(SELECT_AVIS_V3).eq('fiche_id', fiche.id).eq('author_id', uid).then(({ data }) => {
      const parRole: Partial<Record<Role, AvisV3>> = {};
      for (const a of (data ?? []) as unknown as AvisV3[]) if (a.role) parRole[a.role] = a;
      setMesAvis(parRole);
      setChargesDe(fiche.id);
      const m = estRole(params.role) ? parRole[params.role] : undefined;
      if (m) { setNote(Number(m.note)); setTexte(m.texte ?? ''); setQualites(m.qualites); setChargeDe(m.role ?? null); }
    });
  }, [fiche, uid, params.role]);

  // Une seule recherche « Nom ou @ » : on touche une fiche existante, sinon on crée la fiche.
  useEffect(() => {
    if (fiche || nouvelle) return;
    const t = recherche.trim();
    const i = resembleInsta(t) ? normalizeInsta(t) : null;
    const texteNom = t.replace(/^@/, '');
    let perime = false;
    const minuteur = setTimeout(async () => {
      if (texteNom.length < 3) return setResultats(null);
      const q = () => { const r = supabase.from('fiches').select(SELECT_FICHE).limit(6); return recupereesSeulement ? r.not('owner_id', 'is', null) : r; };
      const motif = `%${escapeLike(i ?? texteNom)}%`;
      const [parNom, parInsta] = await Promise.all([q().ilike('nom', motif), q().ilike('insta', motif)]);
      if (perime) return;
      const toutes = [...(parInsta.data ?? []), ...(parNom.data ?? [])] as unknown as Fiche[];
      setResultats(toutes.filter((f, k) => toutes.findIndex((g) => g.id === f.id) === k).slice(0, 6));
    }, texteNom.length < 3 ? 0 : 260);
    return () => { perime = true; clearTimeout(minuteur); };
  }, [recherche, fiche, nouvelle]);

  const instaNorm = insta.trim() ? normalizeInsta(insta) : null;
  const instaInvalide = insta.trim() !== '' && !instaNorm;
  const nomAffiche = fiche ? nomDe(fiche) : nom.trim() || (instaNorm ? `@${instaNorm}` : 'cette personne');
  const prenom = fiche?.nom?.split(' ')[0] ?? (fiche ? nomAffiche : nom.trim().split(' ')[0] || nomAffiche);
  const villeRequise = !fiche && !instaNorm;

  const dejaRoles = ORDRE_ROLES.filter((r) => mesAvis[r]);
  // 2 rôles au plus par auteur et par fiche (la base refuse le 3e : trop_de_roles).
  const bloque = (r: Role) => dejaRoles.length >= MAX_ROLES && !mesAvis[r];
  // Mes avis sur cette fiche sont lus : avant, choisir un rôle pourrait écraser un avis sans le montrer.
  const charges = !fiche || chargesDe === fiche.id;

  // Venue d'une fiche qui a déjà son @ : on saute « Qui ». Venu avec un rôle (« Note ton proprio ») : on saute le rôle,
  // sauf si la limite de 2 rôles l'interdit.
  const roleImpose = estRole(params.role) && !bloque(params.role);
  const etapes: Etape[] = [...(params.fiche && fiche?.insta ? [] : ['qui' as const]), ...(roleImpose ? [] : ['role' as const]), 'note', 'mot'];
  const etape = etapes[Math.min(i, etapes.length - 1)];

  const quiPret = !instaInvalide && (!!fiche || (nouvelle && (!!nom.trim() || !!instaNorm) && (!villeRequise || !!ville) && adulte));
  const rolePret = !!role && charges && !bloque(role);
  const pret: Record<Etape, boolean> = { qui: quiPret, role: rolePret, note: note > 0 && rolePret, mot: rolePret };
  const dejaNote = !!role && !!mesAvis[role];
  const listeRoles = dejaRoles.map((r) => ROLES[r].toLowerCase()).join(', ');

  const aller = (n: number) => {
    setErreur(null);
    setI(Math.max(0, Math.min(etapes.length - 1, n)));
    if (moins) return;
    entree.setValue(0);
    Animated.timing(entree, { toValue: 1, duration: 220, useNativeDriver: natif }).start();
  };
  const fermer = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const choisirFiche = (f: Fiche) => {
    haptique.choix(); setFiche(f); setResultats(null);
    if (f.insta) aller(i + 1); // rien d'autre à demander
  };
  const creer = () => {
    const t = recherche.trim();
    if (resembleInsta(t)) { setInsta(normalizeInsta(t) ?? t.replace(/^@/, '')); setNom(''); } else { setNom(t); setInsta(''); }
    haptique.choix(); setNouvelle(true);
  };
  const changerDePersonne = () => {
    setFiche(null); setNouvelle(false); setMesAvis({}); setInsta(params.insta ?? '');
    setChargesDe(null); setChargeDe(null); setRole(estRole(params.role) ? params.role : null);
    if (dejaRoles.length) { setNote(0); setTexte(''); setQualites([]); }
  };

  const publier = async () => {
    if (verrou.current) return;
    if (!role) return setErreur('Dis à quel titre tu as eu affaire à cette personne.');
    verrou.current = true;
    setErreur(null); setEnvoi('en_cours');
    let id: string;
    try {
      id = await noterV4({
        ficheId: fiche?.id ?? null, nom: fiche ? null : nom.trim() || null, insta: instaNorm,
        villeId: villeRequise ? ville?.id ?? null : null, adulte, note, texte: texte.trim() || null, role, qualites,
      });
    } catch (e) { verrou.current = false; setEnvoi('non'); haptique.erreur(); return setErreur(messageErreur(e as Error)); }
    haptique.succes();
    setEnvoi('publie');
    setTimeout(() => router.dismissTo(`/fiche/${id}?publie=${note <= 2 ? 'attente' : 'oui'}`), moins ? 0 : 650);
  };

  const choisirNote = (n: number) => { haptique.choix(); setNote(n); };
  // Un rôle déjà noté : on charge son avis (note, texte, qualités). Un nouveau rôle, après l'avis d'un autre rôle :
  // on repart de zéro, pour ne pas écraser un avis avec le contenu d'un autre.
  const choisirRole = (r: Role) => {
    if (!charges || bloque(r)) return;
    haptique.choix(); setErreur(null); setRole(r);
    const m = mesAvis[r];
    if (m) { setNote(Number(m.note)); setTexte(m.texte ?? ''); setQualites(m.qualites); setChargeDe(r); }
    else if (chargeDe) { setNote(0); setTexte(''); setQualites([]); setChargeDe(null); }
    else setQualites((l) => l.filter((q) => qualitesDuRole(r).includes(q)));
    aller(i + 1);
  };
  const basculerQualite = (q: Qualite) => {
    if (!qualites.includes(q) && qualites.length >= MAX_QUALITES) {
      haptique.erreur(); return setErreur('Trois qualités au maximum : enlève-en une pour en choisir une autre.');
    }
    haptique.choix(); setErreur(null);
    setQualites((l) => (l.includes(q) ? l.filter((x) => x !== q) : [...l, q]));
  };

  if (recupereesSeulement && fiche && !fiche.owner_id) {
    return (
      <Boite ordi={ordi}>
        <View style={{ flex: 1, padding: 24, paddingTop: top + 24, justifyContent: 'center' }}>
          <Vide icone="bouclier" titre="Fiche pas encore récupérée" texte="Ici, on ne note que les personnes qui ont récupéré leur fiche."
            action="Fermer" onAction={fermer} />
        </View>
      </Boite>
    );
  }
  if (loading || (params.fiche && !fiche)) {
    return <Boite ordi={ordi}><View style={{ padding: 24, paddingTop: top + 80, gap: 16 }}><Squelette h={32} l="70%" /><Squelette h={56} rond={14} /></View></Boite>;
  }

  // ——— 1. Qui ———
  const qui = fiche ? (
    <Bloc titre="Tu notes" texte={dejaRoles.length ? `Tu as déjà un avis comme ${listeRoles}. Le même rôle le modifie, un autre rôle en crée un nouveau.` : undefined}>
      <Groupe>
        <Ligne titre={nomDe(fiche)} gauche={<Monogramme nom={nomDe(fiche)} />} chevron={false}
          detail={[fiche.nom && fiche.insta && `@${fiche.insta}`, lieu(fiche)].filter(Boolean).join(', ') || undefined}
          droite={!params.fiche ? <Action titre="Changer" onPress={changerDePersonne} /> : undefined} />
      </Groupe>
      {!fiche.insta && (
        <ChampInsta valeur={insta} onChange={setInsta} norm={instaNorm} invalide={instaInvalide} label="Son Instagram"
          aide={instaNorm ? `On proposera de relier cette fiche à @${instaNorm}. Rien ne change avant notre vérification.` : 'Si tu le connais. On vérifie avant de le relier à la fiche.'} />
      )}
    </Bloc>
  ) : nouvelle ? (
    <Bloc titre="Nouvelle fiche" texte="Son nom, son @ ou les deux. Rien d'autre : ni photo, ni adresse.">
      <Champ label="Nom" optionnel={!!instaNorm} value={nom} onChangeText={setNom} maxLength={60}
        autoCapitalize="words" autoComplete="off" autoCorrect={false} textContentType="none" />
      <ChampInsta valeur={insta} onChange={setInsta} norm={instaNorm} invalide={instaInvalide} optionnel={!!nom.trim()} label="Instagram" />
      {villeRequise && (
        <View style={{ gap: 8 }}>
          <Text style={T.label}>Ville</Text>
          <PuceVille ville={ville} onChoix={setVille} />
          <Text style={T.mention}>Avec un nom seul, la ville évite de confondre deux personnes.</Text>
        </View>
      )}
      <Case coche={adulte} onChange={setAdulte} label="Cette personne a 18 ans ou plus"
        aide="Avisé est réservé aux adultes. C'est ta déclaration : l'appli ne vérifie pas l'âge." />
      {!params.nom && !params.insta && <Action titre="Revenir à la recherche" onPress={changerDePersonne} />}
    </Bloc>
  ) : (
    <Bloc titre="Qui veux-tu noter ?" texte="Un coloc, ton proprio, quelqu'un à qui tu as acheté, vendu ou payé un service. 18 ans ou plus.">
      <Champ label="Nom ou @" value={recherche} onChangeText={setRecherche} autoCapitalize="none" autoCorrect={false}
        spellCheck={false} autoComplete="off" grand autoFocus={!natif} returnKeyType="search" />
      {resultats === null ? (
        recherche.trim().length >= 3 ? <Groupe><SqueletteLigne /><SqueletteLigne /></Groupe> : null
      ) : (
        <Groupe>
          {resultats.map((f) => (
            <Ligne key={f.id} titre={nomDe(f)} gauche={<Monogramme nom={nomDe(f)} />} label={`Noter ${nomDe(f)}`}
              detail={[f.nom && f.insta && `@${f.insta}`, lieu(f)].filter(Boolean).join(', ') || undefined}
              onPress={() => choisirFiche(f)} />
          ))}
          {!recupereesSeulement && <Ligne titre={`Créer la fiche de « ${recherche.trim()} »`} detail={resultats.length ? 'Ce n’est personne de cette liste.' : 'Personne ne porte ce nom ici pour l’instant.'}
            gauche={<View style={s.plus}><Icone nom="plus" taille={20} couleur={C.accent} /></View>} onPress={creer} />}
        </Groupe>
      )}
    </Bloc>
  );

  // ——— 3. La note ———
  const laNote = (
    <Bloc titre={role ? `Comment était ${prenom} comme ${ROLES[role].toLowerCase()} ?` : `Comment ça s'est passé avec ${prenom} ?`} texte={dejaNote && role ? `Tu modifies ton avis sur ${prenom} comme ${ROLES[role].toLowerCase()}.` : undefined} centre>
      <View style={{ alignItems: 'center', gap: 20, paddingVertical: 24 }}>
        <Etoiles valeur={note} onChange={choisirNote} taille={etroit ? 42 : 48} demi />
        <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 4, minHeight: 72 }}>
          {note ? (
            <>
              <Text style={{ fontFamily: F.demi, fontSize: 44, lineHeight: 48, letterSpacing: -1.2, color: C.accent }}>{virgule(note)}</Text>
              <Text style={[T.corps, { fontSize: 18 }]}>{LIBELLES[Math.ceil(note) - 1]}</Text>
            </>
          ) : (
            <Text style={[T.doux, { textAlign: 'center' }]}>Touche une étoile ou fais glisser ton doigt.{'\n'}Les demi-étoiles comptent.</Text>
          )}
        </View>
      </View>
    </Bloc>
  );

  // L'aperçu exact de l'avis, montré à la dernière étape.
  const apercu: AvisV3 = {
    id: 'apercu', note, texte: texte.trim() || null, created_at: new Date().toISOString(), visible_le: new Date().toISOString(),
    author_id: uid ?? '', fiche_id: '', masque: false, auteur: { pseudo: profil?.pseudo ?? 'toi' }, role: role ?? 'coloc', relation: 'autre', qualites, // affiché seulement avec un rôle
    nb_utiles: 0, mon_utile: false, compte_recent: false,
  };
  // ——— 2. À quel titre ———
  const leRole = role ? ROLES[role].toLowerCase() : null;
  const leTitre = (
    <Bloc titre="À quel titre ?" texte={`Tu notes ${prenom} dans un seul rôle. Il sera écrit sur ton avis.`}>
      <View accessibilityRole="radiogroup" accessibilityLabel="À quel titre tu notes cette personne" style={s.puces}>
        {ORDRE_ROLES.map((r) => (
          <Puce key={r} titre={ROLES[r]} aide={AIDE_ROLE[r]} choisie={role === r} seule onPress={() => choisirRole(r)} desactive={!charges || bloque(r)}
            style={{ width: etroit ? '100%' : '47.5%', flexGrow: 1 }} />
        ))}
      </View>

      {dejaRoles.length >= MAX_ROLES && (
        <Text style={T.mention}>Tu as déjà noté cette personne dans {MAX_ROLES} rôles : tu peux modifier ces avis, pas en ajouter un autre.</Text>
      )}
    </Bloc>
  );

  // ——— 4. Les qualités, un mot, l'aperçu ———
  const leMot = (
    <Bloc titre="Raconte en deux mots" texte="Tout est facultatif ici : tu peux publier tout de suite.">
      {role && (
        <View style={{ gap: 12, marginTop: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
            <Text accessibilityRole="header" style={[T.section, { flexShrink: 1 }]}>Ses qualités de {leRole}</Text>
            <Text style={T.mention} accessibilityLiveRegion="polite">{qualites.length} sur {MAX_QUALITES}, facultatif</Text>
          </View>
          <View style={s.puces}>
            {qualitesDuRole(role).map((q) => (
              <Puce key={q} titre={QUALITES[q]} choisie={qualites.includes(q)} onPress={() => basculerQualite(q)} />
            ))}
          </View>
        </View>
      )}

      <View style={{ marginTop: 12, gap: 10 }}>
        <Champ label="Un mot" optionnel multiline max={1000} value={texte} onChangeText={setTexte}
          aide={`Parle seulement de son comportement ${leRole ? `comme ${leRole}` : 'comme coloc, vendeur(se) ou prestataire'}. Jamais de son physique, de sa vie amoureuse, de sa santé, de sa religion, de ses origines ni de sa famille.`} />
        {/* Un avertissement, jamais un refus : la modération tranche (Juridique, risques-v4 n° 8). */}
        {sujetInterdit(texte) && (
          <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: C.accentFond }}>
            <Icone nom="alerte" taille={18} couleur={C.accent} />
            <Text style={[T.doux, { color: C.texte, flex: 1 }]}>Ton avis semble parler d'un sujet interdit : il doit parler seulement du rôle.</Text>
          </View>
        )}
      </View>

      {note > 0 && role && (
        <View style={{ gap: 12, marginTop: 12 }}>
          <Text accessibilityRole="header" style={T.section}>Aperçu</Text>
          <AvisCard apercu avis={apercu} fiche={fiche ? { id: fiche.id, nom: fiche.nom, insta: fiche.insta } : { id: '', nom: nom.trim() || null, insta: instaNorm }} />
          {note <= 2 && (
            <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: C.accentFond }}>
              <Icone nom="alerte" taille={18} couleur={C.accent} />
              <Text style={[T.doux, { color: C.texte, flex: 1 }]}>Un avis à 2 étoiles ou moins est publié 24 h plus tard. D'ici là, tu peux encore le modifier.</Text>
            </View>
          )}
          <View style={{ gap: 8 }}>
            <Point>Signé de ton pseudo, jamais de ton courriel.</Point>
            <Point>La personne peut récupérer sa fiche, te répondre ou contester l'avis.</Point>
            <Point>Tu peux le modifier ou le supprimer à tout moment, depuis Moi.</Point>
          </View>
          <Text style={T.doux}>
            En publiant, tu respectes la{' '}
            <Link href="/charte" style={{ color: C.accent, fontFamily: F.moyen, textDecorationLine: 'underline' }}>charte de la communauté</Link>.
          </Text>
        </View>
      )}
    </Bloc>
  );

  const contenu: Record<Etape, ReactNode> = { qui, role: leTitre, note: laNote, mot: leMot };
  const dernier = etape === 'mot';
  const progres = (i + 1) / etapes.length;
  const quiSansBouton = etape === 'qui' && !fiche && !nouvelle; // on choisit dans la liste

  return (
    <Boite ordi={ordi}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {/* En-tête : retour, progression, fermer */}
        <View style={{ paddingTop: (ordi ? 0 : top) + 6, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {i > 0 ? <BoutonIcone nom="retour" label="Étape précédente" onPress={() => aller(i - 1)} /> : <View style={{ width: 44 }} />}
          <View accessibilityRole="progressbar" accessibilityLabel={`Étape ${i + 1} sur ${etapes.length}`}
            accessibilityValue={{ min: 1, max: etapes.length, now: i + 1 }} style={s.progres}>
            <View style={[s.rempli, { width: `${progres * 100}%` },
              !moins && Platform.OS === 'web' && ({ transitionProperty: 'width', transitionDuration: '220ms' } as object)]} />
          </View>
          <BoutonIcone nom="fermer" label="Fermer sans publier" onPress={fermer} />
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingHorizontal: marge, paddingTop: 20, paddingBottom: 24, alignItems: 'center', flexGrow: 1 }}>
          <Animated.View style={{ width: '100%', maxWidth: 520, flexGrow: 1, opacity: entree,
            transform: [{ translateX: entree.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>
            {contenu[etape]}
          </Animated.View>
        </ScrollView>

        {/* Le bouton reste en bas, au-dessus du clavier. */}
        {!quiSansBouton && (
          <View style={{ paddingHorizontal: marge, paddingTop: 12, paddingBottom: ordi ? 20 : Math.max(bottom, 16), borderTopWidth: 1, borderTopColor: C.bord, alignItems: 'center' }}>
            <View style={{ width: '100%', maxWidth: 520, gap: 10 }}>
              <Erreur texte={erreur} />
              {dernier ? (
                <Bouton titre={dejaNote ? 'Mettre à jour mon avis' : 'Publier mon avis'} onPress={publier} desactive={!pret.mot || !note}
                  chargement={envoi === 'en_cours'} titreChargement="Publication…" fait={envoi === 'publie' ? (dejaNote ? 'Mis à jour' : "C'est en ligne") : undefined} />
              ) : (
                <Bouton titre="Continuer" onPress={() => aller(i + 1)} desactive={!pret[etape]} />
              )}
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </Boite>
  );
}

// Sur ordinateur, la feuille est une boîte au centre, sur un voile (le web n'a pas de vraie feuille).
function Boite({ ordi, children }: { ordi: boolean; children: ReactNode }) {
  if (!ordi) return <View style={{ flex: 1, backgroundColor: C.fond }}>{children}</View>;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.voile, alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Fermer" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View accessibilityViewIsModal style={{ width: 600, maxWidth: '100%', height: '100%', maxHeight: 820, backgroundColor: C.fond, borderRadius: 24, borderWidth: 1, borderColor: C.bord, overflow: 'hidden', paddingTop: 14 }}>
        {children}
      </View>
    </View>
  );
}

function Bloc({ titre, texte, children, centre }: { titre: string; texte?: string; children: ReactNode; centre?: boolean }) {
  return (
    <View style={{ gap: 20, flexGrow: centre ? 1 : 0, justifyContent: centre ? 'center' : 'flex-start' }}>
      <View style={{ gap: 8 }}>
        <Text accessibilityRole="header" style={[T.titre, centre && { textAlign: 'center' }]}>{titre}</Text>
        {texte && <Text style={[T.doux, centre && { textAlign: 'center' }]}>{texte}</Text>}
      </View>
      {children}
    </View>
  );
}

function ChampInsta({ valeur, onChange, norm, invalide, optionnel = true, aide, label }: {
  valeur: string; onChange: (v: string) => void; norm: string | null; invalide: boolean; optionnel?: boolean; aide?: string; label: string;
}) {
  return (
    <Champ label={label} optionnel={optionnel} prefixe="@" value={valeur} onChangeText={(v) => onChange(v.replace(/^@+/, ''))}
      autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="off" inputMode="url" maxLength={120}
      valide={!!norm} aide={aide ?? 'Tu peux aussi coller le lien de son profil.'}
      erreur={invalide ? 'Lettres, chiffres, points et _ seulement (30 au maximum).' : null} />
  );
}

function Point({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ marginTop: 1 }}><Icone nom="coche" taille={18} couleur={C.ok} /></View>
      <Text style={[T.doux, { flex: 1 }]}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  progres: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.haute, overflow: 'hidden' },
  rempli: { height: 4, borderRadius: 2, backgroundColor: C.accent },
  plus: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.accentFond, alignItems: 'center', justifyContent: 'center' },
});
