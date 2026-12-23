import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { DemanderAvis } from '@/components/DemanderAvis';
import { DonnerMonAvis } from '@/components/Essai';
import { Icone } from '@/components/Icone';
import { Installer } from '@/components/Installer';
import { SUR_TEINTE } from '@/components/couleurs';
import { Logo } from '@/components/Logo';
import {
  Action, Bouton, C, Ecran, Erreur, Feuille, Groupe, Info, Ligne, Monogramme, Section, SqueletteLigne, T, Vide, virgule,
} from '@/components/ui';
import { mesDonnees, pasEncoreEnBase, reglerTop, ROLES, SELECT_AVIS_V3, statsParRole, type AvisV3 } from '@/lib/api';
import { anneeDuBilan, MIN_BILAN, nbAvisDeLAnnee } from '@/lib/bilan';
import type { StatRole } from '@/lib/roles';
import { garderBrouillon } from '@/lib/brouillon';
import { messageErreur } from '@/lib/erreurs';
import { enregistrerFichier } from '@/lib/fichier';
import { haptique } from '@/lib/haptique';
import { lienNoteMoi, MESSAGE_NOTE_MOI, partager, suitePartage } from '@/lib/lien';
import { AVIS_STOCKAGE, stockage } from '@/lib/stockage';
import { lireFiches, mesFiches } from '@/lib/identite';
import { supabase } from '@/lib/supabase';
import { nomDe, type Fiche } from '@/lib/types';
import { VERSION_ESSAI } from '@/lib/reglages';
import { sansErreur, useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';
import { derniereVisite } from '@/lib/visites';
import { CONTACT } from '@/lib/textes';

type MaFiche = Fiche & { dans_le_top?: boolean };
type Claim = { id: string; code: string; statut: 'en_attente' | 'valide' | 'rejete'; fiche: { id: string; nom: string | null; insta: string | null } | null };
type Bloque = { bloque_id: string; bloque: { pseudo: string } | null };
const DONNEES_PAS_ENCORE = CONTACT.startsWith('[') ? "Le téléchargement n'est pas encore ouvert. Réessaie dans quelques jours."
  : `Le téléchargement n'est pas encore ouvert. Écris-nous à ${CONTACT} : on t'envoie tes données dans les 30 jours.`;
const maFicheAMoi = async (uid: string) => {
  const { data, error } = await mesFiches(uid);
  if (error || !data?.length) return { data: null, error };
  return lireFiches((select) => supabase.from('fiches').select(`${select}, dans_le_top`).eq('id', data[0]).maybeSingle());
};
type AvisAvecFiche = AvisV3 & { fiche: Pick<Fiche, 'id' | 'nom' | 'insta'> | null };

export default function Moi() {
  const { session, profil, loading } = useSession();
  if (loading) return <Ecran plein titre="Moi"><Groupe>{[0, 1, 2].map((i) => <SqueletteLigne key={i} />)}</Groupe></Ecran>;
  if (!session) return <MoiSansCompte />;
  return <MoiConnecte uid={session.user.id} pseudo={profil?.pseudo ?? ''} admin={!!profil?.admin} />;
}

function SansStockage() {
  if (!AVIS_STOCKAGE) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: C.accentFond }}>
      <Icone nom="alerte" taille={18} couleur={C.accent} />
      <Text style={[T.doux, { color: C.texte, flex: 1 }]}>{AVIS_STOCKAGE}</Text>
    </View>
  );
}

function MoiSansCompte() {
  return (
    <Ecran plein titre="Moi">
      <View style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
        <Logo taille={32} />
        <Text style={[T.doux, { textAlign: 'center', maxWidth: 340 }]}>
          Avec un compte, tu notes tes colocs, ton proprio, les gens à qui tu as acheté, vendu ou payé un service, tu vois toutes les fiches et tu peux récupérer la tienne.
        </Text>
      </View>
      <SansStockage />
      <Bouton titre="Créer un compte" onPress={() => router.push('/connexion?mode=inscription')} />
      <Bouton titre="Se connecter" variante="secondaire" onPress={() => router.push('/connexion')} />
      <Section titre="À propos" />
      <Installer />
      <Groupe>
        <Ligne titre="Une fiche parle de moi" detail="Demander son retrait ou une correction, sans compte." onPress={() => router.push('/retrait')} />
        <Ligne titre="Charte de la communauté" onPress={() => router.push('/charte')} />
        <Ligne titre="Confidentialité et mentions légales" onPress={() => router.push('/legal')} />
        <Ligne titre="Conditions d'utilisation" onPress={() => router.push('/conditions')} />
        {!CONTACT.startsWith('[') && <Ligne titre="Nous écrire" detail={CONTACT} chevron={false} />}
      </Groupe>
    </Ecran>
  );
}

function MoiConnecte({ uid, pseudo, admin }: { uid: string; pseudo: string; admin: boolean }) {
  const noter = useOuvrirNoter();
  const [avis, setAvis] = useState<AvisAvecFiche[] | null>(null);
  // Mes avis d'avant la v4, sans rôle : masqués pour les autres, visibles par moi et la modération.
  const [anciens, setAnciens] = useState<AvisAvecFiche[]>([]);
  const [fiche, setFiche] = useState<MaFiche | null>(null);
  const [stats, setStats] = useState<StatRole[]>([]);
  const [nbNouveaux, setNbNouveaux] = useState(0);
  // Le bilan de l'année, en décembre et en janvier, dès qu'il y a de quoi le remplir.
  const [bilan, setBilan] = useState<{ annee: number; nb: number } | null>(null);
  const [demande, setDemande] = useState(false);
  const donnees = useAction();
  const [suiteDonnees, setSuiteDonnees] = useState<string | null>(null);
  const action = useAction();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [bloques, setBloques] = useState<Bloque[]>([]);
  const [dansLeTop, setDansLeTop] = useState(false);
  // Question explicite du top (Loi 25 : désactivé par défaut) ; « Pas maintenant » est retenu sur l'appareil.
  const [questionTop, setQuestionTop] = useState(false);
  const [panneau, setPanneau] = useState<null | { type: 'supprimerAvis'; id: string } | { type: 'quitter' }>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const [a, f, c, b] = await Promise.all([
      supabase.from('avis').select(`${SELECT_AVIS_V3}, reponse:reponses(texte), fiche:fiches(id, nom, insta)`).eq('author_id', uid).order('created_at', { ascending: false }),
      maFicheAMoi(uid),
      supabase.from('claims').select('id, code, statut, fiche:fiches(id, nom, insta)').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('blocages').select('bloque_id, bloque:profiles!blocages_bloque_id_fkey(pseudo)'),
    ]);
    const e = a.error ?? f.error ?? c.error ?? b.error;
    // La base n'a pas répondu : on garde ce qui est affiché, sans dire « tu n'as noté personne ».
    if (e) return setErreur(messageErreur(e));
    setErreur(null);
    // Un avis sans rôle (ancienne relation hors rôle) n'est lu que par son auteur et l'admin : section à part.
    const lus = (a.data ?? []) as unknown as AvisAvecFiche[];
    setAvis(lus.filter((x) => x.role));
    setAnciens(lus.filter((x) => !x.role));
    const maFiche = f.data as unknown as MaFiche | null;
    setFiche(maFiche);
    setDansLeTop(maFiche?.dans_le_top ?? false);
    if (maFiche && !maFiche.dans_le_top) setQuestionTop(!(await stockage.getItem(`avise.question-top.${maFiche.id}`)));
    if (maFiche) {
      try { setStats(await statsParRole(maFiche.id)); } catch (x) { setErreur(messageErreur(x as Error)); }
      // Ce qui est arrivé depuis ma dernière visite de ma fiche.
      let q = supabase.from('avis').select('id', { count: 'exact', head: true }).eq('fiche_id', maFiche.id).not('role', 'is', null)
        .eq('masque', false).lte('visible_le', new Date().toISOString());
      const visite = await derniereVisite(maFiche.id);
      if (visite) q = q.gt('visible_le', visite);
      setNbNouveaux((await q).count ?? 0);
      const annee = anneeDuBilan(new Date());
      setBilan(annee ? { annee, nb: await nbAvisDeLAnnee(maFiche.id, annee) } : null);
    }
    setClaims((c.data as unknown as Claim[]) ?? []);
    setBloques((b.data as unknown as Bloque[]) ?? []);
  }, [uid]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  const basculerTop = async (oui: boolean) => {
    if (!fiche) return;
    await action.lancer(async () => {
      haptique.choix();
      setDansLeTop(oui);
      try { await reglerTop(fiche.id, oui); } catch (e) { setDansLeTop(!oui); setErreur(messageErreur(e as Error)); }
    });
  };
  const partagerLien = async () => {
    if (!fiche) return;
    const url = lienNoteMoi(fiche.id);
    setInfo(suitePartage(await partager(MESSAGE_NOTE_MOI, url), url, VERSION_ESSAI ? 'Lien copié. Envoie-le à un autre testeur.' : 'Lien copié. Colle-le dans ta bio, en story ou dans un message.'));
  };
  const fermer = () => { setPanneau(null); action.oublier(); };
  const telecharger = () => {
    setSuiteDonnees(null);
    return donnees.lancer(async () => {
      try {
        const contenu = JSON.stringify(await mesDonnees(), null, 2);
        const r = await enregistrerFichier(`mes-donnees-avise-${new Date().toISOString().slice(0, 10)}.json`, contenu);
        if (r === 'telecharge') setSuiteDonnees('Fichier enregistré : garde-le pour toi. Il ne contient pas les signalements reçus, une exclusion du top, les demandes de retrait ni les journaux de connexion.');
      } catch (e) {
        if (!pasEncoreEnBase(e)) throw e;
        setSuiteDonnees(DONNEES_PAS_ENCORE);
      }
    });
  };
  const supprimerAvis = async (id: string) => {
    const fait = await action.lancer(async () => {
      // Sans droit de lecture, la base ne supprime rien et ne dit rien : on vérifie qu'une ligne est partie.
      const { data, error } = await supabase.from('avis').delete().eq('id', id).select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('introuvable');
    });
    if (fait) { fermer(); setInfo('Avis supprimé.'); charger(); }
  };
  const debloquer = async (id: string) => {
    const { error } = await supabase.from('blocages').delete().eq('bloque_id', id);
    if (error) setErreur(messageErreur(error)); else charger();
  };
  const deconnexion = async () => { garderBrouillon(null); await supabase.auth.signOut({ scope: 'local' }); router.replace('/'); };
  const supprimerCompte = async () => {
    if (!await action.lancer(() => sansErreur(supabase.rpc('supprimer_mon_compte')))) return;
    garderBrouillon(null);
    await supabase.auth.signOut({ scope: 'local' });
    router.replace('/');
  };
  const demandes = claims.filter((c) => c.statut === 'en_attente' || (c.statut === 'rejete' && !fiche));
  const echec = avis === null && !!erreur;
  const nbUtiles = (avis ?? []).reduce((n, a) => n + a.nb_utiles, 0);

  return (
    <Ecran plein titre={pseudo || 'Moi'} onRefresh={charger}
      droite={<Monogramme nom={pseudo || '?'} taille={48} />}>
      <SansStockage />
      <Info texte={info} />
      {!echec && <Erreur texte={erreur} />}

      {echec ? <Vide icone="alerte" titre="Ça n'a pas chargé" texte={erreur!} action="Réessayer" onAction={() => { setErreur(null); charger(); }} /> : (<>
      <Section titre="Ma fiche" />
      {avis === null ? <Groupe><SqueletteLigne /></Groupe> : fiche ? (
        <>
          {nbNouveaux > 0 && (
            <View accessibilityLiveRegion="polite" style={{ padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
              <Text style={T.section}>{nbNouveaux === 1 ? '1 nouvel avis sur toi' : `${nbNouveaux} nouveaux avis sur toi`}</Text>
              <Bouton titre={nbNouveaux === 1 ? 'Le lire' : 'Les lire'} onPress={() => router.push(`/fiche/${fiche.id}`)} />
            </View>
          )}
          <Groupe>
            <Ligne titre={nomDe(fiche)} onPress={() => router.push(`/fiche/${fiche.id}`)} gauche={<Monogramme nom={nomDe(fiche)} />}
              detail={stats.length ? stats.map((x) => `${ROLES[x.role]} ${virgule(x.moyenne)} ★, ${x.nb} avis`).join(' · ') : 'Pas encore de note'} />
            <Ligne titre="Lien « Note-moi »" detail="Il ouvre directement l'écran pour te noter." gauche={<Icone nom="lien" couleur={C.accent} />} onPress={partagerLien} />
            <Ligne titre="Carte story" detail="Ta note en image, à partager en story." gauche={<Icone nom="partager" couleur={C.accent} />}
              onPress={() => router.push(`/story?fiche=${fiche.id}`)} />
            {bilan && bilan.nb >= MIN_BILAN && (
              <Ligne titre={`Ton année ${bilan.annee}`} detail={`${bilan.nb} avis reçus. Ta carte, à garder ou à partager.`} gauche={<Icone nom="utile" couleur={C.accent} />}
                onPress={() => router.push(`/story?fiche=${fiche.id}&annee=${bilan.annee}`)} />
            )}
            <Ligne titre="Apparaître dans le top" 
              detail={<Text style={T.mention}>Ton nom, ta ville, tes notes, tes qualités et ton meilleur avis du mois seront visibles par tout le monde, même sans compte.</Text>}
              gauche={<Icone nom="trophee" couleur={C.accent} />}
              droite={<Switch value={dansLeTop} onValueChange={basculerTop} accessibilityLabel="Apparaître dans le top"
                trackColor={{ true: C.ambre, false: C.bordChamp }} thumbColor={SUR_TEINTE} {...({ activeThumbColor: SUR_TEINTE } as object)} />} />
          </Groupe>
          {questionTop && !dansLeTop && (
            <View style={{ padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
              <Text style={T.section}>Veux-tu apparaître dans le top du mois de ta ville ?</Text>
              <Text style={[T.doux, { color: C.texte }]}>Ton nom, ta ville, tes notes, tes qualités et ton meilleur avis du mois seront visibles par tout le monde, même sans compte. Tu peux changer d'avis à tout moment.</Text>
              <Bouton titre="Oui, m'y faire apparaître" onPress={() => { setQuestionTop(false); basculerTop(true); }} />
              <Bouton titre="Pas maintenant" variante="discret" onPress={() => {
                setQuestionTop(false); if (fiche) stockage.setItem(`avise.question-top.${fiche.id}`, 'non');
              }} />
            </View>
          )}
        </>
      ) : (
        <View style={{ padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
          <Text style={T.section}>Tu as peut-être déjà une fiche</Text>
          <Text style={[T.doux, { color: C.texte }]}>Cherche ton nom ou ton @, puis touche «&nbsp;C'est toi&nbsp;?&nbsp;». Tu pourras répondre aux avis et partager ton lien.</Text>
          <Bouton titre="Chercher ma fiche" variante="secondaire" onPress={() => router.navigate('/chercher')} />
          <Action titre="Personne ne t'a noté ? Demande un avis" onPress={() => setDemande(true)} />
          <DemanderAvis visible={demande} onClose={() => setDemande(false)} />
        </View>
      )}
      {demandes.length > 0 && (
        <Groupe>
          {demandes.map((c) => (
            <Ligne key={c.id} titre={c.fiche ? `Demande pour ${nomDe(c.fiche)}` : 'Fiche supprimée'} chevron={false}
              detail={c.statut === 'rejete' ? <Text style={T.mention}>Refusée : le code n'a pas été trouvé dans la bio. Tu peux refaire une demande depuis la fiche.</Text>
                : <Text style={T.mention}>En attente de vérification. Code à mettre dans ta bio : <Text selectable style={{ color: C.accent }}>{c.code}</Text></Text>} />
          ))}
        </Groupe>
      )}

      <Section titre="Mes avis" action={avis && avis.length > 0 ? <Text style={T.mention}>{avis.length}</Text> : undefined} />
      {avis === null ? <Groupe><SqueletteLigne /><SqueletteLigne /></Groupe> : avis.length === 0 ? (
        <Vide icone="plus" titre="Tu n'as encore noté personne" texte="Un coloc, ton proprio, quelqu'un à qui tu as acheté ou vendu, un prestataire : ton avis aide les autres avant de signer, d'acheter ou d'engager."
          action="Noter quelqu'un" onAction={() => noter()} />
      ) : (<>
      {nbUtiles > 0 && (
        <Text style={[T.doux, { marginTop: -8 }]}>{nbUtiles === 1 ? 'Une personne a trouvé un de tes avis utile.' : `Tes avis ont été trouvés utiles ${nbUtiles} fois.`}</Text>
      )}
      {avis.map((a) => (
        <AvisCard key={a.id} avis={a} fiche={a.fiche} moi={uid} pied={
          <View style={{ flexDirection: 'row', gap: 20, marginBottom: -8 }}>
            <Action titre="Modifier" onPress={() => noter(a.fiche_id, a.role ?? undefined)} />
            <Action titre="Supprimer" couleur={C.doux} onPress={() => setPanneau({ type: 'supprimerAvis', id: a.id })} />
          </View>
        } />
      ))}
      </>)}

      {anciens.length > 0 && (
        <>
          <Section titre="Anciens avis masqués" action={<Text style={T.mention}>{anciens.length}</Text>} />
          <Text style={[T.doux, { marginTop: -8 }]}>Ils ne sont visibles que par toi et la modération, en attendant une décision. Tu peux les supprimer quand tu veux.</Text>
          {anciens.map((a) => (
            <AvisCard key={a.id} avis={a} fiche={a.fiche} moi={uid} pied={
              <View style={{ flexDirection: 'row', marginBottom: -8 }}>
                <Action titre="Supprimer" couleur={C.doux} onPress={() => setPanneau({ type: 'supprimerAvis', id: a.id })} />
              </View>
            } />
          ))}
        </>
      )}

      </>)}

      {bloques.length > 0 && (
        <>
          <Section titre="Comptes bloqués" />
          <Groupe>
            {bloques.map((b) => (
              <Ligne key={b.bloque_id} titre={b.bloque?.pseudo ?? 'Compte supprimé'} chevron={false}
                droite={<Action titre="Débloquer" onPress={() => debloquer(b.bloque_id)} />} />
            ))}
          </Groupe>
        </>
      )}

      <Section titre="Réglages" />
      <DonnerMonAvis ligne />
      <Installer />
      <Groupe>
        {admin && <Ligne titre="Modération" detail="Contestations, signalements, récupérations et liens." gauche={<Icone nom="bouclier" couleur={C.accent} />} onPress={() => router.push('/admin')} />}
        <Ligne titre="Charte de la communauté" onPress={() => router.push('/charte')} />
        <Ligne titre="Confidentialité et mentions légales" onPress={() => router.push('/legal')} />
        <Ligne titre="Conditions d'utilisation" onPress={() => router.push('/conditions')} />
        {!CONTACT.startsWith('[') && <Ligne titre="Nous écrire" detail={CONTACT} chevron={false} />}
      </Groupe>
      <Groupe>
        <Ligne titre="Télécharger mes données" detail={donnees.enCours ? 'Préparation…' : 'Ton compte, tes avis et le reste, dans un fichier.'}
          onPress={telecharger} chevron={false} />
        <Ligne titre="Se déconnecter" onPress={deconnexion} chevron={false} />
      </Groupe>
      <Erreur texte={donnees.erreur} />
      <Info texte={suiteDonnees} />
      <Groupe>
        <Ligne titre="Supprimer mon compte" danger onPress={() => setPanneau({ type: 'quitter' })} chevron={false} />
      </Groupe>

      <Feuille visible={panneau?.type === 'supprimerAvis'} onClose={fermer} titre="Supprimer cet avis ?">
        <Text style={T.corps}>Il disparaît tout de suite de la fiche. Tu pourras en écrire un nouveau plus tard.</Text>
        <Erreur texte={action.erreur} />
        <Bouton titre="Supprimer l'avis" variante="danger" chargement={action.enCours} onPress={() => panneau?.type === 'supprimerAvis' && supprimerAvis(panneau.id)} />
        <Bouton titre="Annuler" variante="discret" onPress={fermer} />
      </Feuille>
      <Feuille visible={panneau?.type === 'quitter'} onClose={fermer} titre="Supprimer ton compte ?">
        <Text style={T.corps}>Ton compte, tes avis et ta fiche seront supprimés pour de bon. Une fiche retirée avec son @Instagram ne peut plus être recréée avec ce @.</Text>
        <Text style={T.doux}>Quelques traces restent un temps limité, ou plus longtemps après une expulsion.</Text>
        <Action titre="Vois lesquelles" onPress={() => { fermer(); router.push('/supprimer-compte'); }} />
        <Erreur texte={action.erreur} />
        <Bouton titre="Supprimer mon compte" variante="danger" chargement={action.enCours} titreChargement="Suppression…" onPress={supprimerCompte} />
        <Bouton titre="Annuler" variante="discret" onPress={fermer} />
      </Feuille>
    </Ecran>
  );
}
