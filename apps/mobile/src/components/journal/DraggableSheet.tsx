import React, { useEffect } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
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

  const translateY = useSharedValue(360);
  const scrimOpacity = useSharedValue(0);

  const pan = Gesture.Pan()
    .onUpdate((event) => {
      if (event.translationY < 0) {
        // Gentle upward rubber-banding
        translateY.value = event.translationY * 0.18;
      } else {
        translateY.value = event.translationY;
      }
    })
    .onEnd((event) => {
      const shouldClose =
        event.translationY > SHEET_DISMISS_DISTANCE || event.velocityY > 650;
      if (shouldClose) {
        scrimOpacity.value = withTiming(0, { duration: motion.duration.fast });
        translateY.value = withTiming(420, { duration: motion.duration.fast }, (finished) => {
          if (finished) {
            runOnJS(onClose)();
          }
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
      translateY.value = 360;
      scrimOpacity.value = 0;
    }
  }, [motion.duration.base, motion.duration.reduceFade, motion.spring, reducedMotion, scrimOpacity, translateY, visible]);

  const sheetAnim = useAnimatedStyle(() => ({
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
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.scrim, { backgroundColor: colors.scrim }, scrimAnim]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss bottom sheet"
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderTopLeftRadius: borderRadius.card,
                borderTopRightRadius: borderRadius.card,
                paddingBottom: Math.max(insets.bottom, 20) + 8,
              },
              sheetAnim,
              style,
            ]}
          >
            <View style={styles.handleRow}>
              <View style={[styles.handle, { backgroundColor: colors.border }]} />
            </View>
            {title ? (
              <Text style={[textStyle('title2'), { color: colors.ink, marginBottom: 14 }]}>
                {title}
              </Text>
            ) : null}
            {children}
          </Animated.View>
        </GestureDetector>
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
