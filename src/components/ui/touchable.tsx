import * as Haptics from 'expo-haptics';
import { Platform, Pressable, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type HapticKind = 'none' | 'tick' | 'tap';

export function haptic(kind: HapticKind = 'tick') {
  if (Platform.OS === 'web' || kind === 'none') return;
  // Fire and forget: a device without a vibration motor must never break a tap.
  (kind === 'tap'
    ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    : Haptics.selectionAsync()
  ).catch(() => {});
}

export type PressProps = PressableProps & {
  /** Kept so older `<TouchableOpacity activeOpacity>` call sites still type-check. Ignored. */
  activeOpacity?: number;
  /** How far the element shrinks while a finger is down. 1 = no shrink. */
  pressedScale?: number;
  /** Small vibration on press. Off by default so only deliberate controls buzz. */
  haptic?: HapticKind;
  /** Android material ripple on top of the press animation. */
  ripple?: boolean | string;
};

/**
 * The one tappable used across the app. A spring "squish" on press (like a native
 * Material 3 component), optional haptics and optional Android ripple.
 * `TouchableOpacity` below is a drop-in alias so existing screens pick this up.
 */
export function Press({
  pressedScale = 0.97, haptic: hapticKind = 'none', ripple, onPressIn, onPressOut, onPress, style, disabled, ...rest }: PressProps) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      disabled={disabled}
      android_ripple={
        ripple && Platform.OS === 'android'
          ? { color: typeof ripple === 'string' ? ripple : 'rgba(81,59,198,0.12)', foreground: true }
          : undefined
      }
      onPressIn={(e) => {
        scale.set(withSpring(pressedScale, { damping: 18, stiffness: 420, mass: 0.6 }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, { damping: 14, stiffness: 320, mass: 0.6 }));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        haptic(hapticKind);
        onPress?.(e);
      }}
      // Pressable's style callback form is not used in this codebase, so a plain value is enough.
      style={[style as object, animated]}
      {...rest}
    />
  );
}

/** Drop-in replacement for react-native's TouchableOpacity. */
export const TouchableOpacity = Press;
