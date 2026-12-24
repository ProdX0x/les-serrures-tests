import { Text, type TextProps, type TextStyle } from 'react-native';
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
  const scaled = tablet
    ? { fontSize: base.fontSize * TABLET_TEXT_SCALE, lineHeight: base.lineHeight * TABLET_TEXT_SCALE }
    : null;
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? (big ? 1.3 : 1.8)}
      style={[base, scaled, { color: colors[color], textAlign: align }, style]}
    />
  );
}
