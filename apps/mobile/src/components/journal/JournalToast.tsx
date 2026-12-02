import React, { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, RefreshCw } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useI18n } from '../../i18n';
import { useJournalTextStyle } from './useJournalTextStyle';
import { AnimatedCheckmark } from './MotionPrimitives';
import { JournalCard } from './JournalCard';
import { SecondaryButton } from './Buttons';

interface JournalToastProps {
  visible: boolean;
  message: string;
  tone?: 'success' | 'info' | 'danger';
  onDismiss?: () => void;
  durationMs?: number;
}

export function JournalToast({
  visible,
  message,
  tone = 'success',
  onDismiss,
  durationMs = 2600,
}: JournalToastProps) {
  const { colors, isDark, borderRadius, elevation, motion, reducedMotion } = useTheme();
  const textStyle = useJournalTextStyle();
  const insets = useSafeAreaInsets();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!visible) {
      progress.value = withTiming(0, { duration: motion.duration.fast });
      return;
    }
    AccessibilityInfo.announceForAccessibility(message);
    progress.value = withTiming(1, {
      duration: reducedMotion ? motion.duration.reduceFade : motion.duration.base,
    });
    if (onDismiss && durationMs > 0) {
      const timer = setTimeout(onDismiss, durationMs);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [durationMs, message, motion.duration.base, motion.duration.fast, motion.duration.reduceFade, onDismiss, progress, reducedMotion, visible]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: reducedMotion ? [] : [{ translateY: (1 - progress.value) * 20 }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.toastWrap,
        {
          bottom: Math.max(insets.bottom, 16) + 72,
        },
        animStyle,
      ]}
    >
      <View
        style={[
          styles.toastCard,
          elevation.floating(isDark),
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: borderRadius.pill,
          },
        ]}
      >
        {tone === 'success' ? (
          <AnimatedCheckmark size={18} color={colors.success} />
        ) : (
          <AlertCircle
            size={18}
            strokeWidth={1.75}
            color={tone === 'danger' ? colors.danger : colors.info}
          />
        )}
        <Text
          style={[textStyle('label'), { color: colors.ink, flexShrink: 1 }]}
          numberOfLines={2}
        >
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}

interface InlineErrorProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: ViewStyle;
}

export function InlineError({
  message,
  onRetry,
  retryLabel,
  style,
}: InlineErrorProps) {
  const { colors, borderRadius } = useTheme();
  const { t } = useI18n();
  const textStyle = useJournalTextStyle();

  return (
    <JournalCard style={style}>
      <View style={styles.errorRow} accessibilityLiveRegion="polite">
        <View
          style={[
            styles.errorIconBox,
            { backgroundColor: colors.surfaceMuted, borderRadius: borderRadius.tile },
          ]}
        >
          <AlertCircle size={20} strokeWidth={1.75} color={colors.danger} />
        </View>
        <Text style={[textStyle('body'), { color: colors.ink, flex: 1 }]}>
          {message}
        </Text>
      </View>
      {onRetry ? (
        <SecondaryButton
          label={retryLabel || t('common.retry')}
          onPress={onRetry}
          icon={<RefreshCw size={16} strokeWidth={1.75} color={colors.ink} />}
          style={{ marginTop: 12 }}
        />
      ) : null}
    </JournalCard>
  );
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 50,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    maxWidth: 420,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  errorIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
