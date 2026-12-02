import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useI18n } from '../../i18n';
import { useJournalTextStyle } from './useJournalTextStyle';
import { IconButton } from './Buttons';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightAction?: React.ReactNode;
  scrollY?: SharedValue<number>;
  style?: ViewStyle;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  rightAction,
  scrollY,
  style,
}: AppHeaderProps) {
  const { colors, isDark, spacing, reducedMotion } = useTheme();
  const { t } = useI18n();
  const textStyle = useJournalTextStyle();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const titleStyle = useAnimatedStyle(() => {
    if (!scrollY || reducedMotion) {
      return { transform: [{ scale: 1 }] };
    }
    const scale = interpolate(scrollY.value, [0, 56], [1, 18 / 26], Extrapolation.CLAMP);
    return {
      transform: [{ scale }],
    };
  });

  const subtitleStyle = useAnimatedStyle(() => {
    if (!scrollY || reducedMotion) {
      return { opacity: 1 };
    }
    const opacity = interpolate(scrollY.value, [0, 32], [1, 0], Extrapolation.CLAMP);
    return { opacity };
  });

  const hairlineStyle = useAnimatedStyle(() => {
    if (!scrollY) {
      return { opacity: 0 };
    }
    const opacity = interpolate(scrollY.value, [8, 40], [0, 1], Extrapolation.CLAMP);
    return { opacity };
  });

  const baseTitle = textStyle('title1');
  const baseSubtitle = textStyle('caption');

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + spacing[2],
          paddingHorizontal: spacing.screenPadding,
          backgroundColor: colors.background,
        },
        style,
      ]}
    >
      <View style={styles.row}>
        {showBack && (
          <IconButton
            accessibilityLabel={t('common.back')}
            onPress={() => router.back()}
            icon={<ArrowLeft size={20} strokeWidth={1.75} color={colors.ink} />}
            style={styles.backBtn}
          />
        )}
        <View style={styles.titleBlock}>
          <Animated.Text
            accessibilityRole="header"
            style={[baseTitle, { color: colors.ink, transformOrigin: 'left center' }, titleStyle]}
            numberOfLines={2}
          >
            {title}
          </Animated.Text>
          {subtitle ? (
            <Animated.Text
              style={[baseSubtitle, { color: colors.inkSecondary, marginTop: 2 }, subtitleStyle]}
              numberOfLines={2}
            >
              {subtitle}
            </Animated.Text>
          ) : null}
        </View>
        {rightAction ? <View style={styles.rightSlot}>{rightAction}</View> : null}
      </View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.hairline,
          { backgroundColor: isDark ? colors.border : colors.border },
          hairlineStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 12,
    position: 'relative',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
  },
  backBtn: {
    marginRight: 2,
  },
  titleBlock: {
    flex: 1,
    justifyContent: 'center',
  },
  rightSlot: {
    marginLeft: 8,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  hairline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
  },
});
