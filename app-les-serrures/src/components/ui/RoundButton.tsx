import { touch } from '@/theme';
import type { IconName } from './Icon';
import { Medallion, PlateButton } from './Painted';

interface Props {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** Affiche le libellé à côté de l'icône (plaque sombre au lieu du médaillon). */
  showLabel?: boolean;
  tone?: 'glass' | 'primary';
  disabled?: boolean;
  testID?: string;
  size?: number;
}

/** Bouton secondaire : médaillon de bronze, ou plaque quand il porte un libellé. */
export function RoundButton({
  icon,
  label,
  onPress,
  showLabel,
  tone = 'glass',
  disabled,
  testID,
  size = touch.comfortable,
}: Props) {
  if (showLabel)
    return (
      <PlateButton
        tone={tone === 'primary' ? 'email' : 'sombre'}
        height={size}
        icon={icon}
        text={label}
        label={label}
        onPress={onPress}
        disabled={disabled}
        testID={testID}
      />
    );
  return <Medallion icon={icon} size={size} label={label} onPress={onPress} disabled={disabled} testID={testID} />;
}
