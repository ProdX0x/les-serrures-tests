import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { colors, type as typo, TABLET_TEXT_SCALE, useIsTablet } from '@/theme';

type Variant = keyof typeof typo;

interface Props extends TextProps {
  variant?: Variant;
  color?: keyof typeof colors;
  align?: TextStyle['textAlign'];
}

/** Le seul composant de texte : il suit la taille de texte choisie dans le téléphone (Dynamic Type), un peu plus grand sur tablette. */
export function AppText({ variant = 'body', color = 'text', align, style, maxFontSizeMultiplier, ...rest }: Props) {
  const big = variant === 'hero' || variant === 'title';
  const tablet = useIsTablet();
  const base = typo[variant];
  // Une taille donnée par le style de l'écran est agrandie elle aussi sur tablette.
  const own = StyleSheet.flatten(style) as TextStyle | undefined;
  const size = own?.fontSize ?? base.fontSize;
  const line = own?.lineHeight ?? (own?.fontSize ? undefined : base.lineHeight);
  const scaled = tablet
    ? { fontSize: size * TABLET_TEXT_SCALE, lineHeight: line ? line * TABLET_TEXT_SCALE : undefined }
    : null;
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? (big ? 1.3 : 1.8)}
      style={[base, { color: colors[color], textAlign: align }, style, scaled]}
    />
  );
}
