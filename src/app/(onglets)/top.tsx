import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { useOuvrirNoter } from '@/components/Barres';
import { PuceVille, useVilleAccueil } from '@/components/ChoixVille';
import { Etoiles } from '@/components/Etoiles';
import { Action, Bouton, C, Ecran, Erreur, Feuille, Onglets, SqueletteLigne, T, Vide, virgule } from '@/components/ui';
import { QUALITES, ROLES, topDuMois, type LigneTop } from '@/lib/api';
import { COMME_ROLE, estRole, ORDRE_ROLES } from '@/lib/roles';
import { messageErreur } from '@/lib/erreurs';
import { nomDe } from '@/lib/types';

export default function Top() {
  // Le top du mois suit l'heure de Montréal (la base) : à Paris, il ne change de mois qu'au matin du 1er.
  const maintenant = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' }));
  // Aujourd'hui compris. En jours de calendrier : le jour du changement d'heure n'a pas 24 h.
  const JOURS = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0).getDate() - maintenant.getDate() + 1;
  const noter = useOuvrirNoter();
  // Le rôle est dans l'adresse (/top?role=vendeur) : un lien peut y mener directement.
  const params = useLocalSearchParams<{ role?: string }>();
  const role = estRole(params.role) ? params.role : 'coloc';
  const [ville, choisirVille] = useVilleAccueil();
  const [top, setTop] = useState<LigneTop[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [regles, setRegles] = useState(false);

  const charger = useCallback(async () => {
    if (ville === undefined) return;
    try { setTop(await topDuMois(role, ville?.id)); setErreur(null); } catch (e) { setTop([]); setErreur(messageErreur(e as Error)); }
  }, [ville, role]);
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  return (
    <Ecran tete="Top du mois" droite={<PuceVille ville={ville} onChoix={(v) => { setTop(null); choisirVille(v); }} />} onRefresh={charger}>
      <View style={{ marginTop: -16 }}>
        <Onglets label="Rôle du top" choisi={role} onChoix={(r) => { setTop(null); router.setParams({ role: r }); }}
          choix={ORDRE_ROLES.map((r) => ({ cle: r, titre: ROLES[r] }))} />
      </View>
      <Erreur texte={erreur} />

      {top === null ? <View>{[0, 1, 2].map((i) => <SqueletteLigne key={i} />)}</View> : top.length > 0 ? (
        <View>{top.map((l) => <Rang key={l.fiche_id} l={l} />)}</View>
      ) : !erreur && (
        <Vide titre="Personne dans le top" texte={`Il ouvre dès que 3 personnes sont classées ${COMME_ROLE[role]}${ville ? ` à ${ville.nom}` : ''}.`}
          action="Noter quelqu'un" onAction={() => noter(undefined, role)} />
      )}

      {top && (
        <View style={top.length ? undefined : { alignItems: 'center' }}>
          <Text style={T.mention}>Remise à zéro dans {JOURS} {JOURS > 1 ? 'jours' : 'jour'}.</Text>
          <Action titre="Comment y entrer ?" onPress={() => setRegles(true)} />
        </View>
      )}
      <Feuille visible={regles} onClose={() => setRegles(false)} titre="Entrer dans le top"><Entrer onFini={() => setRegles(false)} /></Feuille>
    </Ecran>
  );
}

// Les trois conditions, dans l'ordre où on les remplit.
function Entrer({ onFini }: { onFini: () => void }) {
  const etapes: [string, string][] = [
    ['Récupère ta fiche', 'Cherche ton nom, puis touche «\u00a0C\'est toi\u00a0?\u00a0».'],
    ['Dis oui au top', 'Dans Réglages, active «\u00a0Apparaître dans le top\u00a0».'],
    ['Reçois 5 avis dans le mois', 'De 5 personnes, pour le même rôle. Les comptes de moins de 7 jours ne comptent pas.'],
  ];
  return (
    <>
      {etapes.map(([titre, detail], i) => (
        <View key={titre} style={{ flexDirection: 'row', gap: 12 }}>
          <Text style={[T.section, { width: 18 }]}>{i + 1}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={T.nom}>{titre}</Text>
            <Text style={T.doux}>{detail}</Text>
          </View>
        </View>
      ))}
      <Text style={T.doux}>Il n&apos;y a pas de classement des pires.</Text>
      <Bouton titre="Chercher ma fiche" onPress={() => { onFini(); router.navigate('/chercher?saisir=1'); }} />
    </>
  );
}

function Rang({ l }: { l: LigneTop }) {
  const nom = nomDe(l);
  return (
    <Pressable onPress={() => router.push(`/fiche/${l.fiche_id}`)} accessibilityRole="link"
      accessibilityLabel={`${l.rang}${l.rang === 1 ? 're' : 'e'} place : ${nom}, ${virgule(l.moyenne)} sur 5, ${l.nb} avis`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, marginHorizontal: -8, paddingVertical: 8, minHeight: 68, borderRadius: 8 },
        hovered && { backgroundColor: C.haute }, pressed && { opacity: 0.6 },
      ]}>
      <Text style={[T.section, { width: 24, textAlign: 'center' }]}>{l.rang}</Text>
      <View style={{ width: 54, alignItems: 'center' }}><Avatar nom={nom} taille={44} anneau={l.rang === 1} /></View>
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text style={T.nom} numberOfLines={1}>{nom}</Text>
        <Text style={T.mention} numberOfLines={1}>{l.qualites.length ? l.qualites.slice(0, 2).map((q) => QUALITES[q]).join(', ') : `${l.nb} avis`}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        <Text style={T.section}>{virgule(l.moyenne)}</Text>
        <Etoiles valeur={5} taille={16} seule />
      </View>
    </Pressable>
  );
}
