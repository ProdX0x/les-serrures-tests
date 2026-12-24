import { Image } from 'expo-image';
import { FONDU_DEMARRAGE, accueilPret } from '@/services/demarrage';
import { ecrirePrefs, lirePrefs } from '@/services/preferences';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import calage from '@/data/accueil-calage.json';
import levels from '@/data/levels.json';
import { nbOuvertes, prochainePorte, type Records } from '@/domain/progression';
import { colors, fonts, fs, tablette } from '@/theme';

const porte = require('../../assets/accueil/porte-sans-anneaux.png');
const IMAGES: Record<string, number> = {
  exterieur: require('../../assets/accueil/anneau-exterieur.png'),
  milieu: require('../../assets/accueil/anneau-milieu.png'),
  interieur: require('../../assets/accueil/anneau-interieur.png'),
};
const EASE = Easing.out(Easing.cubic);

function Filet({ largeur }: { largeur: number }) {
  return (
    <View style={[styles.filet, { width: largeur }]} importantForAccessibility="no-hide-descendants">
      <View style={styles.trait} />
      <View style={styles.arc} />
      <View style={styles.trait} />
    </View>
  );
}

/** Un anneau : ombre douce (code) + image détourée, qui tournent ensemble autour du centre commun. */
function Anneau({ source, angle }: { source: number; angle: SharedValue<number> }) {
  const o = calage.ombre;
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Image
        source={source}
        style={[StyleSheet.absoluteFill, { opacity: o.opacite, transform: [{ translateY: o.decalageY }] }]}
        tintColor="#000000"
        blurRadius={o.flou}
        contentFit="fill"
      />
      <Image source={source} style={StyleSheet.absoluteFill} contentFit="fill" />
    </Animated.View>
  );
}

export default function Accueil() {
  const { t } = useTranslation();
  // Progression relue à chaque retour sur l'accueil.
  const [records, setRecords] = useState<Records>({});
  useFocusEffect(
    useCallback(() => {
      void lirePrefs().then((p) => setRecords(p.records ?? {}));
    }, []),
  );
  const total = levels.length;
  const ouvertes = nbOuvertes(records, total);
  const { width: W } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const a0 = useSharedValue(reduce ? 0 : calage.anneaux[0].depart);
  const a1 = useSharedValue(reduce ? 0 : calage.anneaux[1].depart);
  const a2 = useSharedValue(reduce ? 0 : calage.anneaux[2].depart);
  const angles = [a0, a1, a2];
  const [aligne, setAligne] = useState(true);

  const k = W / calage.cadre.largeur; // échelle image -> écran
  const imgH = calage.cadre.hauteur * k;
  const titreBas = ins.top + 8 + 14 + fs(64) + 14;
  const imgTop = titreBas - calage.hautCleDeVoute * k + 4;
  const cote = calage.coteCarreAnneau * k;
  const carre = {
    position: 'absolute' as const,
    left: (calage.centreCommun.x - calage.coteCarreAnneau / 2) * k,
    top: (calage.centreCommun.y - calage.coteCarreAnneau / 2) * k,
    width: cote,
    height: cote,
  };

  const aligner = (delais: number[]) => {
    calage.anneaux.forEach((_, i) => {
      angles[i].value = reduce ? 0 : withDelay(delais[i], withTiming(0, { duration: 650, easing: EASE }));
      if (!reduce) setTimeout(() => void Haptics.selectionAsync().catch(() => undefined), delais[i] + 650);
    });
  };

  // À l'arrivée, les trois anneaux tournent l'un après l'autre jusqu'à aligner leurs encoches en haut.
  // On attend que la scène soit chargée (l'écran de démarrage la couvre jusque-là), puis la fin du fondu.
  const [scenePrete, setScenePrete] = useState(false);
  const surScene = () => {
    accueilPret();
    setScenePrete(true);
  };
  useEffect(() => {
    const secours = setTimeout(surScene, 700);
    return () => clearTimeout(secours);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (scenePrete) aligner(calage.anneaux.map((an) => an.delai + FONDU_DEMARRAGE));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenePrete]);

  // Preuve seulement : toucher les anneaux les mélange, toucher encore les réaligne.
  const suivant = () => {
    if (aligne) {
      calage.anneaux.forEach((an, i) => {
        angles[i].value = withTiming(an.depart, { duration: reduce ? 0 : 400, easing: EASE });
      });
    } else {
      aligner([0, 180, 360]);
    }
    setAligne(!aligne);
  };

  return (
    <View style={styles.racine}>
      <LinearGradient colors={[calage.couleurHaut, calage.couleurBas]} style={StyleSheet.absoluteFill} />

      {/* Scène illustrée : cadre 2:3 commun, pleine largeur. Aucune image ne reçoit de toucher. */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: imgTop, width: W, height: imgH }}>
        <Image
          source={porte}
          style={StyleSheet.absoluteFill}
          contentFit="fill"
          pointerEvents="none"
          onLoad={surScene}
        />
        <View pointerEvents="none" style={carre}>
          {calage.anneaux.map((an, i) => (
            <Anneau key={an.nom} source={IMAGES[an.nom]} angle={angles[i]} />
          ))}
        </View>
        <LinearGradient
          pointerEvents="none"
          colors={[calage.couleurHaut, 'transparent']}
          style={[styles.fondu, { top: 0, height: calage.fonduHaut }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', calage.couleurBas]}
          style={[styles.fondu, { bottom: 0, height: calage.fonduBas }]}
        />
        <Pressable testID="scene" accessibilityLabel={t('anneaux')} onPress={suivant} style={carre} />
      </View>

      <View pointerEvents="box-none" style={[styles.haut, { paddingTop: ins.top + 8 }]}>
        <Filet largeur={W * 0.48} />
        <Text style={styles.titre} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
          {t('titre')}
        </Text>
        <Filet largeur={W * 0.4} />
      </View>

      {/* À propos : discret, dans le coin, pour ne pas concurrencer « Entrer ». */}
      <Pressable
        testID="a-propos"
        accessibilityRole="button"
        accessibilityLabel={t('aPropos')}
        hitSlop={8}
        onPress={() => router.push('/a-propos')}
        style={[styles.info, { top: ins.top + 4 }]}>
        <SymbolView
          name={{ ios: 'info.circle', android: 'info', web: 'info' }}
          size={22}
          tintColor={colors.titre}
          fallback={<View />}
        />
      </Pressable>

      {/* Tablette : la scène descend sous les textes du bas ; un voile les garde lisibles. */}
      {tablette && (
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', calage.couleurBas, calage.couleurBas]}
          locations={[0, 0.55, 1]}
          style={[styles.fondu, { bottom: 0, height: Math.max(ins.bottom, 12) + fs(230) }]}
        />
      )}
      <View pointerEvents="box-none" style={[styles.bas, { paddingBottom: Math.max(ins.bottom, 12) + 18 }]}>
        <View style={styles.ligne}>
          <View style={styles.tiret} />
          <Text style={styles.sousTitre} maxFontSizeMultiplier={1.4}>
            {ouvertes === 0 ? t('sousTitre', { n: total }) : t('ouvertes', { n: ouvertes, total })}
          </Text>
          <View style={styles.tiret} />
        </View>
        <Pressable
          testID="entrer"
          accessibilityRole="button"
          accessibilityLabel={t('entrer')}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
            // Premier passage : la courte intro animée. Ensuite : la prochaine porte à ouvrir,
            // ou la liste des portes quand toutes sont ouvertes.
            void lirePrefs().then((p) => {
              if (p.introVue) {
                const suivante = prochainePorte(p.records ?? {}, total);
                router.push(suivante ? `/porte/${suivante}` : '/portes');
              } else {
                void ecrirePrefs({ introVue: true });
                router.push('/porte/1?demo=1');
              }
            });
          }}
          style={({ pressed }) => [
            styles.boutonOmbre,
            { width: W * 0.66, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}>
          <LinearGradient
            colors={[colors.ivoireClair, colors.ivoire, colors.ivoireFonce]}
            locations={[0, 0.5, 1]}
            style={styles.bouton}>
            <Text style={styles.boutonTexte} maxFontSizeMultiplier={1.3}>
              {t('entrer')}
            </Text>
          </LinearGradient>
        </Pressable>
        {ouvertes > 0 ? (
          <Pressable
            testID="choisir"
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => router.push('/portes')}
            style={styles.choisir}>
            <Text style={styles.choisirTexte} maxFontSizeMultiplier={1.4}>
              {t('choisir')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  racine: { flex: 1, backgroundColor: colors.nuit },
  info: { position: 'absolute', right: 10, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: 0.75 },
  fondu: { position: 'absolute', left: 0, right: 0 },
  haut: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center' },
  titre: { fontFamily: fonts.titre, fontSize: fs(58), lineHeight: fs(64), color: colors.titre, textAlign: 'center' },
  filet: { flexDirection: 'row', alignItems: 'center', height: 14 },
  trait: { flex: 1, height: 1, backgroundColor: colors.or, opacity: 0.8 },
  arc: {
    width: 22,
    height: 11,
    borderTopLeftRadius: 11,
    borderTopRightRadius: 11,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.or,
    marginBottom: 10,
  },
  bas: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: 22 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 28 },
  tiret: { width: 36, height: 1, backgroundColor: colors.or, opacity: 0.7 },
  sousTitre: { fontFamily: fonts.texte, fontSize: fs(24), color: colors.titre },
  choisir: { minHeight: 44, justifyContent: 'center', marginTop: -10 },
  choisirTexte: { fontFamily: fonts.texte, fontSize: fs(21), color: colors.titre, textDecorationLine: 'underline' },
  boutonOmbre: {
    borderRadius: 34,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  bouton: {
    minHeight: 64,
    borderRadius: 34,
    borderWidth: 1.5,
    borderColor: colors.or,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  boutonTexte: { fontFamily: fonts.texte, fontSize: fs(34), color: colors.texteBouton },
});
