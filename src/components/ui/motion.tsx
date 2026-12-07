import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

/**
 * Fades and lifts its children in. Give each block on a screen a rising `index`
 * and the screen builds itself top to bottom instead of popping in all at once.
 */
export function Reveal({
  children,
  index = 0,
  style,
}: {
  children: ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
}) {
  // Cap the delay so a long list never makes the last rows wait.
  const delay = Math.min(index, 8) * 55;
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(420).springify().damping(18)} style={style}>
      {children}
    </Animated.View>
  );
}
