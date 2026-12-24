import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { DemanderAvis } from '@/components/DemanderAvis';
import { Installer } from '@/components/Installer';
import { APropos } from '@/components/Liens';
import { Colonnes, Profil, type Colonne } from '@/components/Profil';
import { Action, Bouton, BoutonIcone, C, DeuxBoutons, Ecran, Erreur, F, Feuille, Info, Ligne, Note, Section, SqueletteLigne, T, Vide, virgule } from '@/components/ui';
import { reglerTop, SELECT_AVIS_V3, statsParRole, type AvisV3 } from '@/lib/api';
import { anneeDuBilan, MIN_BILAN, nbAvisDeLAnnee } from '@/lib/bilan';
import { messageErreur } from '@/lib/erreurs';
import { haptique } from '@/lib/haptique';
import { lienNoteMoi, MESSAGE_NOTE_MOI, partager, suitePartage } from '@/lib/lien';
import { lireMaFiche, type MaFiche } from '@/lib/maFiche';
import { VERSION_ESSAI } from '@/lib/reglages';
import { COMME_ROLE, type StatRole } from '@/lib/roles';
import { AVIS_STOCKAGE, stockage } from '@/lib/stockage';
import { supabase } from '@/lib/supabase';
import { nomDe, type Fiche } from '@/lib/types';
import { useAction } from '@/lib/useAction';
import { useSession } from '@/lib/useSession';
import { derniereVisite } from '@/lib/visites';

type Claim = { id: string; code: string; statut: 'en_attente' | 'valide' | 'rejete'; fiche: { id: string; nom: string | null; insta: string | null } | null };
type AvisAvecFiche = AvisV3 & { fiche: Pick<Fiche, 'id' | 'nom' | 'insta'> | null };

// Mon profil : ma fiche, puis les avis que j'ai donnés. Tout le reste est dans Réglages (src/app/reglages.tsx).
export default function Moi() {
  const { session, profil, loading } = useSession();
  if (loading) return <Ecran tete="Moi">{[0, 1, 2].map((i) => <SqueletteLigne key={i} />)}</Ecran>;
  if (!session) return <MoiSansCompte />;
  return <MoiConnecte uid={session.user.id} pseudo={profil?.pseudo ?? ''} />;
}

const SansStockage = () => (AVIS_STOCKAGE ? <Note>{AVIS_STOCKAGE}</Note> : null);

function MoiSansCompte() {
  return (
    <Ecran tete="Moi">
      <SansStockage />
      <View style={{ gap: 12, paddingVertical: 8 }}>
        <Text style={T.corps}>Avec un compte, tu notes, tu vois toutes les fiches et tu récupères la tienne.</Text>
        <DeuxBoutons>
          <Bouton titre="Créer un compte" onPress={() => router.push('/connexion?mode=inscription')} />
          <Bouton titre="Se connecter" variante="secondaire" onPress={() => router.push('/connexion')} />
        </DeuxBoutons>
      </View>
      <View>
        <Installer />
        <APropos retrait />
      </View>
    </Ecran>
  );
}

function MoiConnecte({ uid, pseudo }: { uid: string; pseudo: string }) {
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
  const action = useAction();
  const [claims, setClaims] = useState<Claim[]>([]);
  // Question explicite du top (Loi 25 : désactivé par défaut) ; « Pas maintenant » est retenu sur l'appareil.
  const [questionTop, setQuestionTop] = useState(false);
  const [aSupprimer, setASupprimer] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const [a, f, c] = await Promise.all([
      supabase.from('avis').select(`${SELECT_AVIS_V3}, reponse:reponses(texte), fiche:fiches(id, nom, insta)`).eq('author_id', uid).order('created_at', { ascending: false }),
      lireMaFiche(uid),
      supabase.from('claims').select('id, code, statut, fiche:fiches(id, nom, insta)').eq('user_id', uid).order('created_at', { ascending: false }),
    ]);
    const e = a.error ?? f.error ?? c.error;
    // La base n'a pas répondu : on garde ce qui est affiché, sans dire « tu n'as noté personne ».
    if (e) return setErreur(messageErreur(e));
    setErreur(null);
    // Un avis sans rôle (ancienne relation hors rôle) n'est lu que par son auteur et l'admin : section à part.
    const lus = (a.data ?? []) as unknown as AvisAvecFiche[];
    setAvis(lus.filter((x) => x.role));
    setAnciens(lus.filter((x) => !x.role));
    const maFiche = f.data;
    setFiche(maFiche);
    setQuestionTop(!!maFiche && !maFiche.dans_le_top && !(await stockage.getItem(`avise.question-top.${maFiche.id}`)));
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
  }, [uid]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  const entrerDansLeTop = async () => {
    if (!fiche) return;
    haptique.choix();
    try { await reglerTop(fiche.id, true); setQuestionTop(false); setInfo('C\'est fait. Tu peux changer d\'avis dans Réglages.'); } catch (e) { setErreur(messageErreur(e as Error)); }
  };
  const partagerLien = async () => {
    if (!fiche) return;
    const url = lienNoteMoi(fiche.id);
    setInfo(suitePartage(await partager(MESSAGE_NOTE_MOI, url), url, VERSION_ESSAI ? 'Lien copié. Envoie-le à un autre testeur.' : 'Lien copié. Colle-le dans ta bio, en story ou dans un message.'));
  };
  const fermer = () => { setASupprimer(null); action.oublier(); };
  const supprimerAvis = async (id: string) => {
    const fait = await action.lancer(async () => {
      // Sans droit de lecture, la base ne supprime rien et ne dit rien : on vérifie qu'une ligne est partie.
      const { data, error } = await supabase.from('avis').delete().eq('id', id).select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('introuvable');
    });
    if (fait) { fermer(); setInfo('Avis supprimé.'); charger(); }
  };
  const demandes = claims.filter((c) => c.statut === 'en_attente' || (c.statut === 'rejete' && !fiche));
  const echec = avis === null && !!erreur;
  const nbUtiles = (avis ?? []).reduce((n, a) => n + a.nb_utiles, 0);
  const nbAvis = avis?.length ?? 0;
  const colonnes: Colonne[] = [
    { cle: 'donnes', haut: String(nbAvis), bas: nbAvis > 1 ? 'avis donnés' : 'avis donné', label: `${nbAvis} avis ${nbAvis > 1 ? 'donnés' : 'donné'}` },
    { cle: 'utiles', haut: String(nbUtiles), bas: 'fois utile', label: `Tes avis ont été trouvés utiles ${nbUtiles} fois` },
  ];

  return (
    <Ecran tete="Moi" onRefresh={charger} droite={<View style={{ marginRight: -10 }}><BoutonIcone nom="menu" taille={26} label="Réglages" onPress={() => router.push('/reglages')} /></View>}>
      <SansStockage />
      {echec ? <Vide titre="Ça n'a pas chargé" texte={erreur!} action="Réessayer" onAction={() => { setErreur(null); charger(); }} /> : (
        <>
          <Profil nom={pseudo || 'Moi'} />
          {avis && <Colonnes colonnes={colonnes} />}
          <Info texte={info} />
          <Erreur texte={erreur} />

          <Section titre="Ma fiche" premiere />
          {avis === null ? <SqueletteLigne /> : fiche ? (
            <View style={{ gap: 12, marginTop: -8 }}>
              <Ligne gros titre={nomDe(fiche)} onPress={() => router.push(`/fiche/${fiche.id}`)}
                detail={stats.length ? stats.map((x) => `${virgule(x.moyenne)} ${COMME_ROLE[x.role]}, ${x.nb} avis`).join('\n') : 'Pas encore de note'} />
              {nbNouveaux > 0 && (
                <Note>
                  <Text accessibilityLiveRegion="polite" style={T.corps}>{nbNouveaux === 1 ? "Quelqu'un t'a noté depuis ta dernière visite." : `${nbNouveaux} personnes t'ont noté depuis ta dernière visite.`}</Text>
                  <Bouton petit titre={nbNouveaux === 1 ? 'Lire son avis' : 'Lire leurs avis'} onPress={() => router.push(`/fiche/${fiche.id}`)} />
                </Note>
              )}
              <DeuxBoutons>
                <Bouton petit titre="Demander un avis" variante="secondaire" onPress={partagerLien} />
                <Bouton petit titre="Carte story" variante="secondaire" onPress={() => router.push(`/story?fiche=${fiche.id}`)} />
              </DeuxBoutons>
              {bilan && bilan.nb >= MIN_BILAN && (
                <Ligne titre={`Ton année ${bilan.annee}`} detail={`${bilan.nb} avis reçus`} onPress={() => router.push(`/story?fiche=${fiche.id}&annee=${bilan.annee}`)} />
              )}
              {questionTop && (
                <Note>
                  <Text style={T.nom}>On te montre dans le top et les suggestions ?</Text>
                  <Text style={T.doux}>Ton nom, ta ville, tes notes, tes qualités et ton meilleur avis seront visibles par tout le monde, même sans compte.</Text>
                  <DeuxBoutons>
                    <Bouton petit titre="Oui" label="Oui, mets-moi dans le top" onPress={entrerDansLeTop} />
                    <Bouton petit titre="Pas maintenant" variante="discret" onPress={() => { setQuestionTop(false); stockage.setItem(`avise.question-top.${fiche.id}`, 'non'); }} />
                  </DeuxBoutons>
                </Note>
              )}
            </View>
          ) : (
            <View style={{ gap: 12, marginTop: -8 }}>
              <Text style={T.doux}>Quelqu&apos;un t&apos;a peut-être déjà noté. Cherche ton nom, puis touche «&nbsp;C&apos;est toi&nbsp;?&nbsp;».</Text>
              <DeuxBoutons>
                <Bouton petit titre="Chercher ma fiche" variante="secondaire" onPress={() => router.navigate('/chercher?saisir=1')} />
                <Bouton petit titre="Demander un avis" variante="secondaire" onPress={() => setDemande(true)} />
              </DeuxBoutons>
              <DemanderAvis visible={demande} onClose={() => setDemande(false)} />
            </View>
          )}
          {demandes.map((c) => (
            <Ligne key={c.id} titre={c.fiche ? `Demande pour ${nomDe(c.fiche)}` : 'Fiche supprimée'}
              detail={c.statut === 'rejete' ? <Text style={T.mention}>Refusée : le code n&apos;a pas été trouvé dans la bio. Tu peux refaire une demande depuis la fiche.</Text>
                : <Text style={T.mention}>En attente. Code à mettre dans ta bio : <Text selectable style={{ color: C.texte, fontFamily: F.demi }}>{c.code}</Text></Text>} />
          ))}

          <View>
            <Section titre="Mes avis" />
            {avis === null ? <><SqueletteLigne /><SqueletteLigne /></> : avis.length === 0 ? (
              <Vide titre="Tu n'as encore noté personne" texte="Ton dernier coloc, par exemple. Ça prend trente secondes." action="Noter quelqu'un" onAction={() => noter()} />
            ) : avis.map((a) => (
              <AvisCard key={a.id} avis={a} fiche={a.fiche} moi={uid} pied={
                <View style={{ flexDirection: 'row', gap: 20, marginVertical: -8 }}>
                  <Action titre="Modifier" onPress={() => noter(a.fiche_id, a.role ?? undefined)} />
                  <Action titre="Supprimer" onPress={() => setASupprimer(a.id)} />
                </View>
              } />
            ))}
          </View>

          {anciens.length > 0 && (
            <View>
              <Section titre="Anciens avis masqués" />
              <Text style={T.doux}>Ils ne sont visibles que par toi et la modération, en attendant une décision. Tu peux les supprimer quand tu veux.</Text>
              {anciens.map((a) => (
                <AvisCard key={a.id} avis={a} fiche={a.fiche} moi={uid} pied={<View style={{ marginVertical: -8 }}><Action titre="Supprimer" onPress={() => setASupprimer(a.id)} /></View>} />
              ))}
            </View>
          )}
        </>
      )}

      <Feuille visible={!!aSupprimer} onClose={fermer} titre="Supprimer cet avis ?">
        <Text style={T.corps}>Il disparaît tout de suite de la fiche. Tu pourras en écrire un nouveau plus tard.</Text>
        <Erreur texte={action.erreur} />
        <Bouton titre="Supprimer l'avis" variante="danger" chargement={action.enCours} onPress={() => aSupprimer && supprimerAvis(aSupprimer)} />
        <Bouton titre="Annuler" variante="discret" onPress={fermer} />
      </Feuille>
    </Ecran>
  );
}
