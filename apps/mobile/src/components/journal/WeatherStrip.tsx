import React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import {
  Cloud,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useJournalTextStyle } from './useJournalTextStyle';

export interface WeatherDaySummary {
  id: number;
  day: string;
  temp: number | null;
  weatherCode?: number;
  isToday?: boolean;
}

export function renderWmoIcon(
  code: number | undefined,
  size: number,
  color: string
) {
  if (code === undefined || code === null || code === 0) {
    return <Sun size={size} strokeWidth={1.75} color={color} />;
  }
  if (code >= 1 && code <= 3) {
    return <CloudSun size={size} strokeWidth={1.75} color={color} />;
  }
  if (code >= 45 && code <= 48) {
    return <Cloud size={size} strokeWidth={1.75} color={color} />;
  }
  if (
    code === 71 ||
    code === 73 ||
    code === 75 ||
    code === 77 ||
    code === 85 ||
    code === 86
  ) {
    return <CloudSnow size={size} strokeWidth={1.75} color={color} />;
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) {
    return <CloudRain size={size} strokeWidth={1.75} color={color} />;
  }
  return <Cloud size={size} strokeWidth={1.75} color={color} />;
}

interface DayPillProps {
  day: WeatherDaySummary;
  active: boolean;
  onPress: () => void;
  inverted?: boolean;
}

export function DayPill({ day, active, onPress, inverted = true }: DayPillProps) {
  const { colors, borderRadius, isDark } = useTheme();
  const textStyle = useJournalTextStyle();

  const activeInvertedBg = isDark ? colors.primary : colors.accent;
  const activeInvertedText = isDark ? colors.onPrimary : colors.onAccent;

  const textColor = inverted
    ? active
      ? activeInvertedText
      : '#F6F5F0'
    : active
    ? colors.onAccent
    : colors.ink;

  const bgColor = inverted
    ? active
      ? activeInvertedBg
      : 'rgba(255, 255, 255, 0.14)'
    : active
    ? colors.accent
    : 'rgba(239, 236, 227, 0.85)';

  const borderColor = inverted
    ? active
      ? activeInvertedBg
      : 'rgba(255, 255, 255, 0.22)'
    : active
    ? colors.accent
    : colors.border;

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`${day.day} ${day.temp !== null ? `${day.temp} degrees` : ''}`}
      style={[
        styles.dayPill,
        {
          backgroundColor: bgColor,
          borderColor,
          borderRadius: borderRadius.tile,
        },
      ]}
    >
      <Text
        style={[textStyle('caption'), { color: textColor }]}
        numberOfLines={1}
      >
        {day.day}
      </Text>
      {renderWmoIcon(day.weatherCode, 18, textColor)}
      <Text
        style={[
          textStyle('label'),
          { color: textColor, fontVariant: ['tabular-nums'] },
        ]}
        numberOfLines={1}
      >
        {day.temp !== null ? `${day.temp}°` : '--'}
      </Text>
      {day.isToday ? (
        <View
          style={[
            styles.todayDot,
            {
              backgroundColor: active
                ? inverted
                  ? isDark
                    ? colors.onPrimary
                    : '#FFFFFF'
                  : '#FFFFFF'
                : textColor,
            },
          ]}
        />
      ) : (
        <View style={styles.todayDotSpacer} />
      )}
    </Pressable>
  );
}

interface WeatherStripProps {
  days: WeatherDaySummary[];
  selectedId: number;
  onSelect: (id: number) => void;
  inverted?: boolean;
  style?: ViewStyle;
}

export function WeatherStrip({
  days,
  selectedId,
  onSelect,
  inverted = true,
  style,
}: WeatherStripProps) {
  return (
    <View style={[styles.stripRow, style]}>
      {days.map((d) => (
        <DayPill
          key={d.id}
          day={d}
          active={d.id === selectedId}
          onPress={() => onSelect(d.id)}
          inverted={inverted}
        />
      ))}
    </View>
  );
}

/**
 * Low-opacity botanical wheat watermark texture for the Weather Card top-right corner.
 */
export function WheatCornerTexture({ color }: { color: string }) {
  return (
    <View pointerEvents="none" style={styles.wheatCorner}>
      <Svg width={120} height={120} viewBox="0 0 120 120" fill="none">
        <Path
          d="M92 14C78 36 66 64 56 106"
          stroke={color}
          strokeWidth={1.75}
          strokeLinecap="round"
        />
        <Path
          d="M84 28C70 28 60 36 58 46C70 46 80 38 84 28Z"
          stroke={color}
          strokeWidth={1.75}
        />
        <Path
          d="M74 48C60 48 50 56 48 66C60 66 70 58 74 48Z"
          stroke={color}
          strokeWidth={1.75}
        />
        <Path
          d="M66 68C52 68 42 76 40 86C52 86 62 78 66 68Z"
          stroke={color}
          strokeWidth={1.75}
        />
        <Path
          d="M90 38C98 44 102 54 96 64C88 58 84 48 90 38Z"
          stroke={color}
          strokeWidth={1.75}
        />
        <Path
          d="M80 58C88 64 92 74 86 84C78 78 74 68 80 58Z"
          stroke={color}
          strokeWidth={1.75}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  stripRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 6,
  },
  dayPill: {
    flex: 1,
    minWidth: 0,
    minHeight: 74,
    paddingHorizontal: 4,
    paddingVertical: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  todayDotSpacer: {
    width: 4,
    height: 4,
  },
  wheatCorner: {
    position: 'absolute',
    top: -10,
    right: -12,
    opacity: 0.14,
  },
});
