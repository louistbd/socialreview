import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { C, F, NIVEAU_2, T, web } from './ui';
import { blocsMarkdown, itemsListe } from '@/lib/markdown';

// Le peu de Markdown des textes juridiques : titres ##/###, paragraphes, listes, **gras**, tableaux.
// ponytail: pas de liens, un seul niveau de sous-liste ; passer à une bibliothèque si les textes en ont besoin.
const NIVEAU_3 = (web ? { 'aria-level': 3 } : {}) as object;
const gras = (s: string): ReactNode[] =>
  s.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith('**') ? <Text key={i} style={{ fontFamily: F.demi }}>{p.slice(2, -2)}</Text> : p));

export function Markdown({ texte }: { texte: string }) {
  const blocs = blocsMarkdown(texte);
  return (
    <View style={{ gap: 14 }}>
      {blocs.map((b, i) => {
        if (b.startsWith('### ')) return <Text key={i} accessibilityRole="header" {...NIVEAU_3} style={[T.label, { fontFamily: F.demi, marginTop: 8 }]}>{b.slice(4)}</Text>;
        if (b.startsWith('## ')) return <Text key={i} accessibilityRole="header" {...NIVEAU_2} style={[T.section, { marginTop: 20 }]}>{b.slice(3)}</Text>;
        if (b.startsWith('|')) return <Tableau key={i} lignes={b.split('\n')} />;
        if (/^(- |\d+\. )/.test(b)) {
          return (
            <View key={i} style={{ gap: 8 }}>
              {itemsListe(b).map((it, k) => (
                <View key={k} style={{ flexDirection: 'row', gap: 12, marginLeft: it.niveau * 17 }}>
                  <View style={[{ width: 5, height: 5, borderRadius: 3, backgroundColor: C.texte, marginTop: 9 },
                    it.niveau > 0 && { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.texte }]} />
                  <Text style={[T.corps, { flex: 1 }]}>{gras(it.texte)}</Text>
                </View>
              ))}
            </View>
          );
        }
        return <Text key={i} style={T.corps}>{gras(b.replace(/\n\s*/g, ' '))}</Text>;
      })}
    </View>
  );
}

// Un tableau devient une suite de petites fiches : lisible sur un téléphone de 320 px.
function Tableau({ lignes }: { lignes: string[] }) {
  const cellules = (l: string) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  const [tete, , ...corps] = lignes;
  const titres = cellules(tete);
  return (
    <View style={{ gap: 8 }}>
      {corps.map((l, i) => {
        const c = cellules(l);
        return (
          <View key={i} style={{ borderWidth: 1, borderColor: C.bord, borderRadius: 12, padding: 14, gap: 4 }}>
            <Text style={[T.corps, { fontFamily: F.demi }]}>{gras(c[0])}</Text>
            {c.slice(1).map((v, k) => (
              <Text key={k} style={T.doux}><Text style={{ color: C.faible }}>{titres[k + 1]} : </Text>{gras(v)}</Text>
            ))}
          </View>
        );
      })}
    </View>
  );
}
