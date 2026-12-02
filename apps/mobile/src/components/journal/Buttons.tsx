import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme';
import { useJournalTextStyle } from './useJournalTextStyle';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface BaseButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  accessibilityLabel?: string;
  haptic?: boolean;
}

function usePressMotion(disabled?: boolean, loading?: boolean, haptic = false) {
  const { motion, reducedMotion } = useTheme();
  const scale = useSharedValue(1);
  const pressedState = useSharedValue(0);

  const isInactive = Boolean(disabled || loading);

  const onPressIn = () => {
    if (isInactive) return;
    if (reducedMotion) {
      pressedState.value = withTiming(1, { duration: motion.duration.reduceFade });
      return;
    }
    scale.value = withSpring(0.97, motion.spring);
    pressedState.value = withTiming(1, { duration: motion.duration.instant });
  };

  const onPressOut = () => {
    if (reducedMotion) {
      pressedState.value = withTiming(0, { duration: motion.duration.reduceFade });
      return;
    }
    scale.value = withSpring(1, motion.spring);
    pressedState.value = withTiming(0, { duration: motion.duration.fast });
  };

  const handlePress = (cb: () => void) => {
    if (isInactive) return;
    if (haptic) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    cb();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: reducedMotion ? [] : [{ scale: scale.value }],
  }));

  return { onPressIn, onPressOut, handlePress, animatedStyle, isInactive, pressedState };
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  loading,
  icon,
  style,
  accessibilityLabel,
  haptic = true,
}: BaseButtonProps) {
  const { colors, borderRadius } = useTheme();
  const textStyle = useJournalTextStyle();
  const { onPressIn, onPressOut, handlePress, animatedStyle, isInactive } = usePressMotion(
    disabled,
    loading,
    haptic
  );

  return (
    <AnimatedPressable
      onPress={() => handlePress(onPress)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: isInactive, busy: Boolean(loading) }}
      style={[
        styles.pillBtn,
        {
          backgroundColor: colors.primary,
          borderRadius: borderRadius.pill,
          opacity: isInactive ? 0.55 : 1,
        },
        animatedStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.onPrimary} />
      ) : (
        <View style={styles.innerRow}>
          {icon}
          <Text
            style={[
              textStyle('bodyStrong'),
              { color: colors.onPrimary },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>
      )}
    </AnimatedPressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled,
  loading,
  icon,
  style,
  accessibilityLabel,
}: BaseButtonProps) {
  const { colors, borderRadius } = useTheme();
  const textStyle = useJournalTextStyle();
  const { onPressIn, onPressOut, handlePress, animatedStyle, isInactive } = usePressMotion(
    disabled,
    loading,
    false
  );

  return (
    <AnimatedPressable
      onPress={() => handlePress(onPress)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: isInactive, busy: Boolean(loading) }}
      style={[
        styles.pillBtn,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: borderRadius.pill,
          opacity: isInactive ? 0.55 : 1,
        },
        animatedStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <View style={styles.innerRow}>
          {icon}
          <Text
            style={[
              textStyle('bodyStrong'),
              { color: colors.ink },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>
      )}
    </AnimatedPressable>
  );
}

export function TextButton({
  label,
  onPress,
  disabled,
  loading,
  icon,
  style,
  accessibilityLabel,
}: BaseButtonProps) {
  const { colors } = useTheme();
  const textStyle = useJournalTextStyle();
  const { onPressIn, onPressOut, handlePress, animatedStyle, isInactive } = usePressMotion(
    disabled,
    loading,
    false
  );

  return (
    <AnimatedPressable
      onPress={() => handlePress(onPress)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: isInactive }}
      style={[styles.textBtn, { opacity: isInactive ? 0.5 : 1 }, animatedStyle, style]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <View style={styles.innerRow}>
          <Text style={[textStyle('label'), { color: colors.primary }]} numberOfLines={1}>
            {label}
          </Text>
          {icon}
        </View>
      )}
    </AnimatedPressable>
  );
}

interface IconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
  variant?: 'surface' | 'muted' | 'primary';
  style?: ViewStyle;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  disabled,
  variant = 'surface',
  style,
}: IconButtonProps) {
  const { colors, borderRadius } = useTheme();
  const { onPressIn, onPressOut, handlePress, animatedStyle, isInactive } = usePressMotion(
    disabled,
    false,
    false
  );

  const bgColor =
    variant === 'primary'
      ? colors.primary
      : variant === 'muted'
      ? colors.surfaceMuted
      : colors.surface;

  return (
    <AnimatedPressable
      onPress={() => handlePress(onPress)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isInactive }}
      style={[
        styles.iconBtn,
        {
          backgroundColor: bgColor,
          borderColor: variant === 'primary' ? colors.primary : colors.border,
          borderWidth: variant === 'muted' ? 0 : 1,
          borderRadius: borderRadius.pill,
          opacity: isInactive ? 0.5 : 1,
        },
        animatedStyle,
        style,
      ]}
    >
      {icon}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  pillBtn: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBtn: {
    minHeight: 48,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
