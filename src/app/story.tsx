import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { Etoiles } from '@/components/Etoiles';
import { Logo } from '@/components/Logo';
import { Bouton, BoutonIcone, C, F, Info, Squelette, T, Vide, virgule } from '@/components/ui';
import { useEchap } from '@/components/useEchap';
import { messageErreur } from '@/lib/erreurs';
import { QUALITES, qualitesDe, ROLES, statsParRole, type Qualite } from '@/lib/api';
import { COMME_ROLE, type StatRole } from '@/lib/roles';
import { bilanDeLAnnee, type Bilan } from '@/lib/bilan';
import { lienNoteMoi, MESSAGE_NOTE_MOI, partager, suitePartage } from '@/lib/lien';
import { supabase } from '@/lib/supabase';
import { nomDe, type Fiche } from '@/lib/types';

// Carte story : « Coloc, 4,6 ★, 12 avis, propre, fiable » (le rôle le plus noté : pas de moyenne globale), au format 9:16, faite pour une capture d'écran.
// ponytail: capture d'écran manuelle ; une image générée demande react-native-view-shot + expo-sharing.
export default function Story() {
  const { fiche: id, annee: a } = useLocalSearchParams<{ fiche: string; annee?: string }>();
  // « Ton année » : la même carte, sur les avis reçus dans l'année.
  const annee = /^20\d\d$/.test(a ?? '') ? Number(a) : null;
  const [bilan, setBilan] = useState<Bilan | null>(null);
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [stats, setStats] = useState<StatRole | null>(null);
  // Guide de marque : avec moins de 3 avis, on n'affiche pas la note.
  const noteLisible = !!stats && stats.nb >= 3;
  const [qualitesDuRole, setQualites] = useState<Qualite[]>([]);
  const qualites = bilan?.qualites ?? qualitesDuRole;
  const [info, setInfo] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const [essai, setEssai] = useState(0);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      supabase.from('fiches').select('id, nom, insta, region').eq('id', id).maybeSingle(),
      annee
        ? bilanDeLAnnee(id, annee).then((b) => { setBilan(b); return b ? [{ role: b.role, moyenne: b.moyenne, nb: b.nbDansLeRole }] : []; }).catch((x: Error) => x)
        : statsParRole(id).catch((x: Error) => x),
    ]).then(async ([f, s]) => {
      // Une erreur de Supabase n'est pas toujours une Error.
      const e = f.error ?? (Array.isArray(s) ? null : s);
      if (e) setErreur(messageErreur(e));
      else if (!f.data) setErreur('Cette fiche est introuvable.');
      setFiche(f.data as unknown as Fiche | null);
      const premier = Array.isArray(s) ? s[0] ?? null : null;
      setStats(premier);
      if (premier && !annee) setQualites((await qualitesDe(id, premier.role).catch(() => [])).slice(0, 3).map((x) => x.qualite));
    });
  }, [id, annee, essai]);

  const lien = lienNoteMoi(id);
  const largeur = Math.min(width - 48, (height - top - bottom - 220) * 9 / 16, 380);
  // Des textes à la taille de la carte, toujours blancs sur noir.
  const mot = (part: number) => ({ fontFamily: F.normal, fontSize: largeur * part, lineHeight: largeur * part * 1.2, color: '#FFFFFF', textAlign: 'center' as const });
  const fermer = () => (router.canGoBack() ? router.back() : router.replace('/'));
  useEchap(fermer);
  if (!id || erreur) {
    return (
      <View style={{ flex: 1, backgroundColor: C.fond, paddingTop: top + 8, paddingHorizontal: 24 }}>
        <View style={{ alignItems: 'flex-start', marginLeft: -12 }}><BoutonIcone nom="fermer" label="Fermer" onPress={fermer} /></View>
        {id ? <Vide titre="La carte n'a pas chargé" texte={erreur!} action="Réessayer" onAction={() => { setErreur(null); setEssai((n) => n + 1); }} />
          : <Vide titre="Aucune fiche choisie" texte="Ouvre ta carte story depuis Moi." action="Aller à Moi" onAction={() => router.replace('/moi')} />}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.fond, paddingTop: top + 8, paddingBottom: bottom + 16, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 600, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12 }}>
        <BoutonIcone nom="fermer" label="Fermer" onPress={fermer} />
        <Text accessibilityRole="header" style={[T.label, { fontFamily: F.demi }]}>{annee ? `Ton année ${annee}` : 'Carte story'}</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View accessible accessibilityLabel={fiche ? `${nomDe(fiche)}, ${noteLisible ? `${virgule(stats.moyenne)} sur 5 ${COMME_ROLE[stats.role]}, ${stats.nb} avis` : 'pas encore de note'}` : 'Chargement'}
          style={{ width: largeur, aspectRatio: 9 / 16, backgroundColor: '#000000', borderRadius: 16, borderWidth: 1, borderColor: C.bord, padding: largeur * 0.08, justifyContent: 'space-between', alignItems: 'center', overflow: 'hidden' }}>
          <Logo taille={largeur * 0.075} couleur="#FFFFFF" />
          {fiche ? (
            <View style={{ alignItems: 'center', gap: largeur * 0.05 }}>
              <Avatar nom={nomDe(fiche)} taille={Math.round(largeur * 0.32)} />
              <Text style={[mot(0.075), { fontFamily: F.demi }]} numberOfLines={2}>{nomDe(fiche)}</Text>
              {noteLisible && (
                <View style={{ alignItems: 'center', gap: largeur * 0.02 }}>
                  <Text style={[mot(0.24), { fontFamily: F.demi }]}>{virgule(stats.moyenne)}</Text>
                  <Etoiles valeur={stats.moyenne} taille={largeur * 0.09} />
                  <Text style={mot(0.05)}>{ROLES[stats.role]}, {stats.nb} avis</Text>
                </View>
              )}
              {qualites.length > 0 && (
                <Text style={[mot(0.05), { color: '#C4C4C4' }]}>{qualites.map((q) => QUALITES[q].toLowerCase()).join(', ').replace(/^./, (c) => c.toUpperCase())}</Text>
              )}
            </View>
          ) : <Squelette h={largeur * 0.32} l={largeur * 0.32} rond={largeur * 0.16} />}
          {/* Le lien se colle en sticker dans la story : sur la capture, seul ce qu'on peut taper à la main. */}
          <View style={{ alignItems: 'center', gap: largeur * 0.015 }}>
            <Text style={[mot(0.06), { fontFamily: F.demi }]}>{annee ? `Mon année ${annee}` : noteLisible ? 'Et toi, tu me mets combien\u00a0?' : 'Tu me mets combien\u00a0?'}</Text>
            <Text style={[mot(0.045), { color: '#C4C4C4' }]}>{fiche ? `Cherche ${fiche.insta ? `@${fiche.insta}` : nomDe(fiche)} sur Avisé` : 'Avisé'}</Text>
          </View>
        </View>
      </View>

      <View style={{ width: '100%', maxWidth: 420, paddingHorizontal: 24, gap: 10 }}>
        <Info texte={info} />
        <Text style={[T.mention, { textAlign: 'center' }]}>Fais une capture d'écran de la carte, publie-la en story et ajoute ton lien.</Text>
        <Bouton titre="Partager mon lien" icone="partager" onPress={async () => {
          setInfo(suitePartage(await partager(MESSAGE_NOTE_MOI, lien), lien));
        }} />
      </View>
    </View>
  );
}
