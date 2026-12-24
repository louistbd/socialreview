import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Switch, Text } from 'react-native';
import { DonnerMonAvis } from '@/components/Essai';
import { Installer } from '@/components/Installer';
import { APropos } from '@/components/Liens';
import { Action, Bouton, C, Ecran, Erreur, Feuille, Groupe, Info, Ligne, Section, SqueletteLigne, T } from '@/components/ui';
import { mesDonnees, pasEncoreEnBase, reglerTop } from '@/lib/api';
import { garderBrouillon } from '@/lib/brouillon';
import { effacerVues } from '@/lib/vues';
import { messageErreur } from '@/lib/erreurs';
import { enregistrerFichier } from '@/lib/fichier';
import { haptique } from '@/lib/haptique';
import { lireMaFiche, type MaFiche } from '@/lib/maFiche';
import { supabase } from '@/lib/supabase';
import { CONTACT } from '@/lib/textes';
import { sansErreur, useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';

type Bloque = { bloque_id: string; bloque: { pseudo: string } | null };
const DONNEES_PAS_ENCORE = CONTACT.startsWith('[') ? "Le téléchargement n'est pas encore ouvert. Réessaie dans quelques jours."
  : `Le téléchargement n'est pas encore ouvert. Écris-nous à ${CONTACT} : on t'envoie tes données dans les 30 jours.`;

// Ouvert depuis Moi : tout ce qu'on règle une fois et qu'on oublie.
export default function Reglages() {
  const { session, profil, loading } = useSession();
  if (loading) return <Ecran titre="Réglages">{[0, 1, 2].map((i) => <SqueletteLigne key={i} />)}</Ecran>;
  if (!session) return <Redirect href="/moi" />;
  return <Contenu uid={session.user.id} admin={!!profil?.admin} />;
}

function Contenu({ uid, admin }: { uid: string; admin: boolean }) {
  const [fiche, setFiche] = useState<MaFiche | null>(null);
  const [bloques, setBloques] = useState<Bloque[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [suiteDonnees, setSuiteDonnees] = useState<string | null>(null);
  const [quitter, setQuitter] = useState(false);
  const donnees = useAction();
  const action = useAction();
  const dansLeTop = !!fiche?.dans_le_top;

  const charger = useCallback(async () => {
    const [f, b] = await Promise.all([lireMaFiche(uid), supabase.from('blocages').select('bloque_id, bloque:profiles!blocages_bloque_id_fkey(pseudo)')]);
    const e = f.error ?? b.error;
    if (e) return setErreur(messageErreur(e));
    setErreur(null);
    setFiche(f.data);
    setBloques((b.data as unknown as Bloque[]) ?? []);
  }, [uid]);
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  const basculerTop = async (oui: boolean) => {
    if (!fiche) return;
    haptique.choix();
    setFiche({ ...fiche, dans_le_top: oui });
    try { await reglerTop(fiche.id, oui); } catch (e) { setFiche({ ...fiche, dans_le_top: !oui }); setErreur(messageErreur(e as Error)); }
  };
  const debloquer = async (id: string) => {
    const { error } = await supabase.from('blocages').delete().eq('bloque_id', id);
    if (error) setErreur(messageErreur(error)); else charger();
  };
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
  // L'accueil d'abord : sinon cet écran, sans compte, renverrait vers Moi au passage.
  const sortir = async () => { garderBrouillon(null); effacerVues(uid); router.dismissTo('/'); await supabase.auth.signOut({ scope: 'local' }); };
  const supprimerCompte = async () => {
    if (await action.lancer(() => sansErreur(supabase.rpc('supprimer_mon_compte')))) { setQuitter(false); await sortir(); }
  };
  const fermer = () => { setQuitter(false); action.oublier(); };

  return (
    <Ecran titre="Réglages">
      <Erreur texte={erreur} />
      {fiche && (
        <Ligne titre="Apparaître dans le top et les suggestions"
          detail={<Text style={T.mention}>Ton nom, ta ville, tes notes, tes qualités et ton meilleur avis seront visibles par tout le monde, même sans compte.</Text>}
          droite={<Switch style={{ width: 56, height: 32 }} value={dansLeTop} onValueChange={basculerTop} accessibilityLabel="Apparaître dans le top et les suggestions"
            trackColor={{ true: C.ok, false: C.bordChamp }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} />} />
      )}
      <Groupe>
        {admin && <Ligne titre="Modération" onPress={() => router.push('/admin')} />}
        <Installer />
        <DonnerMonAvis ligne />
      </Groupe>
      <APropos />

      {bloques.length > 0 && (
        <>
          <Section titre="Comptes bloqués" />
          <Groupe>
            {bloques.map((b) => (
              <Ligne key={b.bloque_id} titre={b.bloque?.pseudo ?? 'Compte supprimé'} droite={<Action titre="Débloquer" onPress={() => debloquer(b.bloque_id)} />} />
            ))}
          </Groupe>
        </>
      )}

      <Section titre="Mon compte" />
      <Groupe>
        <Ligne titre="Télécharger mes données" detail={donnees.enCours ? 'Préparation…' : undefined} onPress={telecharger} chevron={false} />
        <Ligne titre="Se déconnecter" onPress={sortir} chevron={false} />
        <Ligne titre="Supprimer mon compte" danger onPress={() => setQuitter(true)} chevron={false} />
      </Groupe>
      <Erreur texte={donnees.erreur} />
      <Info texte={suiteDonnees} />

      <Feuille visible={quitter} onClose={fermer} titre="Supprimer ton compte ?">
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
