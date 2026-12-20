import { Text, type TextProps, type TextStyle } from 'react-native';
import { colors, type as typo } from '@/theme';

type Variant = keyof typeof typo;

interface Props extends TextProps {
  variant?: Variant;
  color?: keyof typeof colors;
  align?: TextStyle['textAlign'];
}

/** Le seul composant de texte : il suit la taille de texte choisie dans le téléphone (Dynamic Type). */
export function AppText({ variant = 'body', color = 'text', align, style, maxFontSizeMultiplier, ...rest }: Props) {
  const big = variant === 'hero' || variant === 'title';
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? (big ? 1.3 : 1.8)}
      style={[typo[variant], { color: colors[color], textAlign: align }, style]}
    />
  );
}
