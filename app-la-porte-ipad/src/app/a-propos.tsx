import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import liens from '@/data/liens.json';
import { colors, fonts, jeu, fs } from '@/theme';

const embleme = require('../../assets/accueil/anneau-interieur.png');

/** À propos : version, concepteur, droits, et liens vers la confidentialité et l'assistance (règle 5.1.1 d'Apple). */
function Lien({ id, libelle, url }: { id: string; libelle: string; url: string }) {
  return (
    <Pressable
      testID={id}
      accessibilityRole="link"
      accessibilityLabel={libelle}
      onPress={() => void Linking.openURL(url)}
      style={({ pressed }) => [styles.lien, pressed && { opacity: 0.7 }]}>
      <Text style={styles.lienTexte} maxFontSizeMultiplier={1.4}>
        {libelle}
      </Text>
      <SymbolView
        name={{ ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' }}
        size={15}
        tintColor={colors.or}
        fallback={<View />}
      />
    </Pressable>
  );
}

export default function APropos() {
  const { t } = useTranslation();
  const ins = useSafeAreaInsets();
  const version = Constants.expoConfig?.version ?? '';

  return (
    <View style={styles.racine}>
      <ScrollView
        contentContainerStyle={[styles.contenu, { paddingTop: ins.top + 6, paddingBottom: ins.bottom + 24 }]}
        bounces={false}>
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

        <View style={styles.centre}>
          <Image source={embleme} style={styles.embleme} contentFit="contain" />
          <Text testID="a-propos-titre" style={styles.titre} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
            {t('titre')}
          </Text>
          <Text style={styles.version} maxFontSizeMultiplier={1.4}>
            {t('version', { v: version })}
          </Text>
          <View style={styles.filet}>
            <View style={styles.trait} />
            <View style={styles.arc} />
            <View style={styles.trait} />
          </View>
          <Text style={styles.texte} maxFontSizeMultiplier={1.4}>
            {t('concepteur', { nom: liens.concepteur })}
          </Text>
          <Text style={styles.donnees} maxFontSizeMultiplier={1.4}>
            {t('donnees')}
          </Text>
        </View>

        <View style={styles.liens}>
          <Lien id="lien-confidentialite" libelle={t('confidentialite')} url={liens.confidentialite} />
          <Lien id="lien-assistance" libelle={t('assistance')} url={liens.assistance} />
        </View>

        <Text style={styles.droits} maxFontSizeMultiplier={1.4}>
          © {liens.annee} {liens.concepteur}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  racine: { flex: 1, backgroundColor: colors.nuit },
  contenu: { paddingHorizontal: 24, flexGrow: 1, width: '100%', maxWidth: 620, alignSelf: 'center' },
  rond: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: jeu.bordVerre,
    backgroundColor: jeu.verre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centre: { alignItems: 'center', marginTop: 24 },
  embleme: { width: 96, height: 96, opacity: 0.95 },
  titre: { fontFamily: fonts.titre, fontSize: fs(44), color: colors.titre, marginTop: 10 },
  version: { fontFamily: fonts.texte, fontSize: fs(18), color: colors.or, marginTop: 2 },
  filet: { flexDirection: 'row', alignItems: 'center', width: '56%', height: 14, marginVertical: 18 },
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
  texte: { fontFamily: fonts.texte, fontSize: fs(22), color: colors.titre, textAlign: 'center' },
  donnees: {
    fontFamily: fonts.citation,
    fontSize: fs(19),
    lineHeight: fs(26),
    color: colors.titre,
    opacity: 0.85,
    textAlign: 'center',
    marginTop: 14,
    paddingHorizontal: 8,
  },
  liens: { marginTop: 34, gap: 12 },
  lien: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: jeu.bordVerre,
    backgroundColor: jeu.verre,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lienTexte: { fontFamily: fonts.texte, fontSize: fs(21), color: colors.titre },
  droits: {
    fontFamily: fonts.texte,
    fontSize: fs(16),
    color: colors.titre,
    opacity: 0.7,
    textAlign: 'center',
    marginTop: 'auto',
    paddingTop: 28,
  },
});
