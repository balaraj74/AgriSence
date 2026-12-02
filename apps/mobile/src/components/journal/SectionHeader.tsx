import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useI18n } from '../../i18n';
import { useJournalTextStyle } from './useJournalTextStyle';
import { TextButton } from './Buttons';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
}

export function SectionHeader({
  title,
  actionLabel,
  onActionPress,
  style,
}: SectionHeaderProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const textStyle = useJournalTextStyle();

  return (
    <View style={[styles.row, style]}>
      <Text
        accessibilityRole="header"
        style={[textStyle('title2'), { color: colors.ink, flex: 1 }]}
        numberOfLines={2}
      >
        {title}
      </Text>
      {onActionPress && (
        <TextButton
          label={actionLabel || t('common.seeAll')}
          onPress={onActionPress}
          icon={<ChevronRight size={16} strokeWidth={1.75} color={colors.primary} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
