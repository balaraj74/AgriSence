import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, MessageSquareText, Mic } from 'lucide-react-native';
import { useTheme } from '../../../src/theme';
import { useI18n } from '../../../src/i18n';
import {
  AppHeader,
  FarmBackdrop,
  useDockContentInset,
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
  const dockInset = useDockContentInset();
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
      accent: colors.primary,
    },
    {
      href: '/(app)/voice' as const,
      title: t('aiHub.voiceTitle'),
      desc: t('aiHub.voiceDesc'),
      prompt: t('aiHub.voicePromptExample'),
      cta: t('aiHub.voiceAction'),
      icon: <Mic size={24} strokeWidth={1.75} color={colors.accent} />,
      iconBg: colors.accentSoft,
      accent: colors.accent,
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FarmBackdrop />
      {isFocused && (
        <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor="transparent" translucent />
      )}

      <AppHeader
        style={styles.header}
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
          { paddingHorizontal: spacing.screenPadding, paddingBottom: dockInset },
        ]}
      >
        {entryCards.map((card, index) => (
          <StaggerEntrance key={card.href} index={index}>
            <JournalCard
              onPress={() => router.push(card.href)}
              accessibilityLabel={`${card.title}. ${card.desc}`}
              style={styles.entryCard}
            >
              <View style={styles.iconRow}>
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
                <ArrowRight size={20} strokeWidth={1.75} color={card.accent} />
              </View>
              <View style={styles.copy}>
                <Text style={[textStyle('title2'), { color: colors.ink }]}>
                  {card.title}
                </Text>
                <Text style={[textStyle('body'), { color: colors.inkSecondary }]}>
                  {card.desc}
                </Text>
              </View>

              <View
                style={[
                  styles.promptBox,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderRadius: borderRadius.tile,
                  },
                ]}
              >
                <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                  {card.prompt}
                </Text>
              </View>

              <View style={styles.ctaRow}>
                <Text style={[textStyle('label'), { color: card.accent }]}>
                  {card.cta}
                </Text>
              </View>
            </JournalCard>
          </StaggerEntrance>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: 'transparent' },
  screen: {
    flex: 1,
  },
  content: {
    paddingTop: 12,
    gap: 16,
  },
  entryCard: {
    padding: 20,
    gap: 16,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  copy: {
    gap: 3,
  },
  iconTile: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  promptBox: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  ctaRow: {
    minHeight: 24,
    justifyContent: 'center',
  },
});
