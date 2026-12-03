import React, { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { BookOpen, Home, LayoutGrid, MessageSquare, User } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useI18n } from '../../i18n';
import { useJournalTextStyle } from './useJournalTextStyle';

const DOCK_HEIGHT = 62;
const DOCK_GAP = 10;
const TAB_MIN_WIDTH = 44;
const DOCK_SPACING = 5;

export function useDockContentInset() {
  const { bottom } = useSafeAreaInsets();
  return bottom + DOCK_HEIGHT + DOCK_GAP + 16;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const icons = {
  index: Home,
  records: BookOpen,
  ai: MessageSquare,
  tools: LayoutGrid,
  profile: User,
};

function TabItem({
  name,
  label,
  focused,
  labelSpace,
  onPress,
  onLongPress,
}: {
  name: keyof typeof icons;
  label: string;
  focused: boolean;
  labelSpace: number;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const { colors, motion, reducedMotion } = useTheme();
  const textStyle = useJournalTextStyle();
  const Icon = icons[name];
  const selection = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    selection.value = withTiming(focused ? 1 : 0, {
      duration: reducedMotion ? 0 : motion.duration.fast,
    });
  }, [focused, motion.duration.fast, reducedMotion, selection]);

  const tabSize = useAnimatedStyle(() => ({
    flexBasis: TAB_MIN_WIDTH + selection.value * labelSpace,
  }));

  const highlight = useAnimatedStyle(() => ({ opacity: selection.value }));

  return (
    <AnimatedPressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.tab, { backgroundColor: colors.surfaceMuted }, tabSize]}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, { backgroundColor: colors.primary }, highlight]}
      />
      <Icon
        size={21}
        strokeWidth={focused ? 2.15 : 1.8}
        color={focused ? colors.onPrimary : colors.primary}
      />
    </AnimatedPressable>
  );
}

export function BottomTabBar({ state, navigation }: BottomTabBarProps) {
  const { colors, isDark, elevation } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const dockWidth = Math.min(400, width - insets.left - insets.right - 32);
  const tabCount = state.routes.length;
  const dockSpacing = (tabCount + 1) * DOCK_SPACING + 2;
  const labelSpace = Math.max(0, Math.min(54, dockWidth - tabCount * TAB_MIN_WIDTH - dockSpacing));
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardOpen) return null;

  const labels = {
    index: t('tabs.home'),
    records: t('tabs.records'),
    ai: t('tabs.ai'),
    tools: t('tabs.tools'),
    profile: t('tabs.profile'),
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.dockPosition,
        {
          left: insets.left + 16,
          right: insets.right + 16,
          bottom: insets.bottom + DOCK_GAP,
        },
      ]}
    >
      <View
        style={[
          styles.dock,
          elevation.floating(isDark),
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {state.routes.map((route, index) => {
          if (!(route.name in icons)) return null;
          const name = route.name as keyof typeof icons;
          const focused = state.index === index;

          return (
            <TabItem
              key={route.key}
              name={name}
              label={labels[name]}
              focused={focused}
              labelSpace={labelSpace}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) {
                  Haptics.selectionAsync().catch(() => {});
                  navigation.navigate(route.name, route.params);
                }
              }}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockPosition: {
    position: 'absolute',
    alignItems: 'center',
  },
  dock: {
    flexDirection: 'row',
    borderRadius: 32,
    width: '100%',
    maxWidth: 400,
    height: DOCK_HEIGHT,
    gap: DOCK_SPACING,
    padding: DOCK_SPACING,
  },
  tab: {
    flexGrow: 1,
    flexShrink: 1,
    borderRadius: 26,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 5,
  },
  label: {
    flexShrink: 1,
    fontWeight: '600',
  },
});
