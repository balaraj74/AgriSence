import React, { useEffect } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme';
import { useJournalTextStyle } from './useJournalTextStyle';
import { Chip } from './Chip';

interface ChatBubbleProps {
  role: 'user' | 'assistant';
  text: string;
  footer?: React.ReactNode;
  style?: ViewStyle;
}

export function ChatBubble({ role, text, footer, style }: ChatBubbleProps) {
  const { colors, borderRadius, motion, reducedMotion } = useTheme();
  const textStyle = useJournalTextStyle();
  const isUser = role === 'user';

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, {
      duration: reducedMotion ? motion.duration.reduceFade : motion.duration.fast,
      easing: Easing.bezier(...motion.easing.decelerate),
    });
  }, [motion.duration.fast, motion.duration.reduceFade, motion.easing.decelerate, progress, reducedMotion]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: reducedMotion ? [] : [{ translateY: (1 - progress.value) * 8 }],
  }));

  return (
    <Animated.View
      style={[
        styles.row,
        isUser ? styles.rowUser : styles.rowAssistant,
        animStyle,
        style,
      ]}
    >
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: isUser ? colors.primary : colors.surface,
            borderColor: isUser ? colors.primary : colors.border,
            borderWidth: isUser ? 0 : 1,
            borderRadius: borderRadius.card,
            borderBottomRightRadius: isUser ? 6 : borderRadius.card,
            borderBottomLeftRadius: isUser ? borderRadius.card : 6,
          },
        ]}
      >
        <Text
          selectable
          style={[
            textStyle('body'),
            { color: isUser ? colors.onPrimary : colors.ink },
          ]}
        >
          {text}
        </Text>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </Animated.View>
  );
}

function SineDot({ delayMs }: { delayMs: number }) {
  const { colors, reducedMotion } = useTheme();
  const y = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      y.value = 0;
      return;
    }
    y.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(-4, { duration: 280, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 280, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );
  }, [delayMs, reducedMotion, y]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.dot,
        { backgroundColor: colors.inkSecondary },
        animStyle,
      ]}
    />
  );
}

export function TypingIndicator({ label }: { label?: string }) {
  const { colors, borderRadius } = useTheme();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label || 'Preparing reply'}
      style={[styles.row, styles.rowAssistant]}
    >
      <View
        style={[
          styles.typingCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: borderRadius.card,
            borderBottomLeftRadius: 6,
          },
        ]}
      >
        <SineDot delayMs={0} />
        <SineDot delayMs={110} />
        <SineDot delayMs={220} />
      </View>
    </View>
  );
}

export function SuggestionChips({
  items,
  onSelect,
  style,
}: {
  items: string[];
  onSelect: (prompt: string) => void;
  style?: ViewStyle;
}) {
  if (items.length === 0) return null;

  return (
    <View style={[styles.suggestionsWrap, style]}>
      {items.map((prompt, index) => (
        <Chip
          key={`${index}-${prompt.slice(0, 18)}`}
          label={prompt}
          onPress={() => onSelect(prompt)}
          style={styles.suggestionChip}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginVertical: 4,
  },
  rowUser: {
    justifyContent: 'flex-end',
  },
  rowAssistant: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '84%',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  footer: {
    marginTop: 10,
  },
  typingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  suggestionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    maxWidth: '100%',
  },
});
