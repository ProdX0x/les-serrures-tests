import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { haptic } from '@/services/haptics';
import { playSound } from '@/services/sound';
import { motion } from '@/theme';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  /** Son et vibration au toucher (désactivable pour les boutons de jeu qui ont leurs propres retours). */
  feedback?: boolean;
  /** Style de la zone tactile elle-même (par exemple flex: 1 dans une rangée). */
  outerStyle?: StyleProp<ViewStyle>;
}

/** Zone tactile avec micro-animation (enfoncement), vibration légère et petit son. */
export function Pressy({
  style,
  outerStyle,
  children,
  onPressIn,
  onPressOut,
  onPress,
  feedback = true,
  disabled,
  ...rest
}: Props) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: disabled ? 0.45 : 1 }));
  return (
    <Pressable
      {...rest}
      style={outerStyle}
      disabled={disabled}
      onPressIn={(e) => {
        if (!reduce) s.set(withTiming(0.95, { duration: motion.tap }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.set(withTiming(1, { duration: motion.quick }));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (feedback) {
          haptic('tap');
          playSound('tap');
        }
        onPress?.(e);
      }}>
      <Animated.View style={[style, a]}>{children}</Animated.View>
    </Pressable>
  );
}
