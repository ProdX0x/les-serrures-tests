import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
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
import cal from '@/data/ouverte-calage.json';
import levels from '@/data/levels.json';
import { colors, fonts } from '@/theme';

const IMG = {
  fond: require('../../../assets/ouverte/fond-ouvert.jpg'),
  fermee: require('../../../assets/ouverte/scene-fermee.jpg'),
  fermeG: require('../../../assets/ouverte/battant-ferme-gauche.png'),
  fermeD: require('../../../assets/ouverte/battant-ferme-droit.png'),
  ouvertG: require('../../../assets/ouverte/battant-ouvert-gauche.png'),
  ouvertD: require('../../../assets/ouverte/battant-ouvert-droit.png'),
};
const DOUX = Easing.inOut(Easing.cubic);
const SORTIE = Easing.out(Easing.cubic);

type Citation = { k: string; q: string };

/** Apparition douce (opacité + petite montée). Worklet : appelée sur le fil d'animation. */
function monte(v: SharedValue<number>) {
  'worklet';
  return { opacity: v.value, transform: [{ translateY: (1 - v.value) * 10 }] };
}

function Filet({ largeur }: { largeur: number }) {
  return (
    <View style={[styles.filet, { width: largeur }]} importantForAccessibility="no-hide-descendants">
      <View style={styles.trait} />
      <View style={styles.arc} />
      <View style={styles.trait} />
    </View>
  );
}

/** Rectangle [x0, y0, x1, y1] du cadre 1024 x 1536 vers l'écran. */
const rect = (b: number[], k: number) => ({
  position: 'absolute' as const,
  left: b[0] * k,
  top: b[1] * k,
  width: (b[2] - b[0]) * k,
  height: (b[3] - b[1]) * k,
});

/**
 * Battant fermé qui pivote sur ses gonds : il se resserre vers le gond (sans 3D ni transformOrigin,
 * qui ne s'affichaient pas sur iPhone), puis la version peinte « ouverte » prend le relais en fondu.
 */
function Battant({
  source,
  boite,
  k,
  cote,
  avance,
  opacite,
}: {
  source: number;
  boite: number[];
  k: number;
  cote: 'g' | 'd';
  avance: SharedValue<number>;
  opacite: SharedValue<number>;
}) {
  const w = (boite[2] - boite[0]) * k;
  const st = useAnimatedStyle(() => {
    const e = 1 - (1 - cal.largeurFinale) * avance.value;
    const dx = ((1 - e) * w) / 2;
    return { opacity: opacite.value, transform: [{ translateX: cote === 'g' ? -dx : dx }, { scaleX: e }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[rect(boite, k), st]}>
      <Image source={source} style={StyleSheet.absoluteFill} contentFit="fill" />
    </Animated.View>
  );
}

export default function PorteOuverte() {
  const { t } = useTranslation();
  const { id, g } = useLocalSearchParams<{ id: string; g?: string }>();
  const n = Math.max(1, Math.min(levels.length, Number(id) || 1));
  const gestes = Number(g) || 0;
  const min = levels[n - 1].min;
  const derniere = n >= levels.length;
  const citations = t('citations', { returnObjects: true }) as Citation[];
  const cit = citations[n - 1] ?? citations[0];

  const { width: W } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const k = W / cal.cadre.largeur;
  const imgH = cal.cadre.hauteur * k;
  const [hautTexte, setHautTexte] = useState(ins.top + 200);
  const imgTop = hautTexte - cal.hautCleDeVoute * k + 6;

  const T = cal.temps;
  const nuit = useSharedValue(1); // scène d'accueil, porte fermée
  const avance = useSharedValue(0);
  const fermes = useSharedValue(1);
  const ouverts = useSharedValue(0);
  const titre = useSharedValue(0);
  const citation = useSharedValue(0);
  const bas = useSharedValue(0);

  useEffect(() => {
    if (reduce) {
      nuit.value = 0;
      avance.value = 1;
      fermes.value = 0;
      [ouverts, titre, citation, bas].forEach((v) => (v.value = 1));
      return;
    }
    nuit.value = withDelay(T.lumiere[0], withTiming(0, { duration: T.lumiere[1], easing: DOUX }));
    avance.value = withDelay(T.battants[0], withTiming(1, { duration: T.battants[1], easing: DOUX }));
    fermes.value = withDelay(T.fondu[0], withTiming(0, { duration: T.fondu[1] }));
    ouverts.value = withDelay(T.fondu[0], withTiming(1, { duration: T.fondu[1] }));
    titre.value = withDelay(T.titre, withTiming(1, { duration: 600, easing: SORTIE }));
    citation.value = withDelay(T.citation, withTiming(1, { duration: 700, easing: SORTIE }));
    bas.value = withDelay(T.bas, withTiming(1, { duration: 600, easing: SORTIE }));
    const h1 = setTimeout(
      () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => undefined),
      T.battants[0],
    );
    const h2 = setTimeout(
      () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined),
      T.battants[0] + T.battants[1],
    );
    return () => {
      clearTimeout(h1);
      clearTimeout(h2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stNuit = useAnimatedStyle(() => ({ opacity: nuit.value }));
  const stOuverts = useAnimatedStyle(() => ({ opacity: ouverts.value }));
  const stTitre = useAnimatedStyle(() => monte(titre));
  const stCitation = useAnimatedStyle(() => monte(citation));
  const stBas = useAnimatedStyle(() => monte(bas));

  return (
    <View style={styles.racine}>
      <LinearGradient colors={[cal.couleurHaut, cal.couleurBas]} style={StyleSheet.absoluteFill} />

      {/* Scène : même cadre 2:3 que l'accueil, placée sous la citation. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: imgTop, width: W, height: imgH }}>
        <Image source={IMG.fond} style={StyleSheet.absoluteFill} contentFit="fill" />
        <Animated.View style={[StyleSheet.absoluteFill, stNuit]}>
          <Image source={IMG.fermee} style={StyleSheet.absoluteFill} contentFit="fill" />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, stOuverts]}>
          <Image source={IMG.ouvertG} style={rect(cal.ouverts.gauche, k)} contentFit="fill" />
          <Image source={IMG.ouvertD} style={rect(cal.ouverts.droit, k)} contentFit="fill" />
        </Animated.View>
        <Battant source={IMG.fermeG} boite={cal.fermes.gauche} k={k} cote="g" avance={avance} opacite={fermes} />
        <Battant source={IMG.fermeD} boite={cal.fermes.droit} k={k} cote="d" avance={avance} opacite={fermes} />
        <LinearGradient
          colors={[cal.couleurHaut, 'transparent']}
          style={[styles.fondu, { top: 0, height: cal.fonduHaut }]}
        />
        <LinearGradient
          colors={['transparent', cal.couleurBas]}
          style={[styles.fondu, { bottom: 0, height: cal.fonduBas }]}
        />
      </View>

      <View
        pointerEvents="box-none"
        style={[styles.haut, { paddingTop: ins.top + 8 }]}
        onLayout={(e) => setHautTexte(e.nativeEvent.layout.height)}>
        <Animated.View style={[styles.centre, stTitre]}>
          <Text testID="ouverte" style={styles.titre} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
            {t('ouverte')}
          </Text>
          <Filet largeur={W * 0.42} />
        </Animated.View>
        <Animated.View style={[styles.centre, stCitation, { paddingHorizontal: 34 }]}>
          <Text testID="citation" style={styles.citation} maxFontSizeMultiplier={1.4}>
            {cit.q}
          </Text>
          <Text style={styles.source} maxFontSizeMultiplier={1.4}>
            {cit.k}
          </Text>
        </Animated.View>
      </View>

      <Animated.View
        pointerEvents="box-none"
        style={[styles.bas, { paddingBottom: Math.max(ins.bottom, 12) + 18 }, stBas]}>
        <Text style={styles.gestes} maxFontSizeMultiplier={1.4}>
          {gestes > 0 && gestes <= min ? t('ouverteMin') : t('ouverteN', { min })}
        </Text>
        <Pressable
          testID="suivante"
          accessibilityRole="button"
          accessibilityLabel={derniere ? t('toutes') : t('suivante')}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
            if (derniere) router.replace('/');
            else router.replace(`/porte/${n + 1}`);
          }}
          style={({ pressed }) => [
            styles.boutonOmbre,
            { width: W * 0.74, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}>
          <LinearGradient
            colors={[colors.ivoireClair, colors.ivoire, colors.ivoireFonce]}
            locations={[0, 0.5, 1]}
            style={styles.bouton}>
            <Text style={styles.boutonTexte} maxFontSizeMultiplier={1.3}>
              {derniere ? t('toutes') : t('suivante')}
            </Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  racine: { flex: 1, backgroundColor: colors.nuit },
  fondu: { position: 'absolute', left: 0, right: 0 },
  haut: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center', paddingBottom: 8 },
  centre: { alignItems: 'center' },
  titre: { fontFamily: fonts.titre, fontSize: 52, lineHeight: 60, color: colors.titre, textAlign: 'center' },
  filet: { flexDirection: 'row', alignItems: 'center', height: 14, marginTop: 2, marginBottom: 12 },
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
  citation: { fontFamily: fonts.citation, fontSize: 23, lineHeight: 29, color: colors.titre, textAlign: 'center' },
  source: {
    fontFamily: fonts.texte,
    fontSize: 13,
    letterSpacing: 1.5,
    color: colors.or,
    opacity: 0.85,
    marginTop: 6,
    textAlign: 'center',
  },
  bas: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: 14 },
  gestes: { fontFamily: fonts.texte, fontSize: 17, color: colors.titre, opacity: 0.9, textAlign: 'center' },
  boutonOmbre: {
    borderRadius: 34,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  bouton: { minHeight: 64, borderRadius: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  boutonTexte: { fontFamily: fonts.texte, fontSize: 30, color: colors.texteBouton },
});
