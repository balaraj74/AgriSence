import React from 'react';
import { StyleSheet, Text, View, type DimensionValue, type ViewStyle } from 'react-native';
import { MotiView } from 'moti';
import { WifiOff } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useI18n } from '../../i18n';
import { useJournalTextStyle } from './useJournalTextStyle';

interface SkeletonBoxProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: ViewStyle;
}

export function SkeletonBox({
  width = '100%',
  height = 16,
  radius,
  style,
}: SkeletonBoxProps) {
  const { colors, borderRadius, reducedMotion } = useTheme();

  if (reducedMotion) {
    return (
      <View
        style={[
          {
            width,
            height,
            borderRadius: radius ?? borderRadius.tile,
            backgroundColor: colors.surfaceMuted,
          },
          style,
        ]}
      />
    );
  }

  return (
    <MotiView
      from={{ opacity: 0.45 }}
      animate={{ opacity: 0.88 }}
      transition={{
        type: 'timing',
        duration: 950,
        loop: true,
      }}
      style={[
        {
          width,
          height,
          borderRadius: radius ?? borderRadius.tile,
          backgroundColor: colors.surfaceMuted,
        },
        style,
      ]}
    />
  );
}

export function CardSkeleton({ style }: { style?: ViewStyle }) {
  const { colors, borderRadius, isDark, elevation } = useTheme();
  return (
    <View
      style={[
        styles.cardSkeleton,
        elevation.card(isDark),
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: borderRadius.card,
        },
        style,
      ]}
    >
      <SkeletonBox width={44} height={44} radius={borderRadius.tile} />
      <View style={{ flex: 1, gap: 8 }}>
        <SkeletonBox width="58%" height={16} radius={6} />
        <SkeletonBox width="84%" height={12} radius={6} />
      </View>
    </View>
  );
}

export function MetricSkeleton({ style }: { style?: ViewStyle }) {
  const { colors, borderRadius, isDark, elevation } = useTheme();
  return (
    <View
      style={[
        styles.metricSkeleton,
        elevation.card(isDark),
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: borderRadius.card,
        },
        style,
      ]}
    >
      <SkeletonBox width="55%" height={12} radius={6} />
      <SkeletonBox width="45%" height={32} radius={8} style={{ marginTop: 12 }} />
      <SkeletonBox width="70%" height={18} radius={999} style={{ marginTop: 12 }} />
    </View>
  );
}

export function ContentCrossFade({
  loading,
  skeleton,
  children,
}: {
  loading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
}) {
  const { motion } = useTheme();

  if (loading) {
    return <View>{skeleton}</View>;
  }

  return (
    <MotiView
      from={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ type: 'timing', duration: motion.duration.crossFade }}
    >
      {children}
    </MotiView>
  );
}

export function OfflineBanner({
  message,
  style,
}: {
  message?: string;
  style?: ViewStyle;
}) {
  const { colors, borderRadius } = useTheme();
  const { t } = useI18n();
  const textStyle = useJournalTextStyle();

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLiveRegion="polite"
      style={[
        styles.offlineBanner,
        {
          backgroundColor: colors.surfaceMuted,
          borderColor: colors.border,
          borderRadius: borderRadius.tile,
        },
        style,
      ]}
    >
      <WifiOff size={16} strokeWidth={1.75} color={colors.inkSecondary} />
      <Text style={[textStyle('caption'), { color: colors.inkSecondary, flex: 1 }]}>
        {message || t('common.offlineNotice')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cardSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  metricSkeleton: {
    padding: 16,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
  },
});
