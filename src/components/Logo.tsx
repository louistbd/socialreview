import { useContext } from 'react';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { C, SurJaune } from './ui';

// Logo Avisé (docs/design/identite-v3.md) : la demi-étoile, moitié jaune (la note donnée), moitié couleur du texte,
// et le mot « avisé » en Instrument Sans demi-gras dont l'accent est jaune. Tracés générés depuis les SVG de
// docs/design/identite-v3/ : ne pas les retoucher à la main.
const GAUCHE = 'M50 80.59Q48.45 80.59 46.9 81.41L26.36 92.21Q20.61 95.23 21.71 88.82L25.63 65.96Q26.22 62.51 23.72 60.06L7.1 43.87Q2.45 39.33 8.88 38.39L31.84 35.06Q35.31 34.55 36.85 31.42L47.12 10.61Q48.56 7.69 50 7.69Z';
const DROITE = 'M50 7.69Q51.44 7.69 52.88 10.61L63.15 31.42Q64.69 34.55 68.16 35.06L91.12 38.39Q97.55 39.33 92.9 43.87L76.28 60.06Q73.78 62.51 74.37 65.96L78.29 88.82Q79.39 95.23 73.64 92.21L53.1 81.41Q51.55 80.59 50 80.59Z';
const MOT = 'M51.10 0L38.50 0Q38-2 37.75-4.40Q37.50-6.80 37.50-10.20L37.10-10.20L37.10-34.40Q37.10-38.40 34.85-40.45Q32.60-42.50 28-42.50Q23.50-42.50 20.85-40.85Q18.20-39.20 17.60-36.10L5.50-36.10Q6.30-43.20 12.30-47.60Q18.30-52 28.40-52Q38.90-52 44.30-47.25Q49.70-42.50 49.70-33.30L49.70-10.20Q49.70-7.80 50.05-5.30Q50.40-2.80 51.10 0M20.80 1Q13.10 1 8.55-2.85Q4-6.70 4-13.20Q4-20.20 9.10-24.30Q14.20-28.40 23.50-29.80L39.40-32.20L39.40-24.20L25.60-22.10Q21.10-21.40 18.85-19.60Q16.60-17.80 16.60-14.60Q16.60-11.70 18.70-10.15Q20.80-8.60 24.50-8.60Q29.90-8.60 33.50-11.30Q37.10-14 37.10-17.90L38.50-10.20Q36.50-4.70 31.95-1.85Q27.40 1 20.80 1M84.10 0L72.30 0L51.90-51L65.50-51L81.80-4.10L75.10-4.10L91.40-51L104.60-51M122 0L109.40 0L109.40-51L122-51L122 0M122.50-59.40L108.80-59.40L108.80-73.30L122.50-73.30M153.20 1Q142.60 1 136.30-3.45Q130-7.90 129.40-15.80L140.90-15.80Q141.40-11.90 144.60-9.90Q147.80-7.90 153.20-7.90Q158.10-7.90 160.55-9.45Q163-11 163-13.90Q163-16 161.60-17.35Q160.20-18.70 156.30-19.60L148.10-21.50Q139.70-23.30 135.65-27.15Q131.60-31 131.60-36.80Q131.60-43.90 137.05-47.95Q142.50-52 152.10-52Q161.60-52 167.35-47.95Q173.10-43.90 173.70-36.80L162.20-36.80Q161.70-39.90 159.05-41.50Q156.40-43.10 151.80-43.10Q147.50-43.10 145.30-41.75Q143.10-40.40 143.10-37.80Q143.10-35.80 144.80-34.45Q146.50-33.10 150.50-32.10L159.30-30.10Q166.80-28.40 170.65-24.20Q174.50-20 174.50-14.30Q174.50-7 168.90-3Q163.30 1 153.20 1M206.20 1Q198.10 1 192.05-2.40Q186-5.80 182.65-11.80Q179.30-17.80 179.30-25.60Q179.30-33.40 182.65-39.35Q186-45.30 192-48.65Q198-52 206-52Q213.60-52 219.20-48.85Q224.80-45.70 227.90-40Q231-34.30 231-26.70Q231-25.30 230.90-24.10Q230.80-22.90 230.60-21.70L187.10-21.70L187.10-30.50L220.90-30.50L218.30-28.10Q218.30-35.30 215-38.90Q211.70-42.50 205.80-42.50Q199.40-42.50 195.65-38.10Q191.90-33.70 191.90-25.40Q191.90-17.20 195.65-12.85Q199.40-8.50 206.30-8.50Q210.30-8.50 213.30-10Q216.30-11.50 217.70-14.60L229.60-14.60Q227.10-7.40 221.15-3.20Q215.20 1 206.20 1';
const ACCENT = 'M224.90-74L208.50-58.30L197.20-58.30L207.60-74';
const LARGEUR_COMPLET = 338.06; // pour une hauteur de 75 (viewBox du logo complet)

// `taille` : hauteur en px (le symbole est carré). `couleur` : version d'une seule couleur (sur une couleur, sur une
// photo, en impression) ; la moitié droite de l'étoile passe alors à 40 % pour garder la demi-étoile lisible.
export function Logo({ variante = 'complet', taille = 32, couleur }: {
  variante?: 'symbole' | 'complet'; taille?: number; couleur?: string;
}) {
  // Sur le jaune : moitié noire, moitié blanche.
  const jaune = useContext(SurJaune);
  const gauche = couleur ?? (jaune ? '#111111' : C.jaune), droite = couleur ?? (jaune ? '#FFFFFF' : C.texte), opacite = couleur ? 0.4 : 1;
  const mot = couleur ?? (jaune ? '#111111' : C.texte);
  const etoile = (
    <>
      <Path d={GAUCHE} fill={gauche} />
      <Path d={DROITE} fill={droite} fillOpacity={opacite} />
    </>
  );
  const complet = variante === 'complet';
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Avisé">
      {complet ? (
        <Svg width={(taille * LARGEUR_COMPLET) / 75} height={taille} viewBox={`0 0 ${LARGEUR_COMPLET} 75`}>
          <G transform="translate(-4.6 -6.77) scale(0.8805)">{etoile}</G>
          <G transform="translate(104.36 74)">
            <Path d={MOT} fill={mot} />
            <Path d={ACCENT} fill={jaune ? '#FFFFFF' : gauche} />
          </G>
        </Svg>
      ) : (
        <Svg width={taille} height={taille} viewBox="0 0 100 100">{etoile}</Svg>
      )}
    </View>
  );
}
