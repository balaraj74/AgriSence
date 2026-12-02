import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  BookOpen,
  Home,
  LayoutGrid,
  MessageSquare,
  User,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useI18n } from '../../i18n';
import { useJournalTextStyle } from './useJournalTextStyle';

interface TabItemViewProps {
  routeName: string;
  label: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

function getTabIcon(routeName: string, color: string, focused: boolean, size = 21) {
  const strokeWidth = focused ? 2 : 1.75;
  switch (routeName) {
    case 'index':
      return <Home size={size} strokeWidth={strokeWidth} color={color} />;
    case 'records':
      return <BookOpen size={size} strokeWidth={strokeWidth} color={color} />;
    case 'tools':
      return <LayoutGrid size={size} strokeWidth={strokeWidth} color={color} />;
    case 'ai':
      return <MessageSquare size={size} strokeWidth={strokeWidth} color={color} />;
    case 'profile':
    default:
      return <User size={size} strokeWidth={strokeWidth} color={color} />;
  }
}

function CenterAiTab({
  label,
  focused,
  onPress,
  onLongPress,
}: Omit<TabItemViewProps, 'routeName'>) {
  const { colors, elevation, isDark, motion, reducedMotion } = useTheme();
  const textStyle = useJournalTextStyle();
  const scale = useSharedValue(focused ? 1.06 : 1);

  useEffect(() => {
    if (reducedMotion) {
      scale.value = 1;
      return;
    }
    scale.value = withSpring(focused ? 1.06 : 1, motion.spring);
  }, [focused, motion.spring, reducedMotion, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={styles.centerSlot}
    >
      <Animated.View
        style={[
          styles.centerOrb,
          elevation.floating(isDark),
          {
            backgroundColor: focused ? colors.primaryPressed : colors.primary,
            borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.85)',
          },
          animStyle,
        ]}
      >
        <MessageSquare size={22} strokeWidth={2} color={colors.onPrimary} />
      </Animated.View>
      <Animated.Text
        style={[
          textStyle('caption'),
          {
            color: focused ? colors.primary : colors.inkSecondary,
            marginTop: 2,
          },
        ]}
        numberOfLines={1}
      >
        {label}
      </Animated.Text>
    </Pressable>
  );
}

function TabItemView({
  routeName,
  label,
  focused,
  onPress,
  onLongPress,
}: TabItemViewProps) {
  const { colors, borderRadius, motion, reducedMotion } = useTheme();
  const textStyle = useJournalTextStyle();

  const iconScale = useSharedValue(focused ? 1.08 : 1);
  const labelOpacity = useSharedValue(focused ? 1 : 0.72);

  useEffect(() => {
    if (reducedMotion) {
      iconScale.value = 1;
      labelOpacity.value = withTiming(focused ? 1 : 0.72, {
        duration: motion.duration.reduceFade,
      });
      return;
    }
    iconScale.value = withSpring(focused ? 1.08 : 1, motion.spring);
    labelOpacity.value = withTiming(focused ? 1 : 0.72, {
      duration: motion.duration.fast,
    });
  }, [
    focused,
    iconScale,
    labelOpacity,
    motion.duration.fast,
    motion.duration.reduceFade,
    motion.spring,
    reducedMotion,
  ]);

  const iconAnim = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const labelAnim = useAnimatedStyle(() => ({
    opacity: labelOpacity.value,
  }));

  const tint = focused ? colors.primary : colors.inkSecondary;

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={styles.tabBtn}
    >
      <View
        style={[
          styles.tabIconWrap,
          {
            backgroundColor: focused ? colors.primarySoft : 'transparent',
            borderRadius: borderRadius.pill,
          },
        ]}
      >
        <Animated.View style={iconAnim}>{getTabIcon(routeName, tint, focused)}</Animated.View>
      </View>
      <Animated.Text
        style={[textStyle('caption'), { color: tint, marginTop: 2 }, labelAnim]}
        numberOfLines={1}
      >
        {label}
      </Animated.Text>
    </Pressable>
  );
}

export function BottomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();

  const getTabTitle = (name: string, fallback?: string) => {
    switch (name) {
      case 'index':
        return t('tabs.home');
      case 'records':
        return t('tabs.records');
      case 'tools':
        return t('tabs.tools');
      case 'ai':
        return t('tabs.ai');
      case 'profile':
        return t('tabs.profile');
      default:
        return fallback || name;
    }
  };

  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <View
      style={[
        styles.dock,
        {
          backgroundColor: isDark ? '#0D2417' : colors.surface,
          borderTopColor: colors.border,
          paddingBottom: bottomPad,
        },
      ]}
    >
      <View style={styles.track}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key] ?? {};
          const focused = state.index === index;
          const label = getTabTitle(route.name, options?.title);

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          if (route.name === 'ai') {
            return (
              <CenterAiTab
                key={route.key}
                label={label}
                focused={focused}
                onPress={onPress}
                onLongPress={onLongPress}
              />
            );
          }

          return (
            <TabItemView
              key={route.key}
              routeName={route.name}
              label={label}
              focused={focused}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    borderTopWidth: 1,
    paddingTop: 6,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    minHeight: 56,
    paddingHorizontal: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  tabIconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 58,
  },
  centerOrb: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    marginTop: -18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
