import React from 'react';
import { Easing } from 'react-native';
import { Tabs } from 'expo-router';
import { useTheme } from '../../../src/theme';
import { BottomTabBar } from '../../../src/components/journal';

export default function TabsLayout() {
  const { colors, motion, reducedMotion } = useTheme();

  return (
    <Tabs
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? 'none' : 'fade',
        transitionSpec: {
          animation: 'timing',
          config: { duration: reducedMotion ? 0 : motion.duration.fast, easing: Easing.out(Easing.cubic) },
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="records" options={{ title: 'Records' }} />
      <Tabs.Screen name="ai" options={{ title: 'AI Hub' }} />
      <Tabs.Screen name="tools" options={{ title: 'Tools' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
