import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Etoiles } from '@/components/Etoiles';
import { Logo } from '@/components/Logo';
import { Bouton, BoutonIcone, C, F, Info, Squelette, T, Vide, virgule } from '@/components/ui';
import { useEchap } from '@/components/useEchap';
import { messageErreur } from '@/lib/erreurs';
import { QUALITES, qualitesDe, ROLES, statsParRole, type Qualite } from '@/lib/api';
import type { StatRole } from '@/lib/roles';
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
  const fermer = () => (router.canGoBack() ? router.back() : router.replace('/'));
  useEchap(fermer);
  if (!id || erreur) {
    return (
      <View style={{ flex: 1, backgroundColor: C.fond, paddingTop: top + 8, paddingHorizontal: 24 }}>
        <View style={{ alignItems: 'flex-start', marginLeft: -12 }}><BoutonIcone nom="fermer" label="Fermer" onPress={fermer} /></View>
        {id ? <Vide icone="alerte" titre="La carte n'a pas chargé" texte={erreur!} action="Réessayer" onAction={() => { setErreur(null); setEssai((n) => n + 1); }} />
          : <Vide icone="alerte" titre="Aucune fiche choisie" texte="Ouvre ta carte story depuis Moi." action="Aller à Moi" onAction={() => router.replace('/moi')} />}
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
        <View accessible accessibilityLabel={fiche ? `${nomDe(fiche)}, ${noteLisible ? `${ROLES[stats.role].toLowerCase()}, ${virgule(stats.moyenne)} sur 5, ${stats.nb} avis` : 'pas encore de note'}` : 'Chargement'}
          style={{ width: largeur, aspectRatio: 9 / 16, borderRadius: 28, backgroundColor: C.fond, borderWidth: 1, borderColor: C.bord, padding: largeur * 0.08, justifyContent: 'space-between' }}>
          <Logo taille={largeur * 0.075} />
          {fiche ? (
            <View style={{ gap: largeur * 0.04 }}>
              <Text style={{ fontFamily: F.demi, fontSize: largeur * 0.085, lineHeight: largeur * 0.1, color: C.texte, letterSpacing: -0.5 }} numberOfLines={2}>{nomDe(fiche)}</Text>
              {annee && <Text style={{ fontFamily: F.demi, fontSize: largeur * 0.06, color: C.accent }}>Mon année {annee}</Text>}
              {noteLisible ? (
                <>
                  <Text style={{ fontFamily: F.moyen, fontSize: largeur * 0.05, color: C.doux }}>Comme {ROLES[stats.role].toLowerCase()}</Text>
                  <Text style={{ fontFamily: F.demi, fontSize: largeur * 0.3, lineHeight: largeur * 0.32, color: C.accent, letterSpacing: -largeur * 0.012 }}>
                    {virgule(stats.moyenne)}
                  </Text>
                  <Etoiles valeur={stats.moyenne} taille={largeur * 0.09} />
                </>
              ) : (
                // Pas encore de note : la carte devient une invitation, pas un zéro.
                <>
                  <Text style={{ fontFamily: F.demi, fontSize: largeur * 0.185, lineHeight: largeur * 0.21, color: C.accent, letterSpacing: -largeur * 0.007 }}>Note-moi.</Text>
                  <Etoiles valeur={0} taille={largeur * 0.13} />
                </>
              )}
              <Text style={{ fontFamily: F.moyen, fontSize: largeur * 0.05, color: C.texte }}>
                {[noteLisible && `${stats.nb} avis`, ...qualites.map((q) => QUALITES[q].toLowerCase())].filter(Boolean).join(', ')
                  .replace(/^./, (c) => c.toUpperCase())}
              </Text>
            </View>
          ) : <View style={{ gap: 12 }}><Squelette h={largeur * 0.1} l="70%" /><Squelette h={largeur * 0.3} l="50%" /></View>}
          {/* Le lien se colle en sticker dans la story : sur la capture, seul ce qu'on peut taper à la main. */}
          <Text style={{ fontFamily: F.demi, fontSize: largeur * 0.05, color: C.texte }}>{fiche ? `Cherche ${fiche.insta ? `@${fiche.insta}` : nomDe(fiche)} sur Avisé` : 'Note-moi sur Avisé'}</Text>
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
