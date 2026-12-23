import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { QUALITES, ROLES, utile, type AvisV3 } from '@/lib/api';
import { COMME_ROLE } from '@/lib/roles';
import { haptique } from '@/lib/haptique';
import { ilYa } from '@/lib/recherche';
import { nomDe, type Fiche } from '@/lib/types';
import { Etoiles } from './Etoiles';
import { Icone } from './Icone';
import { BoutonIcone, C, Carte, F, Note, T } from './ui';
import { Portrait, Trombine } from './Visage';

// « Publié demain à 14 h » : le délai de 24 h des avis à 2 ★ ou moins.
export function quandPublie(visibleLe: string, maintenant = new Date()) {
  const d = new Date(visibleLe);
  const heure = d.toLocaleTimeString('fr-CA', { hour: 'numeric', minute: '2-digit' }).replace(/\s?h\s?00$/, ' h');
  const demain = new Date(maintenant); demain.setDate(demain.getDate() + 1);
  const jour = d.toDateString() === maintenant.toDateString() ? "aujourd'hui" : d.toDateString() === demain.toDateString() ? 'demain'
    : d.toLocaleDateString('fr-CA', { weekday: 'long' });
  return `Publié ${jour} à ${heure}`;
}

// `exemple` : l'avis inventé de l'accueil, sans date. `plat` : une ligne séparée par un filet (fiche, accueil), sinon une carte (aperçu, Moi).
export function AvisCard({ avis, fiche, moi, onOptions, apercu, pied, plat, exemple }: {
  avis: AvisV3; fiche?: Pick<Fiche, 'id' | 'nom' | 'insta'> | null; moi?: string | null; onOptions?: () => void; apercu?: boolean; pied?: ReactNode;
  plat?: boolean; exemple?: boolean;
}) {
  const [vote, setVote] = useState({ oui: avis.mon_utile, nb: avis.nb_utiles });
  const enAttente = new Date(avis.visible_le) > new Date();
  const mien = !!moi && moi === avis.author_id;
  const quand = apercu ? "à l'instant" : ilYa(avis.created_at);
  const meta = [avis.role && ROLES[avis.role], quand].filter(Boolean).join(', ');

  const voter = async () => {
    const oui = !vote.oui;
    haptique.leger();
    setVote((v) => ({ oui, nb: v.nb + (oui ? 1 : -1) }));
    try { await utile(avis.id, oui); } catch { haptique.erreur(); setVote((v) => ({ oui: !oui, nb: v.nb + (oui ? -1 : 1) })); }
  };

  const Cadre = plat ? View : Carte;
  return (
    <Cadre style={plat ? { gap: 12, paddingVertical: 18, borderTopWidth: 1, borderTopColor: C.bord } : { gap: 12 }}>
      {/* Avec la personne notée en tête, l'auteur signe en bas : on ne confond pas les deux noms. */}
      {fiche ? (
        <Pressable disabled={apercu} onPress={() => router.push(`/fiche/${fiche.id}`)} accessibilityRole={apercu ? undefined : 'link'} accessibilityLabel={`Voir la fiche de ${nomDe(fiche)}`}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14 }, pressed && { opacity: 0.7 }]}>
          <Portrait nom={nomDe(fiche)} largeur={64} />
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text style={[T.section, { fontSize: 22, lineHeight: 24 }]} numberOfLines={2}>{nomDe(fiche)}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 }}>
              <Etoiles valeur={avis.note} taille={17} />
              {avis.role && <Text style={T.doux}>{COMME_ROLE[avis.role]}</Text>}
            </View>
          </View>
        </Pressable>
      ) : (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Trombine nom={avis.auteur?.pseudo ?? 'Compte supprimé'} taille={40} />
        <View style={{ flex: 1, gap: 1, minWidth: 0 }}>
          <Text style={[T.label, { fontFamily: F.demi }]} numberOfLines={1}>{avis.auteur?.pseudo ?? 'Compte supprimé'}</Text>
          {/* Pilotage : l'avis compte dans la moyenne, on signale juste un compte de moins de 7 jours. */}
          <Text style={T.mention}>{meta}{avis.compte_recent && !mien ? ', nouveau compte' : ''}</Text>
        </View>
        <Etoiles valeur={avis.note} taille={17} />
      </View>
      )}
      {avis.masque && <Text style={T.mention}>Masqué : en attente de vérification par la modération.</Text>}
      {mien && enAttente && (
        <Note>{`${quandPublie(avis.visible_le)}. Tu peux encore le modifier.`}</Note>
      )}
      {avis.texte && <Text style={T.corps}>{avis.texte}</Text>}
      {avis.qualites.length > 0 && (
        <Text style={T.doux}>{avis.qualites.map((q) => QUALITES[q]).join(', ')}</Text>
      )}
      {fiche && (
        <Text style={T.mention}>
          Signé <Text style={{ fontFamily: F.demi, color: C.doux }}>{avis.auteur?.pseudo ?? 'compte supprimé'}</Text>
          {avis.compte_recent && !mien ? ' (nouveau compte)' : ''}{exemple ? '' : `, ${quand}`}
        </Text>
      )}
      {avis.reponse && (
        <View style={{ marginLeft: 20, padding: 12, borderRadius: 12, borderTopLeftRadius: 0, backgroundColor: C.haute, gap: 2 }}>
          <Text style={[T.mention, { color: C.doux, fontFamily: F.demi }]}>Réponse de la personne</Text>
          <Text style={T.corps}>{avis.reponse.texte}</Text>
        </View>
      )}
      {!apercu && (onOptions || moi !== undefined) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -6, marginHorizontal: -6 }}>
          {mien || !moi ? (
            vote.nb > 0 ? <Text style={[T.mention, { paddingHorizontal: 6 }]}>{vote.nb} {vote.nb > 1 ? 'personnes ont' : 'personne a'} trouvé cet avis utile</Text> : <View />
          ) : (
            <Pressable onPress={voter} accessibilityRole="button" accessibilityState={{ selected: vote.oui }} {...({ 'aria-pressed': vote.oui } as object)}
              accessibilityLabel={`Utile${vote.nb ? `, ${vote.nb}` : ''}`}
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 10, borderRadius: 8 },
                vote.oui && { backgroundColor: C.accentFond }, pressed && { opacity: 0.7 }]}>
              <Icone nom="utile" taille={18} couleur={vote.oui ? C.accent : C.doux} plein={vote.oui} />
              <Text style={[T.doux, { fontFamily: F.moyen, color: vote.oui ? C.accent : C.doux }]}>Utile{vote.nb ? ` ${vote.nb}` : ''}</Text>
            </Pressable>
          )}
          {onOptions && <BoutonIcone nom="plusOptions" label={`Options de l'avis de ${avis.auteur?.pseudo ?? 'compte supprimé'}`} onPress={onOptions} couleur={C.doux} />}
        </View>
      )}
      {pied}
    </Cadre>
  );
}
