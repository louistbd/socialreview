import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { QUALITES, ROLES, utile, type AvisV3 } from '@/lib/api';
import { haptique } from '@/lib/haptique';
import { ilYa } from '@/lib/recherche';
import { nomDe, type Fiche } from '@/lib/types';
import { Etoiles } from './Etoiles';
import { Icone } from './Icone';
import { BoutonIcone, C, Carte, F, Monogramme, T } from './ui';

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
  const meta = [avis.role && ROLES[avis.role], apercu ? "à l'instant" : ilYa(avis.created_at)].filter(Boolean).join(' · ');

  const voter = async () => {
    const oui = !vote.oui;
    haptique.leger();
    setVote((v) => ({ oui, nb: v.nb + (oui ? 1 : -1) }));
    try { await utile(avis.id, oui); } catch { haptique.erreur(); setVote((v) => ({ oui: !oui, nb: v.nb + (oui ? -1 : 1) })); }
  };

  const Cadre = plat ? View : Carte;
  return (
    <Cadre style={plat ? { gap: 12, paddingVertical: 18, borderTopWidth: 1, borderTopColor: C.bord } : { gap: 12 }}>
      {fiche && (
        <Pressable disabled={apercu} onPress={() => router.push(`/fiche/${fiche.id}`)} accessibilityRole={apercu ? undefined : 'link'} accessibilityLabel={`Voir la fiche de ${nomDe(fiche)}`}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }, pressed && { opacity: 0.7 }]}>
          <Monogramme nom={nomDe(fiche)} taille={48} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[T.label, { fontFamily: F.demi, fontSize: 17 }]} numberOfLines={1}>{nomDe(fiche)}</Text>
            {!!fiche.nom && !!fiche.insta && <Text style={T.mention} numberOfLines={1}>@{fiche.insta}</Text>}
          </View>
          {!apercu && <Icone nom="chevron" taille={18} couleur={C.faible} />}
        </Pressable>
      )}
      {/* Avec la personne notée en tête, la note la suit et l'auteur signe en bas : on ne confond pas les deux noms. */}
      {fiche ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4 }}>
          <Etoiles valeur={avis.note} taille={20} />
          {avis.role && <Text style={T.doux}>Comme {ROLES[avis.role].toLowerCase()}</Text>}
        </View>
      ) : (
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[T.label, { flexShrink: 1 }]} numberOfLines={1}>{avis.auteur?.pseudo ?? 'Compte supprimé'}</Text>
            {/* Pilotage : l'avis compte dans la moyenne, on signale juste un compte de moins de 7 jours. */}
            {avis.compte_recent && !mien && <Text style={NOUVEAU}>Nouveau compte</Text>}
          </View>
          <Text style={T.mention}>{meta}</Text>
        </View>
        <Etoiles valeur={avis.note} taille={16} />
      </View>
      )}
      {avis.masque && <Text style={T.mention}>Masqué : en attente de vérification par la modération.</Text>}
      {mien && enAttente && (
        <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderRadius: 12, backgroundColor: C.accentFond }}>
          <Icone nom="alerte" taille={18} couleur={C.accent} />
          <Text style={[T.doux, { color: C.texte, flex: 1 }]}>{quandPublie(avis.visible_le)}. Tu peux encore le modifier.</Text>
        </View>
      )}
      {avis.texte && <Text style={T.corps}>{avis.texte}</Text>}
      {avis.qualites.length > 0 && (
        <Text style={T.doux}>{avis.qualites.map((q) => QUALITES[q]).join(', ')}</Text>
      )}
      {fiche && (
        <Text style={T.mention}>
          Signé <Text style={{ fontFamily: F.demi, color: C.doux }}>{avis.auteur?.pseudo ?? 'compte supprimé'}</Text>
          {avis.compte_recent && !mien ? ' (nouveau compte)' : ''}{exemple ? '' : `, ${apercu ? "à l'instant" : ilYa(avis.created_at)}`}
        </Text>
      )}
      {avis.reponse && (
        <View style={{ borderLeftWidth: 2, borderLeftColor: C.accent, paddingLeft: 12, gap: 2 }}>
          <Text style={T.mention}>Réponse de la personne</Text>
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
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 10, borderRadius: 999 },
                vote.oui && { backgroundColor: C.accentFond }, pressed && { opacity: 0.7 }]}>
              <Icone nom="utile" taille={18} couleur={vote.oui ? C.accent : C.doux} plein={vote.oui} />
              <Text style={[T.doux, { fontFamily: F.moyen, color: vote.oui ? C.accent : C.doux }]}>Utile{vote.nb ? ` · ${vote.nb}` : ''}</Text>
            </Pressable>
          )}
          {onOptions && <BoutonIcone nom="plusOptions" label={`Options de l'avis de ${avis.auteur?.pseudo ?? 'compte supprimé'}`} onPress={onOptions} couleur={C.doux} />}
        </View>
      )}
      {pied}
    </Cadre>
  );
}

const NOUVEAU = {
  fontSize: 12, lineHeight: 16, color: C.doux, borderWidth: 1, borderColor: C.bord, borderRadius: 999,
  paddingHorizontal: 8, paddingVertical: 1, overflow: 'hidden' as const,
};
