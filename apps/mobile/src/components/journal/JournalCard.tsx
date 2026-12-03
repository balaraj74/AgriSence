import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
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
  const { colors, borderRadius, isDark } = useTheme();
  const textStyle = useJournalTextStyle();
  const { scale, pressed, onPressIn, onPressOut, reducedMotion } = usePressFeedback(!onPress);

  const surfaceColor = variant === 'banner' ? colors.primarySoft : isDark ? 'rgba(25, 42, 32, 0.35)' : 'rgba(255, 255, 255, 0.32)';
  const pressedSurfaceColor = colors.surfaceMuted;

  const animStyle = useAnimatedStyle(() => ({
    transform: reducedMotion ? [] : [{ scale: scale.value }],
    backgroundColor: interpolateColor(
      pressed.value,
      [0, 1],
      [surfaceColor, pressedSurfaceColor]
    ),
  }));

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
              borderRadius: borderRadius.tile,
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
          {
            backgroundColor: surfaceColor,
            borderColor: isDark ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.8)',
            borderRadius: borderRadius.card,
          },
          style,
        ]}
      >
        <BlurView pointerEvents="none" intensity={45} blurReductionFactor={2} experimentalBlurMethod="dimezisBlurView" tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
        <LinearGradient pointerEvents="none" colors={isDark ? ['rgba(255,255,255,0.07)', 'rgba(255,255,255,0)'] : ['rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']} style={StyleSheet.absoluteFill} />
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
        {
          borderColor: isDark ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.8)',
          borderRadius: borderRadius.card,
        },
        animStyle,
        style,
      ]}
    >
      <BlurView pointerEvents="none" intensity={45} blurReductionFactor={2} experimentalBlurMethod="dimezisBlurView" tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
        <LinearGradient pointerEvents="none" colors={isDark ? ['rgba(255,255,255,0.07)', 'rgba(255,255,255,0)'] : ['rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']} style={StyleSheet.absoluteFill} />
      {content}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  cardBase: {
    padding: 16,
    borderWidth: 1,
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
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
});
