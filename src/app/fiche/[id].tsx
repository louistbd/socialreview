import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { AvisCard } from '@/components/AvisCard';
import { useOuvrirNoter } from '@/components/Barres';
import { Etoiles } from '@/components/Etoiles';
import { Icone } from '@/components/Icone';
import { Signaler } from '@/components/Signaler';
import { MOTIFS_CONTESTES } from '@/lib/motifs';
import {
  Bouton, BoutonIcone, C, Champ, Ecran, Erreur, Etiquette, F, Feuille, Groupe, Info, Ligne, Monogramme, Squelette,
  T, Vide, virgule,
  Puce,
} from '@/components/ui';
import {
  contester, MOTIFS_CONTESTATION, type MotifContestation, palmaresDe, QUALITES, qualitesDe, repartitionDe, ROLES, SELECT_AVIS_V3, statsParRole,
  type AvisV3, type Badge, type Qualite, type Role,
} from '@/lib/api';
import { PLURIEL_ROLE, type StatRole } from '@/lib/roles';
import { messageErreur } from '@/lib/erreurs';
import { normalizeInsta } from '@/lib/insta';
import { lienNoteMoi, lienSite, partager } from '@/lib/lien';
import { supabase } from '@/lib/supabase';
import { nomDe, type Fiche } from '@/lib/types';
import { useSession } from '@/lib/useSession';
import { lieu } from '@/lib/villes';
import { recupereesSeulement } from '@/lib/reglages';
import { CONTACT } from '@/lib/textes';

type Panneau =
  | { type: 'options'; avis: AvisV3 } | { type: 'signaler'; cible: { fiche_id: string } | { avis_id: string }; motif?: 'cest_moi' }
  | { type: 'repondre'; avis: AvisV3 } | { type: 'contester'; avis: AvisV3 } | { type: 'bloquer'; avis: AvisV3 }
  | { type: 'recuperer' } | { type: 'supprimer' } | { type: 'fiche' } | { type: 'confiance' };

const MOIS = (m: string) => new Date(`${m.slice(0, 7)}-15`).toLocaleDateString('fr-CA', { month: 'long', year: 'numeric' });
const rang = (n: number) => (n === 1 ? '1re place' : `${n}e place`);

export default function FichePage() {
  const { id, publie } = useLocalSearchParams<{ id: string; publie?: string }>();
  const { session, loading } = useSession();
  const noter = useOuvrirNoter();
  const [fiche, setFiche] = useState<Fiche | null | undefined>(undefined);
  // v4 : une note par rôle, jamais de moyenne globale (une note de coloc ne dit rien d'une vendeuse).
  const [stats, setStats] = useState<StatRole[]>([]);
  const [filtre, setFiltre] = useState<Role | null>(null);
  const [repartition, setRepartition] = useState<{ note: number; nb: number }[]>([]);
  const [avis, setAvis] = useState<AvisV3[]>([]);
  const [qualites, setQualites] = useState<{ qualite: Qualite; nb: number }[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [panneau, setPanneau] = useState<Panneau | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const uid = session?.user.id ?? null;

  const charger = useCallback(async () => {
    const [f, s, a, b] = await Promise.all([
      supabase.from('fiches').select('id, nom, insta, region, owner_id, ville:villes(id, nom, region, pays)').eq('id', id).maybeSingle(),
      statsParRole(id).catch(() => []),
      supabase.from('avis').select(`${SELECT_AVIS_V3}, reponse:reponses(texte)`).eq('fiche_id', id).order('created_at', { ascending: false }),
      palmaresDe(id).catch(() => []),
    ]);
    // Erreur réseau : on ne dit pas « n'existe pas » (un id invalide, lui, renvoie 22P02 = fiche introuvable).
    setErreur(f.error && f.error.code !== '22P02' ? messageErreur(f.error) : null);
    setFiche(f.error && f.error.code !== '22P02' ? undefined : (f.data as unknown as Fiche | null));
    setStats(s);
    // « Utile » fait remonter les meilleurs avis. Les avis à 2 ★ ou moins restent cachés 24 h, sauf pour leur auteur.
    const tous = ((a.data ?? []) as unknown as AvisV3[])
      // Un avis sans rôle n'est lu que par l'admin : pas sur la fiche (il reste à l'écran Admin).
      .filter((x) => x.role && (x.author_id === uid || new Date(x.visible_le) <= new Date()))
      .sort((x, y) => y.nb_utiles - x.nb_utiles || y.created_at.localeCompare(x.created_at));
    setAvis(tous);
    setBadges(b);
  }, [id, uid]);

  useFocusEffect(useCallback(() => { if (!loading) charger(); }, [charger, loading]));

  // Le rôle affiché : celui choisi, sinon le seul qui a des avis. Ses qualités et son histogramme suivent.
  const roleVu = filtre ?? (stats.length === 1 ? stats[0].role : null);
  useEffect(() => {
    if (!roleVu) return;
    let perime = false;
    Promise.all([qualitesDe(id, roleVu).catch(() => []), repartitionDe(id, roleVu).catch(() => [])]).then(([q, r]) => {
      if (perime) return;
      setQualites(q.slice(0, 3));
      setRepartition(r.map((x) => ({ note: Number(x.note), nb: x.nb })));
    });
    return () => { perime = true; };
  }, [id, roleVu, stats]);

  // Règle de visibilité : sans compte, seulement les fiches récupérées.
  // Plan B iOS : les fiches non récupérées sont cachées à tous, comme sans compte.
  if (!loading && (!session || recupereesSeulement) && (fiche === null || (fiche && !fiche.owner_id))) {
    return (
      <Ecran>
        <Stack.Screen options={{ title: '' }} />
        <Vide icone="bouclier" titre="Connecte-toi pour voir cette fiche"
          texte="La personne ne l'a pas récupérée : sa fiche n'est visible que des membres connectés."
          action="Se connecter" onAction={() => router.push('/connexion')} />
      </Ecran>
    );
  }
  if (fiche === undefined) {
    return (
      <Ecran>
        {erreur ? <Erreur texte={erreur} /> : (
          <View style={{ alignItems: 'center', gap: 14, paddingTop: 12 }} accessibilityLabel="Chargement de la fiche">
            <Squelette h={84} l={84} rond={42} /><Squelette h={28} l="55%" /><Squelette h={14} l="35%" />
            <Squelette h={110} rond={18} />
          </View>
        )}
      </Ecran>
    );
  }
  if (fiche === null) {
    return <Ecran><Vide icone="alerte" titre="Fiche introuvable" texte="Elle n'existe pas ou a été retirée."
      action="Chercher quelqu'un" onAction={() => router.navigate('/chercher')} /></Ecran>;
  }

  const proprietaire = !!uid && uid === fiche.owner_id;
  const nom = nomDe(fiche);
  const prenom = fiche.nom ? fiche.nom.split(' ')[0] : nom;
  const avisVus = roleVu ? avis.filter((a) => a.role === roleVu) : avis;
  const statVue = stats.find((x) => x.role === roleVu);
  const comme = roleVu ? ROLES[roleVu].toLowerCase() : null;
  const monAvis = roleVu ? avis.find((a) => a.author_id === uid && a.role === roleVu) : undefined;
  const badgesVus = roleVu ? badges.filter((b) => b.role === roleVu) : badges;
  const sousTitre = [fiche.nom && fiche.insta && `@${fiche.insta}`, lieu(fiche)].filter(Boolean).join(', ');
  const fermer = () => setPanneau(null);
  const finPublie = () => router.setParams({ publie: undefined });
  // L'invitation ne nomme jamais la personne qui vient d'être notée.
  const inviter = async () => {
    const r = await partager('Sur Avisé, on note ses colocs, son proprio et les gens avec qui on achète ou vend.', lienSite()!).catch(() => 'annule' as const);
    if (r === 'copie') setInfo('Lien copié.');
  };

  const supprimerFiche = async () => {
    const { error } = await supabase.rpc('supprimer_ma_fiche', { p_fiche_id: fiche.id });
    if (error) { fermer(); setErreur(messageErreur(error)); } else router.replace('/moi');
  };
  const bloquer = async (auteur: string) => {
    const { error } = await supabase.from('blocages').insert({ bloqueur_id: uid, bloque_id: auteur });
    fermer();
    if (error) setErreur(messageErreur(error)); else { setInfo('Compte bloqué. Tu ne verras plus ses avis.'); charger(); }
  };

  return (
    <Ecran onRefresh={charger}>
      <Stack.Screen options={{
        title: '', headerTitleStyle: { fontFamily: F.demi, fontSize: 17, color: C.texte },
        headerRight: () => (
          <BoutonIcone nom="plusOptions" label="Options de la fiche" couleur={C.texte} onPress={() => setPanneau({ type: 'fiche' })} />
        ),
      }} />

      <View style={{ alignItems: 'center', gap: 10, paddingTop: 4 }}>
        <Monogramme nom={nom} taille={84} />
        <Text accessibilityRole="header" style={[T.titre, { textAlign: 'center' }]}>{nom}</Text>
        {!!sousTitre && <Text style={[T.doux, { textAlign: 'center' }]}>{sousTitre}</Text>}
        {fiche.owner_id && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icone nom="coche" taille={16} couleur={C.ok} />
            <Text style={T.mention}>Fiche récupérée par la personne</Text>
          </View>
        )}
      </View>

      {stats.length >= 2 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel="Voir les avis d'un rôle"
          style={{ marginHorizontal: -4, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 4 }}>
          <Puce titre="Tous les rôles" seule choisie={!filtre} onPress={() => setFiltre(null)} />
          {stats.map((x) => <Puce key={x.role} titre={ROLES[x.role]} seule choisie={filtre === x.role} onPress={() => setFiltre(x.role)} />)}
        </ScrollView>
      )}

      <View style={{ backgroundColor: C.carte, borderRadius: 20, padding: 20, gap: 14, alignItems: 'center' }}>
        {stats.length === 0 ? (
          <Text style={[T.doux, { textAlign: 'center' }]}>
            Personne n'a encore donné d'avis sur {nom}. Tu as eu affaire à {prenom} comme coloc, proprio, vendeur(se) ou prestataire ?
          </Text>
        ) : !statVue ? (
          // Plusieurs rôles : une ligne par rôle, à toucher pour le détail.
          <View style={{ alignSelf: 'stretch' }}>
            {stats.map((x, i) => (
              <Pressable key={x.role} onPress={() => setFiltre(x.role)} accessibilityRole="button"
                accessibilityLabel={`${ROLES[x.role]} : ${virgule(x.moyenne)} sur 5, ${x.nb} avis. Voir le détail`}
                style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingVertical: 8 },
                  i > 0 && { borderTopWidth: 1, borderTopColor: C.bord }, pressed && { opacity: 0.7 }]}>
                <Text style={[T.label, { fontFamily: F.demi, flex: 1 }]}>{ROLES[x.role]}</Text>
                <Text style={[T.label, { fontFamily: F.demi, fontVariant: ['tabular-nums'] }]}>{virgule(x.moyenne)}</Text>
                <Etoiles valeur={x.moyenne} taille={13} />
                <Text style={[T.mention, { minWidth: 48, textAlign: 'right' }]}>{x.nb} avis</Text>
                <Icone nom="chevron" taille={16} couleur={C.faible} />
              </Pressable>
            ))}
          </View>
        ) : (
          <>
            <Text style={[T.label, { color: C.accent }]}>Comme {comme}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, alignSelf: 'stretch', justifyContent: 'center' }}>
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Text style={{ fontFamily: F.demi, fontSize: 52, lineHeight: 58, letterSpacing: -2, color: C.texte, fontVariant: ['tabular-nums'] }}>
                  {virgule(statVue.moyenne)}
                </Text>
                <Etoiles valeur={statVue.moyenne} taille={16} />
                <Text style={T.mention}>{statVue.nb} avis</Text>
              </View>
              {repartition.some((x) => x.nb > 0) && <Histogramme repartition={repartition} />}
            </View>
            {qualites.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }} accessibilityLabel={`Qualités les plus citées : ${qualites.map((q) => QUALITES[q.qualite]).join(', ')}`}>
                {qualites.map((q) => <Etiquette key={q.qualite}>{QUALITES[q.qualite]} {q.nb}</Etiquette>)}
              </View>
            )}
          </>
        )}
        {badgesVus.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {badgesVus.map((b) => <Etiquette key={`${b.mois}${b.ville}${b.role}`} icone="trophee">{rang(b.rang)}{b.role ? ` des ${PLURIEL_ROLE[b.role]}` : ''} {b.ville ? `à ${b.ville}` : 'dans le monde'}, {MOIS(b.mois)}</Etiquette>)}
          </View>
        )}
      </View>

      {/* La confiance se dit en une ligne discrète ; le détail est dans une feuille. */}
      <Pressable onPress={() => setPanneau({ type: 'confiance' })} accessibilityRole="button" accessibilityLabel="Comment ça marche : avis modérés et droit de réponse"
        hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, marginTop: -6 }}>
        <Icone nom="bouclier" taille={15} couleur={C.doux} />
        <Text style={[T.mention, { textDecorationLine: 'underline' }]}>Avis modérés, droit de réponse</Text>
      </Pressable>

      <Info texte={info} />
      <Erreur texte={erreur} />

      {!!publie && !!uid && (
        <View accessibilityLiveRegion="polite" style={{ padding: 20, borderRadius: 20, backgroundColor: C.accentFond, gap: 12 }}>
          <Text accessibilityRole="header" style={T.section}>{publie === 'attente' ? 'Ton avis est enregistré' : 'Merci, ton avis est publié'}</Text>
          <Text style={[T.doux, { color: C.texte }]}>
            {publie === 'attente' ? "Les autres le verront dans 24 h. D'ici là, tu peux encore le modifier." : 'Il aidera la prochaine personne. Tu as croisé quelqu\'un d\'autre ?'}
          </Text>
          <Bouton titre="Noter quelqu'un d'autre" onPress={() => { finPublie(); noter(); }} />
          {lienSite() && <Bouton titre="Inviter un ami" icone="partager" variante="secondaire" onPress={inviter} />}
          <Bouton titre="Fermer" variante="discret" onPress={finPublie} />
        </View>
      )}

      {proprietaire ? (
        <Bouton titre="Partager ma fiche" icone="partager" variante="secondaire" onPress={() => router.navigate('/moi')} />
      ) : (
        <Bouton titre={monAvis ? `Modifier mon avis de ${comme}` : comme ? `Noter ${prenom} comme ${comme}` : `Noter ${prenom}`}
          onPress={() => noter(fiche.id, roleVu ?? undefined)} />
      )}

      {!fiche.owner_id && (
        <Groupe>
          <Ligne titre="Fiche créée par un membre" detail="C'est toi ? Récupère-la ou demande son retrait."
            gauche={<Icone nom="bouclier" couleur={C.accent} />} onPress={() => (session ? setPanneau({ type: 'recuperer' }) : router.push('/connexion'))} />
        </Groupe>
      )}

      {avisVus.length > 0 && (
        <View>
          <Text accessibilityRole="header" style={[T.section, { marginTop: 16, marginBottom: 4 }]}>{comme ? `Avis comme ${comme}` : 'Avis'}</Text>
          {avisVus.map((a) => (
            <AvisCard key={a.id} plat avis={a} moi={uid} onOptions={session ? () => setPanneau({ type: 'options', avis: a }) : undefined} />
          ))}
        </View>
      )}

      {proprietaire && (
        <View style={{ marginTop: 24 }}>
          <Bouton titre="Supprimer ma fiche" variante="danger" onPress={() => setPanneau({ type: 'supprimer' })} />
        </View>
      )}

      {/* ——— Feuilles ——— */}
      <Feuille visible={panneau?.type === 'options'} onClose={fermer} titre="Cet avis">
        {panneau?.type === 'options' && (
          <Groupe>
            {proprietaire && <Ligne titre={panneau.avis.reponse ? 'Modifier ma réponse' : 'Répondre'} gauche={<Icone nom="repondre" />} onPress={() => setPanneau({ type: 'repondre', avis: panneau.avis })} />}
            {proprietaire && <Ligne titre="Contester cet avis" detail="Demander une vérification à la modération." gauche={<Icone nom="balance" />} onPress={() => setPanneau({ type: 'contester', avis: panneau.avis })} />}
            {panneau.avis.author_id === uid && <Ligne titre="Modifier mon avis" gauche={<Icone nom="repondre" />} onPress={() => { fermer(); noter(fiche.id, panneau.avis.role ?? undefined); }} />}
            {panneau.avis.author_id !== uid && <Ligne titre="Signaler" gauche={<Icone nom="drapeau" />} onPress={() => setPanneau({ type: 'signaler', cible: { avis_id: panneau.avis.id } })} />}
            {panneau.avis.author_id !== uid && <Ligne titre={`Bloquer ${panneau.avis.auteur?.pseudo ?? 'ce compte'}`} gauche={<Icone nom="bloquer" />} onPress={() => setPanneau({ type: 'bloquer', avis: panneau.avis })} />}
          </Groupe>
        )}
      </Feuille>

      <Feuille visible={panneau?.type === 'fiche'} onClose={fermer} titre={nom}>
        <Groupe>
          {(proprietaire || fiche.owner_id) && <Ligne titre="Partager la fiche" gauche={<Icone nom="partager" />}
            onPress={() => { fermer(); partager(`La fiche de ${nom} sur Avisé`, lienNoteMoi(fiche.id)); }} />}
          {!proprietaire && session && <Ligne titre="Signaler cette fiche" detail="Fausse fiche, mineur, harcèlement…" gauche={<Icone nom="drapeau" />}
            onPress={() => setPanneau({ type: 'signaler', cible: { fiche_id: fiche.id } })} />}
          {!session && <Ligne titre="Se connecter pour signaler" gauche={<Icone nom="drapeau" />} onPress={() => { fermer(); router.push('/connexion'); }} />}
          <Ligne titre="Comment ça marche" gauche={<Icone nom="bouclier" />} onPress={() => setPanneau({ type: 'confiance' })} />
        </Groupe>
      </Feuille>

      <Feuille visible={panneau?.type === 'confiance'} onClose={fermer} titre="Comment ça marche">
        <Text style={T.corps}>Sur Avisé, on note quelqu'un dans un rôle : coloc, proprio, vendeur(se), acheteur(se), prestataire ou coéquipier(ère). Chaque rôle a sa propre note.</Text>
        <Text style={T.corps}>Chaque avis est signé d'un pseudo et ne parle que du comportement dans ce rôle, jamais de la vie privée.</Text>
        <Text style={T.corps}>Un avis à 2 étoiles ou moins attend 24 h avant d'être publié. Un avis d'un compte de moins de 7 jours porte la mention « Nouveau compte ».</Text>
        <Text style={T.corps}>La personne peut récupérer sa fiche, répondre à chaque avis, en contester un ou faire retirer sa fiche. Tout le monde peut signaler : la modération relit selon la charte.</Text>
        <Bouton titre="Lire la charte" variante="secondaire" onPress={() => { fermer(); router.push('/charte'); }} />
      </Feuille>

      <Feuille visible={panneau?.type === 'signaler'} onClose={fermer} titre="Signaler">
        {panneau?.type === 'signaler' && <Signaler cible={panneau.cible} motif={panneau.motif} onFini={fermer} />}
      </Feuille>

      <Feuille visible={panneau?.type === 'bloquer'} onClose={fermer} titre="Bloquer ce compte ?">
        {panneau?.type === 'bloquer' && (
          <>
            <Text style={T.corps}>Tu ne verras plus les avis de {panneau.avis.auteur?.pseudo ?? 'ce compte'}, et ce compte ne pourra plus noter ta fiche. Tu peux le débloquer depuis Moi.
              {proprietaire && ' Ses avis déjà publiés sur ta fiche restent visibles pour les autres. Pour en faire retirer un, conteste-le.'}</Text>
            <Bouton titre="Bloquer" variante="danger" onPress={() => bloquer(panneau.avis.author_id)} />
            <Bouton titre="Annuler" variante="discret" onPress={fermer} />
          </>
        )}
      </Feuille>

      <Feuille visible={panneau?.type === 'repondre'} onClose={fermer} titre="Ta réponse">
        {panneau?.type === 'repondre' && <Repondre avis={panneau.avis} onFait={() => { fermer(); setInfo('Réponse publiée.'); charger(); }} />}
      </Feuille>

      <Feuille visible={panneau?.type === 'contester'} onClose={fermer} titre="Contester cet avis">
        {panneau?.type === 'contester' && <Contester avis={panneau.avis} onFait={() => { fermer(); setInfo('Demande envoyée. La modération la traite en priorité ; l’avis reste visible en attendant.'); }} />}
      </Feuille>

      <Feuille visible={panneau?.type === 'recuperer'} onClose={fermer} titre="Récupérer ta fiche">
        {panneau?.type === 'recuperer' && (
          <Recuperer fiche={fiche} onRetrait={() => setPanneau({ type: 'signaler', cible: { fiche_id: fiche.id }, motif: 'cest_moi' })} />
        )}
      </Feuille>

      <Feuille visible={panneau?.type === 'supprimer'} onClose={fermer} titre="Supprimer ta fiche ?">
        <Text style={T.corps}>Ta fiche et tous ses avis seront supprimés. Une fiche retirée avec son @Instagram ne peut plus être recréée avec ce @. C'est définitif.</Text>
        <Bouton titre="Supprimer ma fiche" variante="danger" onPress={supprimerFiche} />
        <Bouton titre="Annuler" variante="discret" onPress={fermer} />
      </Feuille>
    </Ecran>
  );
}

// Répartition des notes, de ½ à 5 étoiles, comme Letterboxd : la forme compte plus que les chiffres.
function Histogramme({ repartition }: { repartition: { note: number; nb: number }[] }) {
  const max = Math.max(...repartition.map((x) => x.nb), 1);
  return (
    <View accessibilityLabel={`Répartition des notes : ${repartition.filter((x) => x.nb).map((x) => `${virgule(x.note)} étoiles, ${x.nb}`).join(' ; ')}`}
      style={{ flex: 1, maxWidth: 200, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 64 }}>
        {repartition.map((x) => (
          <View key={x.note} style={{ flex: 1, height: Math.max(3, (x.nb / max) * 64), borderRadius: 2, backgroundColor: x.nb ? C.accent : C.haute }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={T.mention}>½</Text>
        <Text style={T.mention}>5 ★</Text>
      </View>
    </View>
  );
}

function Repondre({ avis, onFait }: { avis: AvisV3; onFait: () => void }) {
  const [texte, setTexte] = useState(avis.reponse?.texte ?? '');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const envoyer = async () => {
    setEnvoi(true);
    const { error } = await supabase.from('reponses').upsert({ avis_id: avis.id, texte: texte.trim() });
    setEnvoi(false);
    if (error) setErreur(messageErreur(error)); else onFait();
  };
  return (
    <>
      <Text style={T.doux}>Ta réponse s'affiche sous l'avis de {avis.auteur?.pseudo ?? 'cette personne'}. Reste calme et factuel : elle sera lue par tout le monde.</Text>
      <Champ label="Réponse" value={texte} onChangeText={setTexte} max={1000} multiline />
      <Erreur texte={erreur} />
      <Bouton titre="Publier la réponse" onPress={envoyer} desactive={!texte.trim()} chargement={envoi} />
    </>
  );
}

function Contester({ avis, onFait }: { avis: AvisV3; onFait: () => void }) {
  const [motif, setMotif] = useState<MotifContestation | null>(null);
  const [raison, setRaison] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const envoyer = async () => {
    setEnvoi(true);
    try { await contester(avis.id, motif!, raison.trim() || undefined); onFait(); } catch (e) { setErreur(messageErreur(e as Error)); }
    setEnvoi(false);
  };
  return (
    <>
      <Text style={T.doux}>La modération relit l'avis en priorité. Il reste visible pendant la vérification, puis il est gardé ou supprimé selon la charte. S'il révèle une info privée, menace ou accuse d'un crime, il est retiré dès que la modération le lit.</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Motif" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(Object.keys(MOTIFS_CONTESTATION) as MotifContestation[]).map((m) => (
          <Puce key={m} titre={MOTIFS_CONTESTES[m]} choisie={motif === m} onPress={() => setMotif(m)} seule />
        ))}
      </View>
      {motif && (
        <Champ label="Précise" optionnel={motif !== 'autre'} value={raison} onChangeText={setRaison} max={500} multiline
          aide={motif === 'prive' ? "Dis quelle info est privée ou hors du rôle. L'avis passe en tête de la file." : 'Ce qui aidera la modération à trancher.'} />
      )}
      <Erreur texte={erreur} />
      <Bouton titre="Envoyer la demande" onPress={envoyer} chargement={envoi}
        desactive={!motif || (motif === 'autre' && raison.trim().length < 5)} />
    </>
  );
}

// La preuve se fait par un code à mettre dans la bio Instagram.
function Recuperer({ fiche, onRetrait }: { fiche: Fiche; onRetrait: () => void }) {
  const [insta, setInsta] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const instaNorm = fiche.insta ?? normalizeInsta(insta);
  const demander = async () => {
    setEnvoi(true); setErreur(null);
    const { data, error } = await supabase.rpc('demander_claim', { p_fiche_id: fiche.id, p_insta: fiche.insta ? null : instaNorm });
    setEnvoi(false);
    if (error) setErreur(messageErreur(error)); else setCode(data);
  };
  if (code) {
    return (
      <>
        <Text style={T.corps}>Mets ce code dans la bio de @{instaNorm}, puis attends notre vérification. Tu pourras l'enlever ensuite.</Text>
        <View style={{ alignItems: 'center', padding: 20, borderRadius: 16, backgroundColor: C.accentFond }}>
          <Text selectable accessibilityLabel={`Ton code : ${code.split('').join(' ')}`}
            style={{ fontFamily: F.demi, fontSize: 32, letterSpacing: 4, color: C.accent }}>{code}</Text>
        </View>
        <Text style={T.mention}>Tu retrouves ce code et l'état de ta demande dans Moi.</Text>
      </>
    );
  }
  return (
    <>
      <Text style={T.corps}>
        {fiche.insta
          ? `On te donne un code à mettre dans la bio de @${fiche.insta}. C'est la preuve que ce compte est le tien.`
          : "Cette fiche n'a pas d'Instagram. Donne le tien : tu y mettras un code pour prouver que c'est toi, et ta fiche y sera reliée."}
      </Text>
      <Text style={T.mention} selectable>
        Pas d'Instagram ? Écris à {CONTACT} depuis l'adresse de ton choix.
      </Text>
      {!fiche.insta && (
        <Champ label="Ton Instagram" prefixe="@" value={insta} onChangeText={(v) => setInsta(v.replace(/^@+/, ''))}
          autoCapitalize="none" autoCorrect={false} spellCheck={false} valide={!!instaNorm}
          erreur={insta.trim() && !instaNorm ? 'Lettres, chiffres, points et _ seulement (30 au maximum).' : null} />
      )}
      <Erreur texte={erreur} />
      <Bouton titre="Recevoir mon code" onPress={demander} desactive={!instaNorm} chargement={envoi} />
      <Bouton titre="Demander son retrait" variante="secondaire" onPress={onRetrait} />
    </>
  );
}
