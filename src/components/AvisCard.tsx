import { Link } from 'expo-router';
import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { ilYa } from '@/lib/recherche';
import type { Avis } from '@/lib/types';
import { Etoiles } from './Etoiles';
import { C, Carte, F, T } from './ui';

export function AvisCard({ avis, avecFiche, actions }: { avis: Avis; avecFiche?: boolean; actions?: ReactNode }) {
  return (
    <Carte>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text style={[T.label, { flexShrink: 1 }]}>
          {avis.auteur?.pseudo ?? 'Compte supprimé'}
          {avecFiche && avis.fiche && (
            <Text style={{ fontFamily: F.normal, color: C.doux }}>
              {' → '}
              <Link href={`/fiche/${avis.fiche.id}`} style={{ color: C.accent, fontFamily: F.moyen }}>
                {avis.fiche.nom}
              </Link>
            </Text>
          )}
        </Text>
        <Etoiles valeur={avis.note} />
      </View>
      {avis.masque && (
        <Text style={T.mention}>Masqué : en attente de vérification par la modération.</Text>
      )}
      {avis.texte && <Text style={T.corps}>{avis.texte}</Text>}
      <Text style={T.mention}>{ilYa(avis.created_at)}</Text>
      {avis.reponse && (
        <View style={{ borderLeftWidth: 3, borderLeftColor: C.accent, paddingLeft: 10 }}>
          <Text style={T.mention}>Réponse de la personne</Text>
          <Text style={T.corps}>{avis.reponse.texte}</Text>
        </View>
      )}
      {actions}
    </Carte>
  );
}
