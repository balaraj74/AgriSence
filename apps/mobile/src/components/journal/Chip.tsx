import React from 'react';
import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useTheme } from '../../theme';
import { useJournalTextStyle } from './useJournalTextStyle';
import { usePressFeedback } from './MotionPrimitives';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  style,
  accessibilityLabel,
}: ChipProps) {
  const { colors, borderRadius } = useTheme();
  const textStyle = useJournalTextStyle();
  const { scale, onPressIn, onPressOut, reducedMotion } = usePressFeedback(!onPress);

  const animStyle = useAnimatedStyle(() => ({
    transform: reducedMotion ? [] : [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={!onPress}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={onPress ? { selected } : undefined}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          borderRadius: borderRadius.pill,
        },
        animStyle,
        style,
      ]}
    >
      {icon}
      <Text
        style={[
          textStyle('label'),
          { color: selected ? colors.primary : colors.inkSecondary },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
