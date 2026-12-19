import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { Icone } from '@/components/Icone';
import { Logo } from '@/components/Logo';
import {
  Action, Bouton, C, Ecran, Erreur, Feuille, Groupe, Info, Ligne, Monogramme, Section, SqueletteLigne, T, Vide, virgule,
} from '@/components/ui';
import { reglerTop, ROLES, SELECT_AVIS_V3, statsParRole, type AvisV3 } from '@/lib/api';
import type { StatRole } from '@/lib/roles';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { lienNoteMoi, partager } from '@/lib/lien';
import { supabase } from '@/lib/supabase';
import { nomDe, type Fiche } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { CONTACT } from '@/lib/textes';

type MaFiche = Fiche & { dans_le_top?: boolean };
type Claim = { id: string; code: string; statut: 'en_attente' | 'valide' | 'rejete'; fiche: { id: string; nom: string | null; insta: string | null } | null };
type Bloque = { bloque_id: string; bloque: { pseudo: string } | null };
type AvisAvecFiche = AvisV3 & { fiche: Pick<Fiche, 'id' | 'nom' | 'insta'> | null };
const STATUT = { en_attente: 'En attente de vérification', valide: 'Validée', rejete: 'Refusée' };

export default function Moi() {
  const { session, profil, loading } = useSession();
  if (loading) return <Ecran plein titre="Moi"><Groupe>{[0, 1, 2].map((i) => <SqueletteLigne key={i} />)}</Groupe></Ecran>;
  if (!session) return <MoiSansCompte />;
  return <MoiConnecte uid={session.user.id} pseudo={profil?.pseudo ?? ''} admin={!!profil?.is_admin} />;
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
      <Bouton titre="Créer un compte" onPress={() => router.push('/connexion?mode=inscription')} />
      <Bouton titre="Se connecter" variante="secondaire" onPress={() => router.push('/connexion')} />
      <Section titre="À propos" />
      <Groupe>
        <Ligne titre="Charte de la communauté" onPress={() => router.push('/charte')} />
        <Ligne titre="Confidentialité et mentions légales" onPress={() => router.push('/legal')} />
        <Ligne titre="Conditions d'utilisation" onPress={() => router.push('/conditions')} />
        <Ligne titre="Nous écrire" detail={CONTACT} chevron={false} />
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
      supabase.from('avis').select(`${SELECT_AVIS_V3}, fiche:fiches(id, nom, insta)`).eq('author_id', uid).order('created_at', { ascending: false }),
      supabase.from('fiches').select('*, ville:villes(id, nom, region, pays)').eq('owner_id', uid).limit(1).maybeSingle(),
      supabase.from('claims').select('id, code, statut, fiche:fiches(id, nom, insta)').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('blocages').select('bloque_id, bloque:profiles!blocages_bloque_id_fkey(pseudo)'),
    ]);
    const e = a.error ?? f.error ?? c.error ?? b.error;
    if (e) setErreur(messageErreur(e));
    // Un avis sans rôle (ancienne relation hors rôle) n'est lu que par son auteur et l'admin : section à part.
    const lus = (a.data ?? []) as unknown as AvisAvecFiche[];
    setAvis(lus.filter((x) => x.role));
    setAnciens(lus.filter((x) => !x.role));
    const maFiche = f.data as MaFiche | null;
    setFiche(maFiche);
    setDansLeTop(maFiche?.dans_le_top ?? false);
    if (maFiche && !maFiche.dans_le_top) setQuestionTop(!(await AsyncStorage.getItem(`avise.question-top.${maFiche.id}`)));
    if (maFiche) {
      try { setStats(await statsParRole(maFiche.id)); } catch (x) { setErreur(messageErreur(x as Error)); }
    }
    setClaims((c.data as unknown as Claim[]) ?? []);
    setBloques((b.data as unknown as Bloque[]) ?? []);
  }, [uid]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  const basculerTop = async (oui: boolean) => {
    if (!fiche) return;
    haptique.choix();
    setDansLeTop(oui);
    try { await reglerTop(fiche.id, oui); } catch (e) { setDansLeTop(!oui); setErreur(messageErreur(e as Error)); }
  };
  const partagerLien = async () => {
    if (!fiche) return;
    const r = await partager('Coloc, vente, service : on a eu affaire ensemble ? Note-moi sur Avisé. Ça prend trente secondes.', lienNoteMoi(fiche.id));
    if (r === 'copie') setInfo('Lien copié. Colle-le dans ta bio ou en story.');
  };
  const supprimerAvis = async (id: string) => {
    // Sans droit de lecture, la base ne supprime rien et ne dit rien : on vérifie qu'une ligne est partie.
    const { data, error } = await supabase.from('avis').delete().eq('id', id).select('id');
    setPanneau(null);
    if (error) setErreur(messageErreur(error));
    else if (!data?.length) setErreur("Cet avis n'a pas pu être supprimé. Réessaie plus tard.");
    else { setInfo('Avis supprimé.'); charger(); }
  };
  const debloquer = async (id: string) => {
    const { error } = await supabase.from('blocages').delete().eq('bloque_id', id);
    if (error) setErreur(messageErreur(error)); else charger();
  };
  const deconnexion = async () => { await supabase.auth.signOut({ scope: 'local' }); router.replace('/'); };
  const supprimerCompte = async () => {
    const { error } = await supabase.rpc('supprimer_mon_compte');
    if (error) { setPanneau(null); return setErreur(messageErreur(error)); }
    await supabase.auth.signOut({ scope: 'local' });
    router.replace('/');
  };
  const enAttente = claims.filter((c) => c.statut !== 'valide');

  return (
    <Ecran plein titre={pseudo || 'Moi'} onRefresh={charger}
      droite={<Monogramme nom={pseudo || '?'} taille={48} />}>
      <Info texte={info} />
      <Erreur texte={erreur} />

      <Section titre="Ma fiche" />
      {avis === null ? <Groupe><SqueletteLigne /></Groupe> : fiche ? (
        <>
          <Groupe>
            <Ligne titre={nomDe(fiche)} onPress={() => router.push(`/fiche/${fiche.id}`)} gauche={<Monogramme nom={nomDe(fiche)} />}
              detail={stats.length ? stats.map((x) => `${ROLES[x.role]} ${virgule(x.moyenne)} ★, ${x.nb} avis`).join(' · ') : 'Pas encore de note'} />
            <Ligne titre="Lien « Note-moi »" detail="Partage-le pour recevoir des avis." gauche={<Icone nom="lien" couleur={C.accent} />} onPress={partagerLien} />
            <Ligne titre="Carte story" detail="Ta note en image, à partager en story." gauche={<Icone nom="partager" couleur={C.accent} />}
              onPress={() => router.push(`/story?fiche=${fiche.id}`)} />
            <Ligne titre="Apparaître dans le top" detail="Ton nom, ta ville, tes notes, tes qualités et ton meilleur avis du mois seront visibles par tout le monde, même sans compte."
              gauche={<Icone nom="trophee" couleur={C.accent} />}
              droite={<Switch value={dansLeTop} onValueChange={basculerTop} accessibilityLabel="Apparaître dans le top"
                trackColor={{ true: C.accent, false: C.haute }} thumbColor={C.texte} {...({ activeThumbColor: C.texte } as object)} />} />
          </Groupe>
          {questionTop && !dansLeTop && (
            <View style={{ padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
              <Text style={T.section}>Veux-tu apparaître dans le top du mois de ta ville ?</Text>
              <Text style={[T.doux, { color: C.texte }]}>Ton nom, ta ville, tes notes, tes qualités et ton meilleur avis du mois seront visibles par tout le monde, même sans compte. Tu peux changer d'avis à tout moment.</Text>
              <Bouton titre="Oui, m'y faire apparaître" onPress={() => { setQuestionTop(false); basculerTop(true); }} />
              <Bouton titre="Pas maintenant" variante="discret" onPress={() => {
                setQuestionTop(false); if (fiche) AsyncStorage.setItem(`avise.question-top.${fiche.id}`, 'non');
              }} />
            </View>
          )}
        </>
      ) : (
        <View style={{ padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
          <Text style={T.section}>Tu as peut-être déjà une fiche</Text>
          <Text style={[T.doux, { color: C.texte }]}>Cherche ton nom ou ton @, puis touche « C'est toi ? ». Tu pourras répondre aux avis et partager ton lien.</Text>
          <Bouton titre="Chercher ma fiche" variante="secondaire" onPress={() => router.navigate('/chercher')} />
        </View>
      )}
      {enAttente.length > 0 && (
        <Groupe>
          {enAttente.map((c) => (
            <Ligne key={c.id} titre={c.fiche ? `Demande pour ${nomDe(c.fiche)}` : 'Fiche supprimée'}
              detail={`${STATUT[c.statut]}. Code à mettre dans ta bio : ${c.code}`} chevron={false} />
          ))}
        </Groupe>
      )}

      <Section titre="Mes avis" action={avis && avis.length > 0 ? <Text style={T.mention}>{avis.length}</Text> : undefined} />
      {avis === null ? <Groupe><SqueletteLigne /><SqueletteLigne /></Groupe> : avis.length === 0 ? (
        <Vide icone="plus" titre="Tu n'as encore noté personne" texte="Un coloc, ton proprio, quelqu'un à qui tu as acheté ou vendu, un prestataire : ton avis aide les autres avant de signer, d'acheter ou d'engager."
          action="Noter quelqu'un" onAction={() => noter()} />
      ) : avis.map((a) => (
        <AvisCard key={a.id} avis={a} fiche={a.fiche} moi={uid} pied={
          <View style={{ flexDirection: 'row', gap: 20, marginBottom: -8 }}>
            <Action titre="Modifier" onPress={() => noter(a.fiche_id, a.role ?? undefined)} />
            <Action titre="Supprimer" couleur={C.doux} onPress={() => setPanneau({ type: 'supprimerAvis', id: a.id })} />
          </View>
        } />
      ))}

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
      <Groupe>
        {admin && <Ligne titre="Modération" detail="Contestations, signalements, récupérations et liens." gauche={<Icone nom="bouclier" couleur={C.accent} />} onPress={() => router.push('/admin')} />}
        <Ligne titre="Charte de la communauté" onPress={() => router.push('/charte')} />
        <Ligne titre="Confidentialité et mentions légales" onPress={() => router.push('/legal')} />
        <Ligne titre="Conditions d'utilisation" onPress={() => router.push('/conditions')} />
        <Ligne titre="Nous écrire" detail={CONTACT} chevron={false} />
        <Ligne titre="Se déconnecter" onPress={deconnexion} chevron={false} />
      </Groupe>
      <Groupe>
        <Ligne titre="Supprimer mon compte" danger onPress={() => setPanneau({ type: 'quitter' })} chevron={false} />
      </Groupe>

      <Feuille visible={panneau?.type === 'supprimerAvis'} onClose={() => setPanneau(null)} titre="Supprimer cet avis ?">
        <Text style={T.corps}>Il disparaît tout de suite de la fiche. Tu pourras en écrire un nouveau plus tard.</Text>
        <Bouton titre="Supprimer l'avis" variante="danger" onPress={() => panneau?.type === 'supprimerAvis' && supprimerAvis(panneau.id)} />
        <Bouton titre="Annuler" variante="discret" onPress={() => setPanneau(null)} />
      </Feuille>
      <Feuille visible={panneau?.type === 'quitter'} onClose={() => setPanneau(null)} titre="Supprimer ton compte ?">
        <Text style={T.corps}>Ton compte, tes avis et ta fiche seront supprimés pour de bon. Une fiche retirée avec son @Instagram ne peut plus être recréée avec ce @.</Text>
        <Bouton titre="Supprimer mon compte" variante="danger" onPress={supprimerCompte} />
        <Bouton titre="Annuler" variante="discret" onPress={() => setPanneau(null)} />
      </Feuille>
    </Ecran>
  );
}
