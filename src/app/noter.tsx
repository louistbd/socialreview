import { type Href, Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvisCard } from '@/components/AvisCard';
import { PuceVille, useVilleAccueil, type VilleCourte } from '@/components/ChoixVille';
import { Etoiles } from '@/components/Etoiles';
import { CONSIGNE } from '@/components/Essai';
import { Icone } from '@/components/Icone';
import {
  Action, Bouton, BoutonIcone, C, Case, Champ, Erreur, F, Feuille, Groupe, Info, Ligne, Monogramme, Puce, Squelette, SqueletteLigne, T, Vide,
  useMarge, useMoinsDeMouvement, useOrdi, virgule,
} from '@/components/ui';
import { enAttente, ficheDejaCreee, MAX_QUALITES, noterV4, QUALITES, ROLES, SELECT_AVIS_V3, type AvisV3, type Qualite, type Role } from '@/lib/api';
import { garderBrouillon, lireBrouillon } from '@/lib/brouillon';
import { estCoupure, messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { normalizeInsta } from '@/lib/insta';
import { cheminNoter } from '@/lib/recuperation';
import { nomComplet, ROLES_COMMERCE } from '@/lib/nom';
import { recupereesSeulement, VERSION_ESSAI } from '@/lib/reglages';
import { sujetInterdit } from '@/lib/sujets';
import { AIDE_ROLE, estRole, MAX_ROLES, ORDRE_ROLES, qualitesDuRole } from '@/lib/roles';
import { escapeLike } from '@/lib/recherche';
import { AVIS_STOCKAGE } from '@/lib/stockage';
import { lireFiches, mesFiches } from '@/lib/identite';
import { supabase } from '@/lib/supabase';
import { type Fiche, nomDe } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { lieu } from '@/lib/villes';

// Le libellé décrit l'expérience vécue, jamais la valeur de la personne.
const LIBELLES = ['Très mauvaise expérience', 'Mauvaise expérience', 'Expérience mitigée', 'Bonne expérience', 'Excellente expérience'];
type Etape = 'qui' | 'role' | 'note' | 'mot';
const natif = Platform.OS !== 'web';
const NOM_MAX = 60;
// « @x », un lien de profil, ou un mot sans espace avec . _ ou chiffre : c'est un Instagram.
const resembleInsta = (t: string) => t.startsWith('@') || t.includes('instagram.com') || (/^[A-Za-z0-9._]+$/.test(t) && /[._0-9]/.test(t));

type Params = { fiche?: string; nom?: string; insta?: string; role?: string };

const ecoule = (depuis: number) => Date.now() - depuis;

// Un formulaire par compte : après une reconnexion, il repart du brouillon.
export default function Noter() {
  const { session } = useSession();
  const chemin = cheminNoter(useLocalSearchParams<Params>());
  return <Formulaire key={`${session?.user.id} ${chemin}`} chemin={chemin} />;
}

function Formulaire({ chemin }: { chemin: string }) {
  const params = useLocalSearchParams<Params>();
  const { session, profil, loading } = useSession();
  const { top, bottom } = useSafeAreaInsets();
  const marge = useMarge();
  const ordi = useOrdi();
  const etroit = useWindowDimensions().width < 360;
  const moins = useMoinsDeMouvement();
  const [villeDefaut] = useVilleAccueil();
  const uid = session?.user.id;
  const [b] = useState(() => lireBrouillon(uid, chemin));

  // Qui
  const [recherche, setRecherche] = useState(params.insta ? `@${params.insta}` : params.nom ?? '');
  const [resultats, setResultats] = useState<Fiche[] | null>(null);
  const [erreurRecherche, setErreurRecherche] = useState<string | null>(null);
  // Ce qui empêche de commencer : fiche du lien introuvable, ou base injoignable. `essai` relance les lectures.
  const [ko, setKo] = useState<{ introuvable: true } | { reseau: string } | null>(null);
  const [essai, setEssai] = useState(0);
  const [quitter, setQuitter] = useState(false);
  // « Nouvelle fiche » avec un @ qui a déjà la sienne : on reprend cette fiche, et on le dit.
  const [retrouvee, setRetrouvee] = useState(b?.retrouvee ?? false);
  const [cherche, setCherche] = useState(false);
  const [fiche, setFiche] = useState<Fiche | null>(b?.fiche ?? null);
  // Plan B iOS : pas de nouvelle fiche, même par un lien /noter?nom=… (elle ne serait pas récupérée).
  const [nouvelle, setNouvelle] = useState(b?.nouvelle ?? (!recupereesSeulement && !!(params.nom || params.insta)));
  const [nom, setNom] = useState(b?.nom ?? (params.nom ?? '').slice(0, NOM_MAX));
  const [insta, setInsta] = useState(b?.insta ?? params.insta ?? '');
  const [villeChoisie, setVille] = useState<VilleCourte | null>(b?.ville ?? null);
  const ville = villeChoisie ?? villeDefaut ?? null;
  const [adulte, setAdulte] = useState(b?.adulte ?? false);
  // Un seul mot sans @ : trop de monde porte ce prénom (Juridique, B6). Un commerce peut n'avoir qu'un mot.
  const [commerceCoche, setCommerce] = useState(b?.commerce ?? false);
  // Note et contexte
  const [note, setNote] = useState(b?.note ?? 0);
  const [role, setRole] = useState<Role | null>(b?.role ?? (estRole(params.role) ? params.role : null));
  const [qualites, setQualites] = useState<Qualite[]>(b?.qualites ?? []);
  const [texte, setTexte] = useState(b?.texte ?? '');
  // Un avis par rôle : mes avis déjà publiés sur cette fiche, rangés par rôle.
  const [mesAvis, setMesAvis] = useState<Partial<Record<Role, AvisV3>>>({});
  // Le rôle dont l'avis a été chargé dans le formulaire : sa note et son texte ne passent pas à un autre rôle.
  const [chargesDe, setChargesDe] = useState<string | null>(null);
  const [chargeDe, setChargeDe] = useState<Role | null>(b?.chargeDe ?? null);
  const [i, setI] = useState(b?.i ?? 0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState<'non' | 'en_cours' | 'publie'>('non');
  const [retenu, setRetenu] = useState(false); // masqué dès l'envoi : la modération le relit
  const [miennes, setMiennes] = useState<string[]>([]); // mes fiches : on ne se note pas soi-même
  const verrou = useRef(false);
  const coupure = useRef(false); // un envoi est resté sans réponse
  const arrivee = useRef(0);
  const [entree] = useState(() => new Animated.Value(1));
  // Au changement d'étape seulement (nettoyage de l'effet), pas à l'ouverture de l'écran.
  useEffect(() => () => { arrivee.current = Date.now(); }, [i]);

  // Fiche passée en lien : on la charge, même sans compte (son nom sert à l'invitation ; la base ne montre alors que les
  // fiches récupérées). `uid` et non `session` : un jeton renouvelé ne doit rien recharger.
  const { fiche: ficheLien, role: roleLien } = params;
  useEffect(() => {
    if (!ficheLien || loading) return;
    let perime = false;
    lireFiches((select) => supabase.from('fiches').select(select).eq('id', ficheLien).maybeSingle()).then(({ data, error }) => {
      if (perime) return;
      // 22P02 : l'identifiant du lien est abîmé, la fiche n'existe donc pas.
      if (error && error.code !== '22P02') return setKo({ reseau: messageErreur(error) });
      setKo(data ? null : { introuvable: true });
      setFiche(data as unknown as Fiche | null);
    });
    return () => { perime = true; };
  }, [ficheLien, uid, loading, essai]);

  // Fiche choisie : mes avis sur elle, par rôle. Venu avec un rôle déjà noté, on reprend cet avis pour ne pas l'écraser sans le voir.
  const ficheId = fiche?.id;
  useEffect(() => {
    if (!ficheId || !uid) return;
    let perime = false;
    Promise.all([
      supabase.from('avis').select(SELECT_AVIS_V3).eq('fiche_id', ficheId).eq('author_id', uid), mesFiches(uid),
    ]).then(([{ data, error }, m]) => {
      if (perime) return;
      const e = error ?? m.error;
      if (e) return setKo({ reseau: messageErreur(e) });
      setMiennes(m.data ?? []);
      const parRole: Partial<Record<Role, AvisV3>> = {};
      for (const a of (data ?? []) as unknown as AvisV3[]) if (a.role) parRole[a.role] = a;
      setMesAvis(parRole);
      setChargesDe(ficheId);
      const deja = !b && estRole(roleLien) ? parRole[roleLien] : undefined;
      if (deja) { setNote(Number(deja.note)); setTexte(deja.texte ?? ''); setQualites(deja.qualites); setChargeDe(deja.role ?? null); }
    });
    return () => { perime = true; };
  }, [ficheId, uid, roleLien, essai, b]);

  // Une seule recherche « Nom ou @ » : on touche une fiche existante, sinon on crée la fiche.
  useEffect(() => {
    if (fiche || nouvelle) return;
    const t = recherche.trim();
    const i = resembleInsta(t) ? normalizeInsta(t) : null;
    const texteNom = t.replace(/^@/, '');
    let perime = false;
    const minuteur = setTimeout(async () => {
      setErreurRecherche(null);
      if (texteNom.length < 3) return setResultats(null);
      const motif = `%${escapeLike(i ?? texteNom)}%`;
      const par = (colonne: 'nom' | 'insta') => lireFiches((select, recuperees) => {
        const r = supabase.from('fiches').select(select).ilike(colonne, motif).limit(6);
        return recupereesSeulement ? recuperees(r) : r;
      });
      const [parNom, parInsta] = await Promise.all([par('nom'), par('insta')]);
      if (perime) return;
      const e = parNom.error ?? parInsta.error;
      // Ne jamais dire « personne ne porte ce nom » quand la base n'a pas répondu : on créerait une fiche en double.
      if (e) { setResultats(null); return setErreurRecherche(messageErreur(e)); }
      const toutes = [...(parInsta.data ?? []), ...(parNom.data ?? [])] as unknown as Fiche[];
      setResultats(toutes.filter((f, k) => toutes.findIndex((g) => g.id === f.id) === k).slice(0, 6));
    }, texteNom.length < 3 ? 0 : 260);
    return () => { perime = true; clearTimeout(minuteur); };
  }, [recherche, fiche, nouvelle, essai]);

  const instaNorm = insta.trim() ? normalizeInsta(insta) : null;
  const instaInvalide = insta.trim() !== '' && !instaNorm;
  const nomAffiche = fiche ? nomDe(fiche) : nom.trim() || (instaNorm ? `@${instaNorm}` : 'cette personne');
  const prenom = fiche?.nom?.split(' ')[0] ?? (fiche ? nomAffiche : nom.trim().split(' ')[0] || nomAffiche);
  const villeRequise = !fiche && !instaNorm;
  const nomCourt = !fiche && !instaNorm && !!nom.trim() && !nomComplet(nom);
  const roleDeCommerce = !estRole(params.role) || ROLES_COMMERCE.includes(params.role);
  const commerce = nomCourt && commerceCoche && roleDeCommerce;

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

  const quiPret = !instaInvalide && (!!fiche || (nouvelle && (!!nom.trim() || !!instaNorm) && (!villeRequise || !!ville) && (!nomCourt || commerce) && adulte));
  // Un commerce ne se note que comme proprio ou prestataire.
  const horsCommerce = (r: Role) => commerce && !ROLES_COMMERCE.includes(r);
  const rolePret = !!role && charges && !bloque(role) && !horsCommerce(role);
  const pret: Record<Etape, boolean> = { qui: quiPret, role: rolePret, note: note > 0 && rolePret, mot: rolePret };
  const ancien = role ? mesAvis[role] : undefined;
  const dejaNote = !!ancien;
  // Un avis à 2 étoiles ou moins attend 24 h, sauf s'il était déjà bas et déjà public (la base ne relance pas le délai).
  const attendra = note <= 2 && !(ancien && Number(ancien.note) <= 2 && !enAttente(ancien));
  const listeRoles = dejaRoles.map((r) => ROLES[r].toLowerCase()).join(', ');

  const aller = (n: number) => {
    setErreur(null);
    setI(Math.max(0, Math.min(etapes.length - 1, n)));
    if (moins) return;
    entree.setValue(0);
    Animated.timing(entree, { toValue: 1, duration: 220, useNativeDriver: natif }).start();
  };
  // Une double touche sur « Continuer » tombe sur le bouton de l'étape suivante, qui est au même endroit : sans ce délai,
  // elle publierait l'avis sans montrer l'aperçu. Sur un petit écran, elle tombe sur un rôle.
  const tropTot = () => ecoule(arrivee.current) < 500;
  const partir = () => { garderBrouillon(null); return router.canGoBack() ? router.back() : router.replace('/'); };
  const texteInitial = (chargeDe && mesAvis[chargeDe]?.texte) || '';
  useEffect(() => {
    if (!uid || envoi === 'publie' || !texte.trim() || texte === texteInitial) return;
    garderBrouillon({ uid, chemin, fiche, nouvelle, retrouvee, nom, insta, ville: villeChoisie, adulte, commerce: commerceCoche, note, role, qualites, texte, chargeDe, i });
  }, [uid, chemin, envoi, fiche, nouvelle, retrouvee, nom, insta, villeChoisie, adulte, commerceCoche, note, role, qualites, texte, texteInitial, chargeDe, i]);
  // Un texte écrit ne se perd pas sur une touche à côté.
  const fermer = () => (envoi === 'non' && !!texte.trim() && texte !== texteInitial ? setQuitter(true) : partir());
  const reessayer = () => { setKo(null); setEssai((n) => n + 1); };

  const choisirFiche = (f: Fiche) => {
    haptique.choix(); setFiche(f); setResultats(null);
    if (f.insta) aller(i + 1); // rien d'autre à demander
  };
  const creer = () => {
    const t = recherche.trim();
    if (resembleInsta(t)) { setInsta(normalizeInsta(t) ?? t.replace(/^@/, '')); setNom(''); } else { setNom(t.slice(0, NOM_MAX)); setInsta(''); }
    haptique.choix(); setNouvelle(true);
  };
  const changerDePersonne = () => {
    setFiche(null); setNouvelle(false); setRetrouvee(false); setMesAvis({}); setInsta(params.insta ?? '');
    setChargesDe(null); setChargeDe(null); setRole(estRole(params.role) ? params.role : null);
    if (dejaRoles.length) { setNote(0); setTexte(''); setQualites([]); }
  };

  // La base retrouve une fiche par son @ : sans ce contrôle, « créer » une fiche existante remplacerait mon ancien avis sans le montrer.
  const continuer = async () => {
    if (tropTot() || cherche) return;
    if (etape !== 'qui' || fiche || !instaNorm) return aller(i + 1);
    setErreur(null); setCherche(true);
    const { data, error } = await lireFiches((select) => supabase.from('fiches').select(select).eq('insta', instaNorm).maybeSingle());
    setCherche(false);
    if (error) return setErreur(messageErreur(error));
    if (data) { setFiche(data as unknown as Fiche); setRetrouvee(true); }
    aller(i + 1);
  };

  const publier = async () => {
    if (verrou.current || tropTot()) return;
    if (!role) return setErreur('Dis à quel titre tu as eu affaire à cette personne.');
    verrou.current = true;
    setErreur(null); setEnvoi('en_cours');
    let id: string;
    try {
      // Après une coupure, l'envoi d'avant est peut-être arrivé quand même : sans @, la base créerait la fiche une 2e fois.
      const ficheId = fiche?.id ?? (coupure.current && !instaNorm ? await ficheDejaCreee(uid!, role, nom.trim()) : null);
      id = await noterV4({
        ficheId, nom: ficheId ? null : nom.trim() || null, insta: instaNorm,
        villeId: villeRequise && !ficheId ? ville?.id ?? null : null, adulte, note, texte: texte.trim() || null, role, qualites,
      });
    } catch (e) {
      coupure.current ||= estCoupure(e as Error);
      verrou.current = false; setEnvoi('non'); haptique.erreur(); return setErreur(messageErreur(e as Error));
    }
    garderBrouillon(null);
    // La base peut garder l'avis masqué jusqu'à une décision : ne pas dire « publié ».
    const { data: lu } = await supabase.from('avis').select('masque').eq('fiche_id', id).eq('author_id', uid!).eq('role', role).maybeSingle();
    setRetenu(!!lu?.masque);
    haptique.succes();
    setEnvoi('publie');
    setTimeout(() => router.dismissTo(`/fiche/${id}?publie=${lu?.masque ? 'relecture' : attendra ? 'attente' : 'oui'}`), moins ? 0 : 650);
  };

  const choisirNote = (n: number) => { haptique.choix(); setNote(n); };
  // Un rôle déjà noté : on charge son avis (note, texte, qualités). Un nouveau rôle, après l'avis d'un autre rôle :
  // on repart de zéro, pour ne pas écraser un avis avec le contenu d'un autre.
  const choisirRole = (r: Role) => {
    if (tropTot() || !charges || bloque(r) || horsCommerce(r)) return;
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

  const message = (contenu: ReactNode) => (
    <Boite ordi={ordi} onFermer={partir}>
      <View style={{ paddingTop: (ordi ? 0 : top) + 6, paddingHorizontal: 8, alignItems: 'flex-end' }}>
        <BoutonIcone nom="fermer" label="Fermer" onPress={partir} />
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: marge, paddingBottom: Math.max(bottom, 24) }}>
        <View style={{ width: '100%', maxWidth: 440 }}>{contenu}</View>
      </ScrollView>
    </Boite>
  );
  if (!loading && !session) return message(<SansCompte fiche={fiche} suite={cheminNoter(params)} />);
  if (ko && 'introuvable' in ko) {
    return message(<Vide icone="alerte" titre="Fiche introuvable" texte="Elle n'existe pas ou a été retirée."
      action="Noter quelqu'un d'autre" onAction={() => router.replace('/noter')} />);
  }
  if (ko) return message(<Vide icone="alerte" titre="Ça n'a pas chargé" texte={'reseau' in ko ? ko.reseau : undefined} action="Réessayer" onAction={reessayer} />);
  if (fiche && uid && miennes.includes(fiche.id)) {
    return message(<Vide icone="moi" titre="C'est ta fiche" texte="On ne se note pas soi-même. Partage plutôt ton lien « Note-moi »."
      action="Aller à ma fiche" onAction={() => router.replace(`/fiche/${fiche.id}`)} />);
  }
  if (recupereesSeulement && fiche && !fiche.recuperee) {
    return message(<Vide icone="bouclier" titre="Fiche pas encore récupérée" texte="Ici, on ne note que les personnes qui ont récupéré leur fiche."
      action="Fermer" onAction={partir} />);
  }
  if (loading || (params.fiche && !fiche)) {
    return <Boite ordi={ordi} onFermer={partir}><View accessibilityLabel="Chargement" style={{ padding: 24, paddingTop: top + 80, gap: 16 }}><Squelette h={32} l="70%" /><Squelette h={56} rond={14} /></View></Boite>;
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
      {VERSION_ESSAI && <Text style={T.mention}>{CONSIGNE}</Text>}
      <Champ label="Nom" optionnel={!!instaNorm} value={nom} onChangeText={setNom} maxLength={NOM_MAX}
        autoCapitalize="words" autoComplete="off" autoCorrect={false} textContentType="none" />
      {nomCourt && (
        <View accessibilityLiveRegion="polite" style={{ gap: 4, padding: 14, borderRadius: 14, backgroundColor: C.accentFond }}>
          <Text style={[T.doux, { color: C.texte }]}>Beaucoup de gens portent ce prénom. Ajoute son nom de famille ou son @, pour ne pas viser la mauvaise personne.</Text>
          {roleDeCommerce && <Case coche={commerceCoche} onChange={setCommerce} label="C'est le nom d'un commerce" aide="Pour noter un proprio ou un prestataire." />}
        </View>
      )}
      <ChampInsta valeur={insta} onChange={setInsta} norm={instaNorm} invalide={instaInvalide} optionnel={!!nom.trim() && (!nomCourt || commerce)} label="Instagram" />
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
      {erreurRecherche ? (
        <View style={{ gap: 4 }}><Erreur texte={erreurRecherche} /><Action titre="Réessayer" onPress={() => setEssai((n) => n + 1)} /></View>
      ) : resultats === null ? (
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
            <Text style={[T.doux, { textAlign: 'center' }]}>{ordi ? 'Clique sur une étoile.' : 'Touche une étoile ou fais glisser ton doigt.'}{'\n'}Les demi-étoiles comptent.</Text>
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
    <Bloc titre="À quel titre ?" texte={`${retrouvee && fiche ? `@${fiche.insta} a déjà une fiche : ${nomDe(fiche)}. On la reprend. ` : ''}Tu notes ${prenom} dans un seul rôle. Il sera écrit sur ton avis.`}>
      <View accessibilityRole="radiogroup" accessibilityLabel="À quel titre tu notes cette personne" style={s.puces}>
        {ORDRE_ROLES.map((r) => (
          <Puce key={r} titre={ROLES[r]} aide={AIDE_ROLE[r]} choisie={role === r} seule onPress={() => choisirRole(r)} desactive={!charges || bloque(r) || horsCommerce(r)}
            style={{ width: etroit ? '100%' : '47.5%', flexGrow: 1 }} />
        ))}
      </View>

      {commerce && <Text style={T.mention}>Un commerce se note comme proprio ou prestataire.</Text>}
      {dejaRoles.length >= MAX_ROLES && (
        <Text style={T.mention}>Tu as déjà noté cette personne dans {MAX_ROLES} rôles : tu peux modifier ces avis, pas en ajouter un autre.</Text>
      )}
    </Bloc>
  );

  // ——— 4. Les qualités, un mot, l'aperçu ———
  const leMot = (
    <Bloc titre="Raconte en deux mots" texte="Tout est facultatif ici : tu peux publier tout de suite.">
      <Info texte={b ? "On a gardé ce que tu avais écrit. Relis, puis publie." : null} />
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
        {/* Une note basse sans un mot n'aide personne, et la personne notée ne peut pas y répondre (idees.md, n° 3). */}
        {note > 0 && note <= 2 && !texte.trim() && (
          <Text accessibilityLiveRegion="polite" style={[T.doux, { color: C.texte }]}>Dis ce qui s'est passé, avec des faits : ta note aidera plus, et {prenom} pourra te répondre.</Text>
        )}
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
          {attendra && (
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
  // On choisit dans la liste ou parmi les rôles, et ça avance tout seul : un « Continuer » grisé ferait croire à un oubli.
  const sansBouton = (etape === 'qui' && !fiche && !nouvelle) || (etape === 'role' && !role && !erreur);

  return (
    <Boite ordi={ordi} onFermer={fermer}>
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

        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode={natif ? 'on-drag' : 'none'}
          contentContainerStyle={{ paddingHorizontal: marge, paddingTop: 20, paddingBottom: 24, alignItems: 'center', flexGrow: 1 }}>
          <Animated.View style={{ width: '100%', maxWidth: 520, flexGrow: 1, opacity: entree,
            transform: [{ translateX: entree.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>
            {contenu[etape]}
          </Animated.View>
        </ScrollView>

        {/* Le bouton reste en bas, au-dessus du clavier. */}
        {!sansBouton && (
          <View style={{ paddingHorizontal: marge, paddingTop: 12, paddingBottom: ordi ? 20 : Math.max(bottom, 16), borderTopWidth: 1, borderTopColor: C.bord, alignItems: 'center' }}>
            <View style={{ width: '100%', maxWidth: 520, gap: 10 }}>
              <Erreur texte={erreur} />
              {dernier ? (
                <Bouton titre={dejaNote ? 'Mettre à jour mon avis' : 'Publier mon avis'} onPress={publier} desactive={!pret.mot || !note}
                  chargement={envoi === 'en_cours'} titreChargement="Publication…" fait={envoi === 'publie' ? (retenu || attendra ? 'Enregistré' : dejaNote ? 'Mis à jour' : "C'est en ligne") : undefined} />
              ) : (
                <Bouton titre="Continuer" onPress={continuer} chargement={cherche} desactive={!pret[etape]} />
              )}
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
      <Feuille visible={quitter} onClose={() => setQuitter(false)} titre="Quitter sans publier ?">
        <Text style={T.corps}>Ton avis n'est pas publié, et ton texte sera perdu.</Text>
        <Bouton titre="Continuer mon avis" onPress={() => setQuitter(false)} />
        <Bouton titre="Quitter" variante="danger" onPress={() => { setQuitter(false); partir(); }} />
      </Feuille>
    </Boite>
  );
}

// Sur ordinateur, la feuille est une boîte au centre, sur un voile (le web n'a pas de vraie feuille).
function Boite({ ordi, children, onFermer }: { ordi: boolean; children: ReactNode; onFermer: () => void }) {
  // La touche Échap ferme la boîte, sauf si une feuille est ouverte par-dessus (elle se ferme alors toute seule).
  // En capture : un champ de texte ne laisse pas remonter ses touches.
  useFocusEffect(useCallback(() => {
    if (!ordi) return;
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) onFermer(); };
    document.addEventListener('keyup', touche, true);
    return () => document.removeEventListener('keyup', touche, true);
  }, [ordi, onFermer]));
  if (!ordi) return <View style={{ flex: 1, backgroundColor: C.fond }}>{children}</View>;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.voile, alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Fermer" onPress={onFermer} />
      <View accessibilityViewIsModal style={{ width: 600, maxWidth: '100%', height: '100%', maxHeight: 820, backgroundColor: C.fond, borderRadius: 24, borderWidth: 1, borderColor: C.bord, overflow: 'hidden', paddingTop: 14 }}>
        {children}
      </View>
    </View>
  );
}

// Ouvert sans compte, souvent par un lien « Note-moi » : on dit pourquoi il faut un compte, et `suite` ramène ici après.
// Un écran plutôt qu'une redirection : celle-ci laissait un écran vide le temps de télécharger Connexion.
function SansCompte({ fiche, suite }: { fiche: Fiche | null; suite: string }) {
  const versConnexion = (q: string) => router.replace(`/connexion?${q}suite=${encodeURIComponent(suite)}` as Href);
  // Télécharge l'écran d'avance. Pas router.prefetch : il réutiliserait un écran ouvert sans mode=inscription ni suite.
  useEffect(() => { import('./connexion').catch(() => {}); }, []);
  return (
    <View style={{ gap: 20 }}>
      <View style={{ alignItems: 'center', gap: 12 }}>
        {fiche && <Monogramme nom={nomDe(fiche)} taille={72} />}
        <Text accessibilityRole="header" style={[T.titre, { textAlign: 'center' }]}>
          {fiche ? `Tu as eu affaire à ${nomDe(fiche)} ?` : 'Connecte-toi pour noter'}
        </Text>
        <Text style={[T.corps, { color: C.doux, textAlign: 'center' }]}>
          {fiche ? "Coloc, vente, service : dis comment ça s'est passé. Il te faut un compte, puis tu reviens ici." : 'Il te faut un compte. Tu reviens ici tout de suite après.'}
        </Text>
      </View>
      <View style={{ gap: 8 }}>
        <Point>Ton avis est signé de ton pseudo, jamais de ton courriel.</Point>
        <Point>Tu peux le modifier ou le supprimer à tout moment.</Point>
      </View>
      {AVIS_STOCKAGE && (
        <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: C.accentFond }}>
          <Icone nom="alerte" taille={18} couleur={C.accent} />
          <Text style={[T.doux, { color: C.texte, flex: 1 }]}>{AVIS_STOCKAGE}</Text>
        </View>
      )}
      <View style={{ gap: 10 }}>
        <Bouton titre="Créer mon compte" onPress={() => versConnexion('mode=inscription&')} />
        <Bouton titre="J'ai déjà un compte" variante="secondaire" onPress={() => versConnexion('mode=connexion&')} />
        {fiche && <Bouton titre="Voir sa fiche d'abord" variante="discret" onPress={() => router.replace(`/fiche/${fiche.id}`)} />}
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
