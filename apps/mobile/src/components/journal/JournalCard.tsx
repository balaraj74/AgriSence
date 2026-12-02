import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useJournalTextStyle } from './useJournalTextStyle';
import { usePressFeedback } from './MotionPrimitives';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type JournalCardVariant = 'list' | 'metric' | 'feature' | 'banner';

interface JournalCardProps {
  variant?: JournalCardVariant;
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  iconTint?: string;
  trailingValue?: string;
  trailingElement?: React.ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children?: React.ReactNode;
}

export function JournalCard({
  variant = 'list',
  title,
  description,
  icon,
  iconTint,
  trailingValue,
  trailingElement,
  showChevron = false,
  onPress,
  style,
  accessibilityLabel,
  children,
}: JournalCardProps) {
  const { colors, isDark, borderRadius, elevation } = useTheme();
  const textStyle = useJournalTextStyle();
  const { scale, pressed, onPressIn, onPressOut, reducedMotion } = usePressFeedback(!onPress);

  const surfaceColor =
    variant === 'banner'
      ? isDark
        ? 'rgba(29, 62, 40, 0.84)'
        : 'rgba(225, 239, 230, 0.86)'
      : isDark
      ? 'rgba(19, 43, 29, 0.78)'
      : 'rgba(255, 255, 255, 0.82)';
  const pressedSurfaceColor =
    variant === 'banner'
      ? colors.primarySoft
      : isDark
      ? 'rgba(27, 59, 40, 0.9)'
      : 'rgba(239, 236, 227, 0.92)';
  const glassBorderColor = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(220, 214, 198, 0.92)';

  const glassGradientColors = isDark
    ? ['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.01)']
    : ['rgba(255, 255, 255, 0.95)', 'rgba(246, 245, 240, 0.55)'];

  const animStyle = useAnimatedStyle(() => ({
    transform: reducedMotion ? [] : [{ scale: scale.value }],
    backgroundColor: interpolateColor(
      pressed.value,
      [0, 1],
      [surfaceColor, pressedSurfaceColor]
    ),
  }));

  const cardShadow = elevation.card(isDark);

  const content = children ? (
    children
  ) : (
    <View style={[styles.anatomyRow, variant === 'feature' && styles.featureRow]}>
      {icon ? (
        <View
          style={[
            styles.iconTile,
            {
              backgroundColor: iconTint || colors.primarySoft,
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(31,107,59,0.12)',
              borderRadius: 22,
            },
          ]}
        >
          {icon}
        </View>
      ) : null}

      <View style={styles.textCol}>
        {title ? (
          <Text
            style={[textStyle('bodyStrong'), { color: colors.ink }]}
            numberOfLines={2}
          >
            {title}
          </Text>
        ) : null}
        {description ? (
          <Text
            style={[textStyle('caption'), { color: colors.inkSecondary, marginTop: 2 }]}
            numberOfLines={3}
          >
            {description}
          </Text>
        ) : null}
      </View>

      {trailingElement ? (
        trailingElement
      ) : trailingValue ? (
        <Text
          style={[
            textStyle('label'),
            {
              color: colors.ink,
              fontVariant: ['tabular-nums'],
            },
          ]}
          numberOfLines={1}
        >
          {trailingValue}
        </Text>
      ) : showChevron ? (
        <ChevronRight size={18} strokeWidth={1.75} color={colors.inkTertiary} />
      ) : null}
    </View>
  );

  if (!onPress) {
    return (
      <View
        style={[
          styles.cardBase,
          cardShadow,
          {
            backgroundColor: surfaceColor,
            borderColor: glassBorderColor,
            borderRadius: borderRadius.card,
          },
          style,
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={glassGradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {content}
      </View>
    );
  }

  return (
    <AnimatedPressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      style={[
        styles.cardBase,
        cardShadow,
        {
          borderColor: glassBorderColor,
          borderRadius: borderRadius.card,
        },
        animStyle,
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={glassGradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {content}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  cardBase: {
    padding: 16,
    minHeight: 48,
    overflow: 'hidden',
  },
  anatomyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureRow: {
    alignItems: 'flex-start',
  },
  iconTile: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
});
