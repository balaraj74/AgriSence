import React, { useMemo } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Canvas, Path as SkiaPath, Skia } from '@shopify/react-native-skia';
import { useTheme } from '../../theme';
import { useJournalTextStyle } from './useJournalTextStyle';
import { JournalCard } from './JournalCard';
import { AnimatedNumber } from './MotionPrimitives';

interface MetricCardProps {
  label: string;
  numericValue?: number | null;
  formatValue?: (val: number) => string;
  valueText?: string | null;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  sparkline?: number[];
  emptyHint?: string;
  icon?: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
}

const SPARKLINE_WIDTH = 72;
const SPARKLINE_HEIGHT = 28;

export function MetricCard({
  label,
  numericValue,
  formatValue,
  valueText,
  delta,
  deltaTone = 'neutral',
  sparkline,
  emptyHint,
  icon,
  onPress,
  style,
}: MetricCardProps) {
  const { colors, borderRadius, isDark } = useTheme();
  const textStyle = useJournalTextStyle();

  const hasNumeric = typeof numericValue === 'number' && !Number.isNaN(numericValue);
  const hasText = typeof valueText === 'string' && valueText.trim().length > 0;
  const hasValue = hasNumeric || hasText;

  const skiaPath = useMemo(() => {
    if (!sparkline || sparkline.length < 2) return null;
    const minVal = Math.min(...sparkline);
    const maxVal = Math.max(...sparkline);
    const span = Math.max(maxVal - minVal, 1e-4);
    const path = Skia.Path.Make();
    sparkline.forEach((pt, idx) => {
      const x = (idx / (sparkline.length - 1)) * (SPARKLINE_WIDTH - 4) + 2;
      const y =
        SPARKLINE_HEIGHT -
        5 -
        ((pt - minVal) / span) * (SPARKLINE_HEIGHT - 10);
      if (idx === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    });
    return path;
  }, [sparkline]);

  const deltaColor =
    deltaTone === 'positive'
      ? colors.success
      : deltaTone === 'negative'
      ? colors.danger
      : colors.inkSecondary;

  const deltaBg =
    deltaTone === 'positive'
      ? colors.primarySoft
      : deltaTone === 'negative'
      ? colors.surfaceMuted
      : colors.surfaceMuted;

  return (
    <JournalCard
      variant="metric"
      onPress={onPress}
      accessibilityLabel={label}
      style={[styles.cardFlex, style]}
    >
      <View style={styles.innerFlex}>
        <View style={styles.topRow}>
        <Text
          style={[textStyle('caption'), { color: colors.inkSecondary, flex: 1 }]}
          numberOfLines={2}
        >
          {label}
        </Text>
        {icon ? (
          <View
            style={[
              styles.miniIcon,
              {
                backgroundColor: isDark ? colors.primarySoft : colors.primarySoft,
                borderColor: isDark ? 'rgba(118, 189, 59, 0.36)' : 'rgba(31, 107, 59, 0.14)',
              },
            ]}
          >
            {icon}
          </View>
        ) : null}
      </View>

      <View style={styles.valueWrap}>
        {hasNumeric ? (
          <AnimatedNumber
            value={numericValue}
            format={formatValue}
            style={{
              ...textStyle('metric'),
              fontSize: 32,
              lineHeight: 36,
              color: colors.ink,
            }}
          />
        ) : hasText ? (
          <Text
            style={[
              textStyle('metric'),
              { fontSize: 28, lineHeight: 34, color: colors.ink },
            ]}
            numberOfLines={1}
          >
            {valueText}
          </Text>
        ) : (
          <Text
            style={[
              textStyle('metric'),
              { fontSize: 32, lineHeight: 36, color: colors.inkTertiary },
            ]}
          >
            —
          </Text>
        )}
      </View>

      {!hasValue && emptyHint ? (
        <Text
          style={[textStyle('caption'), { color: colors.inkTertiary, marginTop: 4 }]}
          numberOfLines={2}
        >
          {emptyHint}
        </Text>
      ) : (
        <View style={styles.bottomRow}>
          {delta ? (
            <View
              style={[
                styles.deltaChip,
                { backgroundColor: deltaBg, borderRadius: borderRadius.pill },
              ]}
            >
              <Text
                style={[
                  textStyle('caption'),
                  { color: deltaColor, fontVariant: ['tabular-nums'] },
                ]}
                numberOfLines={1}
              >
                {delta}
              </Text>
            </View>
          ) : (
            <View />
          )}

          {skiaPath ? (
            <Canvas style={styles.sparkCanvas}>
              <SkiaPath
                path={skiaPath}
                style="stroke"
                strokeWidth={2}
                strokeCap="round"
                strokeJoin="round"
                color={colors.primary}
              />
            </Canvas>
          ) : null}
        </View>
      )}
      </View>
    </JournalCard>
  );
}

const styles = StyleSheet.create({
  cardFlex: {
    minHeight: 150,
  },
  innerFlex: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  miniIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  valueWrap: {
    marginTop: 10,
  },
  bottomRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 28,
    gap: 8,
  },
  deltaChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  sparkCanvas: {
    width: SPARKLINE_WIDTH,
    height: SPARKLINE_HEIGHT,
  },
});
