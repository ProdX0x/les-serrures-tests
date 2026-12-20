import { touch } from '@/theme';
import type { IconName } from './Icon';
import { PlateButton } from './Painted';

interface Props {
  label: string;
  onPress: () => void;
  icon?: IconName;
  iconAfter?: boolean;
  testID?: string;
  size?: 'large' | 'medium';
}

/** Le bouton principal : plaque d'émail turquoise sertie de bronze. */
export function PrimaryButton({ label, onPress, icon, iconAfter, testID, size = 'large' }: Props) {
  return (
    <PlateButton
      tone="email"
      height={size === 'large' ? 68 : touch.comfortable}
      big={size === 'large'}
      text={label}
      label={label}
      icon={icon}
      iconAfter={iconAfter}
      onPress={onPress}
      testID={testID}
    />
  );
}
