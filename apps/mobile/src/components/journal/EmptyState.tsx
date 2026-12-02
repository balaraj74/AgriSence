import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../theme';
import { useJournalTextStyle } from './useJournalTextStyle';
import { PrimaryButton } from './Buttons';
import { JournalCard } from './JournalCard';

type IllustrationKind = 'field' | 'crop' | 'journal';

interface EmptyStateProps {
  illustration?: IllustrationKind;
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
}

function EmptyIllustration({ kind }: { kind: IllustrationKind }) {
  const { colors } = useTheme();
  const green = colors.primary;
  const wheat = colors.accent;

  if (kind === 'crop') {
    return (
      <Svg width={64} height={64} viewBox="0 0 64 64" fill="none">
        <Circle cx={32} cy={32} r={24} stroke={colors.border} strokeWidth={1.75} />
        <Path
          d="M32 48V24"
          stroke={green}
          strokeWidth={1.75}
          strokeLinecap="round"
        />
        <Path
          d="M32 34C32 27 38 21 46 20C45 28 39 34 32 34Z"
          stroke={green}
          strokeWidth={1.75}
          strokeLinejoin="round"
        />
        <Path
          d="M32 28C32 22 27 17 20 16C21 23 26 28 32 28Z"
          stroke={wheat}
          strokeWidth={1.75}
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (kind === 'journal') {
    return (
      <Svg width={64} height={64} viewBox="0 0 64 64" fill="none">
        <Rect
          x={14}
          y={10}
          width={36}
          height={44}
          rx={8}
          stroke={green}
          strokeWidth={1.75}
        />
        <Path
          d="M23 22H41M23 30H41M23 38H34"
          stroke={wheat}
          strokeWidth={1.75}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  // 'field' default
  return (
    <Svg width={64} height={64} viewBox="0 0 64 64" fill="none">
      <Path
        d="M12 44L22 20H46L52 44H12Z"
        stroke={green}
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
      <Path
        d="M18 36C24 31 32 31 48 36"
        stroke={wheat}
        strokeWidth={1.75}
        strokeLinecap="round"
      />
      <Circle cx={22} cy={20} r={3} stroke={wheat} strokeWidth={1.75} />
      <Circle cx={46} cy={20} r={3} stroke={wheat} strokeWidth={1.75} />
    </Svg>
  );
}

export function EmptyState({
  illustration = 'field',
  title,
  description,
  actionLabel,
  onActionPress,
  style,
}: EmptyStateProps) {
  const { colors } = useTheme();
  const textStyle = useJournalTextStyle();

  return (
    <JournalCard style={style}>
      <View style={styles.wrap}>
        <EmptyIllustration kind={illustration} />
        <Text
          style={[textStyle('title2'), { color: colors.ink, textAlign: 'center', marginTop: 12 }]}
        >
          {title}
        </Text>
        <Text
          style={[
            textStyle('body'),
            { color: colors.inkSecondary, textAlign: 'center', marginTop: 6 },
          ]}
        >
          {description}
        </Text>
        {actionLabel && onActionPress ? (
          <PrimaryButton
            label={actionLabel}
            onPress={onActionPress}
            style={{ marginTop: 16, minWidth: 168 }}
          />
        ) : null}
      </View>
    </JournalCard>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
});
