import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import levels from '@/data/levels.json';
import { accessible, estOuverte, prochainePorte, type Records } from '@/domain/progression';
import { lirePrefs } from '@/services/preferences';
import { colors, fonts, jeu, fs } from '@/theme';

const embleme = require('../../assets/accueil/anneau-interieur.png');

/** Les portes : rejouer une porte ouverte, ouvrir la suivante. Les autres restent fermées. */
export default function Portes() {
  const { t } = useTranslation();
  const ins = useSafeAreaInsets();
  const [records, setRecords] = useState<Records>({});
  useFocusEffect(
    useCallback(() => {
      void lirePrefs().then((p) => setRecords(p.records ?? {}));
    }, []),
  );
  const total = levels.length;
  const prochaine = prochainePorte(records, total);

  return (
    <View style={styles.racine}>
      <ScrollView
        contentContainerStyle={[styles.contenu, { paddingTop: ins.top + 6, paddingBottom: ins.bottom + 20 }]}
        bounces={false}>
        <View style={styles.entete}>
          <Pressable
            testID="retour"
            accessibilityRole="button"
            accessibilityLabel={t('retour')}
            onPress={() => router.back()}
            style={styles.rond}>
            <SymbolView
              name={{ ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }}
              size={18}
              tintColor={colors.titre}
              fallback={<View />}
            />
          </Pressable>
          <Text style={styles.titre} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
            {t('lesPortes')}
          </Text>
          <View style={styles.filet}>
            <View style={styles.trait} />
            <View style={styles.arc} />
            <View style={styles.trait} />
          </View>
        </View>

        <View style={styles.grille}>
          {levels.map((L, i) => {
            const n = i + 1;
            const ouverte = estOuverte(records, n);
            const libre = accessible(records, n, total);
            const etat = ouverte
              ? t('record', { count: records[String(n)] })
              : n === prochaine
                ? t('aOuvrir')
                : t('fermee');
            return (
              <Pressable
                key={n}
                testID={`porte-${n}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: !libre }}
                accessibilityLabel={`${t('porte', { n })}, ${t(`nomsPortes.${n}`)}, ${etat}`}
                disabled={!libre}
                onPress={() => router.push(`/porte/${n}`)}
                style={({ pressed }) => [
                  styles.tuile,
                  ouverte && styles.tuileOuverte,
                  n === prochaine && styles.tuileProchaine,
                  !libre && styles.tuileFermee,
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                <View style={styles.tuileHaut}>
                  <Text style={styles.numero}>{n}</Text>
                  {ouverte ? (
                    <View style={styles.embleme}>
                      <Image source={embleme} style={styles.emblemeImage} contentFit="contain" />
                    </View>
                  ) : !libre ? (
                    <SymbolView
                      name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
                      size={18}
                      tintColor={colors.or}
                      fallback={<View />}
                    />
                  ) : null}
                </View>
                <Text style={styles.nom} numberOfLines={2} maxFontSizeMultiplier={1.3}>
                  {t(`nomsPortes.${n}`)}
                </Text>
                <Text style={[styles.etat, n === prochaine && { color: jeu.lueur }]} maxFontSizeMultiplier={1.3}>
                  {etat}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  racine: { flex: 1, backgroundColor: colors.nuit },
  contenu: { paddingHorizontal: 18, width: '100%', maxWidth: 680, alignSelf: 'center' },
  entete: { alignItems: 'center', marginBottom: 18 },
  rond: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: jeu.bordVerre,
    backgroundColor: jeu.verre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titre: { fontFamily: fonts.titre, fontSize: fs(34), color: colors.titre, marginTop: 52 },
  filet: { flexDirection: 'row', alignItems: 'center', width: '64%', height: 14, marginTop: 2 },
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
  grille: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  tuile: {
    width: '48%',
    minHeight: 128,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: jeu.bordVerre,
    backgroundColor: jeu.verre,
    padding: 14,
    justifyContent: 'space-between',
  },
  tuileOuverte: { borderColor: colors.or },
  tuileProchaine: { borderColor: jeu.lueur, borderWidth: 1.5, backgroundColor: jeu.lueurTuile },
  tuileFermee: { opacity: 0.45 },
  tuileHaut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  numero: { fontFamily: fonts.titre, fontSize: fs(40), lineHeight: fs(44), color: colors.titre },
  // L'anneau intérieur occupe le centre de son image carrée : on l'agrandit dans une petite fenêtre.
  embleme: { width: 34, height: 34, overflow: 'hidden' },
  emblemeImage: { position: 'absolute', width: 122, height: 122, left: -44, top: -44 },
  nom: { fontFamily: fonts.texte, fontSize: fs(19), lineHeight: fs(22), color: colors.titre },
  etat: { fontFamily: fonts.texte, fontSize: fs(16), color: colors.or },
});
