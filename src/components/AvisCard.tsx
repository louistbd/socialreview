import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { QUALITES, ROLES, utile, type AvisV3 } from '@/lib/api';
import { haptique } from '@/lib/haptique';
import { ilYa } from '@/lib/recherche';
import { nomDe, type Fiche } from '@/lib/types';
import { Avatar } from './Avatar';
import { Etoiles } from './Etoiles';
import { Icone } from './Icone';
import { BoutonIcone, C, F, Note, T, virgule } from './ui';

// « Publié demain à 14 h » : le délai de 24 h des avis à 2 ★ ou moins.
export function quandPublie(visibleLe: string, maintenant = new Date()) {
  const d = new Date(visibleLe);
  const heure = d.toLocaleTimeString('fr-CA', { hour: 'numeric', minute: '2-digit' }).replace(/\s?h\s?00$/, ' h');
  const demain = new Date(maintenant); demain.setDate(demain.getDate() + 1);
  const jour = d.toDateString() === maintenant.toDateString() ? "aujourd'hui" : d.toDateString() === demain.toDateString() ? 'demain'
    : d.toLocaleDateString('fr-CA', { weekday: 'long' });
  return `Publié ${jour} à ${heure}`;
}

// Un avis, comme une publication. Avec `fiche` (accueil, Moi), la personne notée est en tête et l'auteur signe au début du texte.
// Sans (sur la fiche elle-même), c'est l'auteur qui est en tête. `exemple` : un avis inventé (exemples.ts), marqué comme tel, qui ne mène nulle part.
export function AvisCard({ avis, fiche, ou, moi, onOptions, pied, exemple }: {
  avis: AvisV3; fiche?: Pick<Fiche, 'id' | 'nom' | 'insta'> | null; ou?: string | null; moi?: string | null; onOptions?: () => void; pied?: ReactNode; exemple?: boolean;
}) {
  const [vote, setVote] = useState({ oui: avis.mon_utile, nb: avis.nb_utiles });
  const enAttente = new Date(avis.visible_le) > new Date();
  const mien = !!moi && moi === avis.author_id;
  const auteur = avis.auteur?.pseudo ?? 'Compte supprimé';
  const quand = exemple ? null : ilYa(avis.created_at);
  // Pilotage : l'avis d'un compte de moins de 7 jours compte dans la moyenne, on le signale juste.
  const neuf = avis.compte_recent && !mien && 'nouveau compte';
  const nom = fiche ? nomDe(fiche) : auteur;
  const sous = [avis.role && ROLES[avis.role], ou, !fiche && quand, !fiche && neuf].filter(Boolean).join(', ');

  const voter = async () => {
    const oui = !vote.oui;
    haptique.leger();
    setVote((v) => ({ oui, nb: v.nb + (oui ? 1 : -1) }));
    try { await utile(avis.id, oui); } catch { haptique.erreur(); setVote((v) => ({ oui: !oui, nb: v.nb + (oui ? -1 : 1) })); }
  };

  const tete = (
    <>
      <Avatar nom={nom} taille={40} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={T.nom} numberOfLines={1}>{nom}</Text>
        {!!sous && <Text style={T.mention}>{sous}</Text>}
      </View>
    </>
  );
  const rangee = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, flex: 1, minWidth: 0 };
  return (
    <View style={{ gap: 10, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.bord }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {fiche && !exemple ? (
          <Pressable onPress={() => router.push(`/fiche/${fiche.id}`)} accessibilityRole="link" accessibilityLabel={`Voir la fiche de ${nom}`}
            style={({ pressed }) => [rangee, { minHeight: 44 }, pressed && { opacity: 0.6 }]}>{tete}</Pressable>
        ) : <View style={rangee}>{tete}</View>}
        {exemple && <Text style={[T.mention, { borderWidth: 1, borderColor: C.bord, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }]}>Exemple</Text>}
        {onOptions && <View style={{ marginRight: -10 }}><BoutonIcone nom="plusOptions" label={`Options de l'avis de ${avis.auteur?.pseudo ?? 'compte supprimé'}`} onPress={onOptions} /></View>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Etoiles valeur={avis.note} taille={20} />
        <Text aria-hidden style={T.nom}>{virgule(avis.note)}</Text>
      </View>
      {avis.masque && <Text style={T.mention}>Masqué : en attente de vérification par la modération.</Text>}
      {mien && enAttente && <Note>{`${quandPublie(avis.visible_le)}. Tu peux encore le modifier.`}</Note>}
      {(avis.texte || fiche) && (
        <Text style={T.corps}>
          {fiche && <Text style={{ fontFamily: F.demi }}>{auteur}{avis.texte ? ' ' : ''}</Text>}{avis.texte}
        </Text>
      )}
      {avis.qualites.length > 0 && <Text style={T.doux}>{avis.qualites.map((q) => QUALITES[q]).join(', ')}</Text>}
      {fiche && !exemple && <Text style={T.mention}>{[quand, neuf].filter(Boolean).join(', ')}</Text>}
      {avis.reponse && (
        <View style={{ marginLeft: 16, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: C.bord, gap: 2 }}>
          <Text style={T.nom}>Réponse de la personne</Text>
          <Text style={T.corps}>{avis.reponse.texte}</Text>
        </View>
      )}
      {moi !== undefined && (mien || !moi ? (
        vote.nb > 0 && <Text style={T.mention}>{vote.nb} {vote.nb > 1 ? 'personnes ont' : 'personne a'} trouvé cet avis utile</Text>
      ) : (
        <Pressable onPress={voter} accessibilityRole="button" accessibilityState={{ selected: vote.oui }} {...({ 'aria-pressed': vote.oui } as object)}
          accessibilityLabel={`Utile${vote.nb ? `, ${vote.nb}` : ''}`}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 44, minWidth: 72, marginVertical: -8 }, pressed && { opacity: 0.6 }]}>
          <Icone nom="utile" taille={22} couleur={C.texte} plein={vote.oui} />
          <Text style={vote.oui ? T.nom : T.label}>Utile{vote.nb ? ` ${vote.nb}` : ''}</Text>
        </Pressable>
      ))}
      {pied}
    </View>
  );
}
