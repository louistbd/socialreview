import { Link } from 'expo-router';
import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { ilYa } from '@/lib/recherche';
import type { Avis } from '@/lib/types';
import { Etoiles } from './Etoiles';
import { C, Carte } from './ui';

export function AvisCard({ avis, avecFiche, actions }: { avis: Avis; avecFiche?: boolean; actions?: ReactNode }) {
  return (
    <Carte>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontWeight: '700', color: C.texte, flexShrink: 1 }}>
          {avis.auteur?.pseudo ?? 'Compte supprimé'}
          {avecFiche && avis.fiche && (
            <Text style={{ fontWeight: '400', color: C.doux }}>
              {' → '}
              <Link href={`/fiche/${avis.fiche.id}`} style={{ color: C.accent, fontWeight: '700' }}>
                {avis.fiche.nom}
              </Link>
            </Text>
          )}
        </Text>
        <Etoiles valeur={avis.note} />
      </View>
      {avis.masque && (
        <Text style={{ color: C.doux, fontSize: 12, fontStyle: 'italic' }}>Masqué : en attente de vérification par la modération.</Text>
      )}
      {avis.texte && <Text style={{ color: C.texte, lineHeight: 21 }}>{avis.texte}</Text>}
      <Text style={{ color: C.doux, fontSize: 12 }}>{ilYa(avis.created_at)}</Text>
      {avis.reponse && (
        <View style={{ borderLeftWidth: 3, borderLeftColor: C.accent, paddingLeft: 10 }}>
          <Text style={{ color: C.doux, fontSize: 12 }}>Réponse de la personne</Text>
          <Text style={{ color: C.texte }}>{avis.reponse.texte}</Text>
        </View>
      )}
      {actions}
    </Carte>
  );
}
