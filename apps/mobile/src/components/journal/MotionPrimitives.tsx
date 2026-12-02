import React, { useEffect, useState } from 'react';
import { Text, View, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * Shared Reanimated spring scale & pressed-tint progress hook for interactive cards and chips.
 */
export function usePressFeedback(disabled?: boolean) {
  const { motion, reducedMotion } = useTheme();
  const scale = useSharedValue(1);
  const pressed = useSharedValue(0);

  const onPressIn = () => {
    if (disabled) return;
    if (reducedMotion) {
      pressed.value = withTiming(1, { duration: motion.duration.reduceFade });
      return;
    }
    scale.value = withSpring(0.97, motion.spring);
    pressed.value = withTiming(1, { duration: motion.duration.instant });
  };

  const onPressOut = () => {
    if (reducedMotion) {
      pressed.value = withTiming(0, { duration: motion.duration.reduceFade });
      return;
    }
    scale.value = withSpring(1, motion.spring);
    pressed.value = withTiming(0, { duration: motion.duration.fast });
  };

  return { scale, pressed, onPressIn, onPressOut, reducedMotion };
}

interface StaggerEntranceProps {
  index?: number;
  children: React.ReactNode;
  style?: ViewStyle;
}

/**
 * Slides items subtly up (12 dp -> 0) with 40 ms stagger (max 8 items), or 120 ms fade when Reduce Motion is active.
 */
export function StaggerEntrance({ index = 0, children, style }: StaggerEntranceProps) {
  const { motion, reducedMotion } = useTheme();
  const cappedIndex = Math.min(index, motion.duration.maxStaggerItems - 1);
  const progress = useSharedValue(0);

  useEffect(() => {
    const delayMs = reducedMotion ? 0 : cappedIndex * motion.duration.staggerStep;
    const durationMs = reducedMotion ? motion.duration.reduceFade : motion.duration.base;
    progress.value = withDelay(
      delayMs,
      withTiming(1, {
        duration: durationMs,
        easing: Easing.bezier(...motion.easing.decelerate),
      })
    );
  }, [cappedIndex, motion, progress, reducedMotion]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: reducedMotion ? [] : [{ translateY: (1 - progress.value) * 12 }],
  }));

  return <Animated.View style={[animStyle, style]}>{children}</Animated.View>;
}

interface AnimatedNumberProps {
  value: number;
  format?: (val: number) => string;
  style?: TextStyle;
}

/**
 * Counts smoothly up from previous numeric value over 600 ms, or cross-fades under Reduce Motion.
 */
export function AnimatedNumber({ value, format, style }: AnimatedNumberProps) {
  const { motion, reducedMotion } = useTheme();
  const [display, setDisplay] = useState(value);
  const prevValueRef = React.useRef(value);
  const fade = useSharedValue(1);

  useEffect(() => {
    const startVal = prevValueRef.current;
    prevValueRef.current = value;

    if (reducedMotion || startVal === value) {
      fade.value = 0.6;
      fade.value = withTiming(1, { duration: motion.duration.reduceFade });
      setDisplay(value);
      return;
    }

    const startTime = Date.now();
    const duration = motion.duration.countUp;
    let frameId = 0;

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startVal + (value - startVal) * eased);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [fade, motion.duration.countUp, motion.duration.reduceFade, reducedMotion, value]);

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
  }));

  const text = format ? format(display) : String(Math.round(display));
  return (
    <Animated.Text style={[style, fadeStyle]}>
      <Text style={style}>{text}</Text>
    </Animated.Text>
  );
}

interface AnimatedCheckmarkProps {
  size?: number;
  color?: string;
}

/**
 * Draws a checkmark path over 280 ms for save/scan confirmations.
 */
export function AnimatedCheckmark({ size = 20, color }: AnimatedCheckmarkProps) {
  const { colors, motion, reducedMotion } = useTheme();
  const strokeColor = color ?? colors.success;
  const pathLength = 26;
  const dashOffset = useSharedValue(reducedMotion ? 0 : pathLength);

  useEffect(() => {
    if (reducedMotion) {
      dashOffset.value = 0;
      return;
    }
    dashOffset.value = withTiming(0, {
      duration: motion.duration.checkmarkDraw,
      easing: Easing.bezier(...motion.easing.decelerate),
    });
  }, [dashOffset, motion, reducedMotion]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: dashOffset.value,
  }));

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <AnimatedPath
        d="M5 13l4.5 4.5L19 7"
        stroke={strokeColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={pathLength}
        animatedProps={animatedProps}
      />
    </Svg>
  );
}

interface LeafPullToRefreshProps {
  refreshing: boolean;
  label?: string;
}

/**
 * Custom Field Journal SVG sprout indicator used for refresh status without emojis.
 */
export function LeafPullToRefresh({ refreshing, label }: LeafPullToRefreshProps) {
  const { colors, reducedMotion } = useTheme();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!refreshing || reducedMotion) {
      pulse.value = withTiming(1, { duration: 120 });
      return;
    }
    pulse.value = withRepeat(withTiming(1.08, { duration: 550 }), -1, true);
  }, [pulse, reducedMotion, refreshing]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  if (!refreshing) return null;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label || 'Refreshing farm data'}
      style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 8 }}
    >
      <Animated.View style={iconStyle}>
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 20V11"
            stroke={colors.primary}
            strokeWidth={1.75}
            strokeLinecap="round"
          />
          <Path
            d="M12 13C12 9.5 14.5 6.5 19 6C18.5 10.5 15.5 13 12 13Z"
            stroke={colors.primary}
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M12 11C12 8.2 10 5.5 6 5C6.5 8.8 9 11 12 11Z"
            stroke={colors.accent}
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
