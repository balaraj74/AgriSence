import React, { useEffect } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { useJournalTextStyle } from './useJournalTextStyle';

interface DraggableSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  style?: ViewStyle;
}

const SHEET_DISMISS_DISTANCE = 110;

export function DraggableSheet({
  visible,
  onClose,
  title,
  children,
  style,
}: DraggableSheetProps) {
  const { colors, borderRadius, motion, reducedMotion } = useTheme();
  const textStyle = useJournalTextStyle();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const translateY = useSharedValue(height);
  const scrimOpacity = useSharedValue(0);

  const close = () => {
    const duration = reducedMotion ? motion.duration.reduceFade : motion.duration.fast;
    scrimOpacity.value = withTiming(0, { duration });
    translateY.value = withTiming(height, { duration, easing: Easing.in(Easing.cubic) }, (finished) => {
      if (finished) runOnJS(onClose)();
    });
  };

  const pan = Gesture.Pan()
    .enabled(!reducedMotion)
    .activeOffsetY([-8, 8])
    .onUpdate(({ translationY }) => {
      translateY.value = translationY < 0 ? translationY * 0.12 : translationY;
    })
    .onEnd(({ translationY, velocityY }) => {
      if (translationY > SHEET_DISMISS_DISTANCE || velocityY > 650) {
        scrimOpacity.value = withTiming(0, { duration: motion.duration.fast });
        translateY.value = withTiming(height, { duration: motion.duration.fast }, (finished) => {
          if (finished) runOnJS(onClose)();
        });
      } else {
        translateY.value = withSpring(0, motion.spring);
      }
    });

  useEffect(() => {
    if (visible) {
      if (reducedMotion) {
        translateY.value = 0;
        scrimOpacity.value = withTiming(1, { duration: motion.duration.reduceFade });
      } else {
        scrimOpacity.value = withTiming(1, { duration: motion.duration.base });
        translateY.value = withSpring(0, motion.spring);
      }
    } else {
      translateY.value = height;
      scrimOpacity.value = 0;
    }
  }, [height, motion.duration.base, motion.duration.reduceFade, motion.spring, reducedMotion, scrimOpacity, translateY, visible]);

  const sheetAnim = useAnimatedStyle(() => ({
    opacity: reducedMotion ? scrimOpacity.value : 1,
    transform: reducedMotion ? [] : [{ translateY: translateY.value }],
  }));

  const scrimAnim = useAnimatedStyle(() => ({
    opacity: scrimOpacity.value,
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={close}
    >
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.scrim, { backgroundColor: colors.scrim }, scrimAnim]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss bottom sheet"
            style={StyleSheet.absoluteFill}
            onPress={close}
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderTopLeftRadius: borderRadius['3xl'],
              borderTopRightRadius: borderRadius['3xl'],
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              maxHeight: height - insets.top,
            },
            sheetAnim,
            style,
          ]}
        >
          <GestureDetector gesture={pan}>
            <View style={styles.sheetHeader}>
              {!reducedMotion ? (
                <View style={styles.handleRow}>
                  <View style={[styles.handle, { backgroundColor: colors.inkTertiary }]} />
                </View>
              ) : null}
              {title ? (
                <Text accessibilityRole="header" style={[textStyle('title2'), { color: colors.ink, marginBottom: 14 }]}>
                  {title}
                </Text>
              ) : null}
            </View>
          </GestureDetector>
          {children}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHeader: {
    minHeight: 18,
  },
  handleRow: {
    alignItems: 'center',
    paddingBottom: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
});
