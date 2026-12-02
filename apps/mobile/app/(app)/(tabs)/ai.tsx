import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, MessageSquareText, Mic } from 'lucide-react-native';
import { useTheme } from '../../../src/theme';
import { useI18n } from '../../../src/i18n';
import {
  AppHeader,
  JournalCard,
  StaggerEntrance,
  useJournalTextStyle,
} from '../../../src/components/journal';

export default function AiHubScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { colors, isDark, spacing, borderRadius } = useTheme();
  const { t } = useI18n();
  const textStyle = useJournalTextStyle();
  const scrollY = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const entryCards = [
    {
      href: '/(app)/chatbot' as const,
      title: t('aiHub.chatTitle'),
      desc: t('aiHub.chatDesc'),
      prompt: t('aiHub.chatPromptExample'),
      cta: t('aiHub.chatAction'),
      icon: <MessageSquareText size={24} strokeWidth={1.75} color={colors.primary} />,
      iconBg: colors.primarySoft,
    },
    {
      href: '/(app)/voice' as const,
      title: t('aiHub.voiceTitle'),
      desc: t('aiHub.voiceDesc'),
      prompt: t('aiHub.voicePromptExample'),
      cta: t('aiHub.voiceAction'),
      icon: <Mic size={24} strokeWidth={1.75} color={colors.accent} />,
      iconBg: colors.accentSoft,
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? ['rgba(30, 74, 48, 0.55)', 'rgba(10, 31, 19, 0)']
            : ['rgba(31, 107, 59, 0.08)', 'rgba(246, 245, 240, 0)']
        }
        style={styles.ambientGlow}
      />

      {isFocused && (
        <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor="transparent" translucent />
      )}

      <AppHeader
        title={t('aiHub.title')}
        subtitle={t('aiHub.subtitle')}
        scrollY={scrollY}
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: spacing.screenPadding },
        ]}
      >
        {entryCards.map((card, index) => (
          <StaggerEntrance key={card.href} index={index}>
            <JournalCard
              onPress={() => router.push(card.href)}
              accessibilityLabel={`${card.title}. ${card.desc}`}
              style={styles.entryCard}
            >
              <View style={styles.topRow}>
                <View
                  style={[
                    styles.iconTile,
                    {
                      backgroundColor: card.iconBg,
                      borderRadius: borderRadius.tile,
                    },
                  ]}
                >
                  {card.icon}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[textStyle('title2'), { color: colors.ink }]}>
                    {card.title}
                  </Text>
                  <Text style={[textStyle('body'), { color: colors.inkSecondary, marginTop: 4 }]}>
                    {card.desc}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.promptBox,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    borderRadius: borderRadius.tile,
                  },
                ]}
              >
                <Text style={[textStyle('body'), { color: colors.ink }]}>
                  {card.prompt}
                </Text>
              </View>

              <View style={styles.ctaRow}>
                <Text style={[textStyle('label'), { color: colors.primary }]}>
                  {card.cta}
                </Text>
                <ArrowRight size={18} strokeWidth={1.75} color={colors.primary} />
              </View>
            </JournalCard>
          </StaggerEntrance>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  ambientGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 240,
  },
  content: {
    paddingTop: 12,
    paddingBottom: 32,
    gap: 16,
  },
  entryCard: {
    padding: 20,
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconTile: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  promptBox: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
});
