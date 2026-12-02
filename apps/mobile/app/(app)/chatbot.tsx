import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import {
  ExternalLink,
  Languages,
  Mic,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useI18n } from '../../src/i18n';
import { useAuth } from '../../src/hooks/useAuth';
import {
  contextToPromptString,
  useFarmerContext,
} from '../../src/hooks/useFarmerContext';
import { farmingChatbot } from '../../src/services/ai';
import {
  AppHeader,
  ChatBubble,
  Chip,
  DraggableSheet,
  IconButton,
  JournalCard,
  PrimaryButton,
  SuggestionChips,
  TypingIndicator,
  useJournalTextStyle,
  usePressFeedback,
} from '../../src/components/journal';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  suggestedFollowups?: string[];
  relatedFeatures?: { name: string; href: string; reason: string }[];
}

const LANGUAGE_OPTIONS = [
  { value: 'en-IN', label: 'English', shortLabel: 'English' },
  { value: 'kn-IN', label: 'Kannada', shortLabel: 'ಕನ್ನಡ' },
  { value: 'hi-IN', label: 'Hindi', shortLabel: 'हिन्दी' },
] as const;

const ROUTE_ALIASES: Record<string, string> = {
  '/crop-calendar': '/(app)/crops',
  '/crops': '/(app)/crops',
  '/dashboard': '/(app)/(tabs)',
  '/': '/(app)/(tabs)',
  '/profile': '/(app)/(tabs)/profile',
  '/records': '/(app)/(tabs)/records',
  '/tools': '/(app)/(tabs)/tools',
  '/all-farms': '/(app)/field-mapping',
  '/field-mapping': '/(app)/field-mapping',
  '/statistic': '/(app)/analytics',
  '/analytics': '/(app)/analytics',
};

function resolveFeatureRoute(rawHref: string): string {
  const cleanHref = rawHref.trim();
  return (
    ROUTE_ALIASES[cleanHref] ??
    cleanHref.replace(
      /^\/?(chatbot|disease-check|expenses|fertilizer-finder|harvest|land-records|live-advisor|loan-assistant|market|market-matchmaking|medicinal-plants|satellite-health|schemes|soil-advisor|voice|weather)$/,
      '/(app)/$1'
    )
  );
}

export default function ChatbotScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, borderRadius, motion, reducedMotion } = useTheme();
  const { t, bcp47Code } = useI18n();
  const textStyle = useJournalTextStyle();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [ttsLanguage, setTtsLanguage] = useState<'en-IN' | 'kn-IN' | 'hi-IN'>(bcp47Code);
  const [showLangSheet, setShowLangSheet] = useState(false);
  const [showMicSheet, setShowMicSheet] = useState(false);

  const { data: farmerContext } = useFarmerContext(user?.uid);
  const farmerContextString = farmerContext ? contextToPromptString(farmerContext) : '';
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const hasText = input.trim().length > 0;
  const sendMix = useSharedValue(0);
  const { scale: sendScale, onPressIn: onSendPressIn, onPressOut: onSendPressOut } =
    usePressFeedback(!hasText || isLoading);

  useEffect(() => {
    sendMix.value = withTiming(hasText ? 1 : 0, {
      duration: reducedMotion ? motion.duration.reduceFade : motion.duration.fast,
    });
  }, [hasText, motion.duration.fast, motion.duration.reduceFade, reducedMotion, sendMix]);

  const sendBtnStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      sendMix.value,
      [0, 1],
      [colors.surfaceMuted, colors.primary]
    ),
    transform: reducedMotion ? [] : [{ scale: sendScale.value }],
  }));

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const initialSuggestions = useMemo(() => {
    const firstCrop = farmerContext?.crops.names[0];
    if (firstCrop) {
      return [
        `Best care steps for ${firstCrop} this week?`,
        t('chatbot.suggestion2'),
        t('chatbot.suggestion1'),
      ];
    }
    return [
      t('chatbot.suggestion1'),
      t('chatbot.suggestion2'),
      t('chatbot.suggestion3'),
    ];
  }, [farmerContext?.crops.names, t]);

  const getLanguageName = (code: string) => {
    return LANGUAGE_OPTIONS.find((opt) => opt.value === code)?.label || 'English';
  };

  const handleSpeak = async (message: ChatMessage) => {
    if (speakingMessageId === message.id) {
      Speech.stop();
      setSpeakingMessageId(null);
      return;
    }
    Speech.stop();
    setSpeakingMessageId(message.id);
    await Speech.speak(message.text, {
      language: ttsLanguage,
      rate: 0.92,
      onDone: () => setSpeakingMessageId(null),
      onError: () => setSpeakingMessageId(null),
    });
  };

  const handleSubmit = async (overrideInput?: string) => {
    const currentInput = overrideInput !== undefined ? overrideInput : input;
    if (!currentInput.trim() || isLoading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    const userMessage: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text: currentInput.trim(),
    };

    const historyPayload = messages.slice(-6).map((msg) => ({
      role: msg.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: msg.text,
    }));

    setMessages((prev) => [...prev, userMessage]);
    if (overrideInput === undefined) {
      setInput('');
    }
    setIsLoading(true);

    try {
      const response = await farmingChatbot({
        question: currentInput.trim(),
        language: getLanguageName(ttsLanguage),
        farmerContext: farmerContextString || undefined,
        conversationHistory: historyPayload,
      });

      const botMessage: ChatMessage = {
        id: `b_${Date.now()}`,
        sender: 'bot',
        text: response.answer,
        suggestedFollowups: response.suggestedFollowups,
        relatedFeatures: response.relatedFeatures,
      };
      setMessages((prev) => [...prev, botMessage]);
      AccessibilityInfo.announceForAccessibility(response.answer);
    } catch {
      const fallbackText =
        'Unable to reach AgriSence AI right now. Check your connection and try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          sender: 'bot',
          text: fallbackText,
        },
      ]);
      AccessibilityInfo.announceForAccessibility(fallbackText);
    } finally {
      setIsLoading(false);
    }
  };

  const activeLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.value === ttsLanguage) ?? LANGUAGE_OPTIONS[0];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title={t('chatbot.title')}
        subtitle={t('chatbot.subtitle')}
        showBack
        rightAction={
          <Chip
            label={activeLangOption.shortLabel}
            selected
            onPress={() => setShowLangSheet(true)}
            icon={<Languages size={15} strokeWidth={1.75} color={colors.primary} />}
            accessibilityLabel={t('chatbot.languageLabel')}
          />
        }
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: !reducedMotion })}
          ListEmptyComponent={
            <View style={styles.welcomeWrap}>
              <JournalCard style={styles.welcomeCard}>
                <Text style={[textStyle('title2'), { color: colors.ink }]}>
                  {t('chatbot.welcomeTitle')}
                </Text>
                <Text style={[textStyle('body'), { color: colors.inkSecondary, marginTop: 6 }]}>
                  {t('chatbot.welcomeDesc')}
                </Text>
              </JournalCard>

              <SuggestionChips
                items={initialSuggestions}
                onSelect={(q) => handleSubmit(q)}
              />
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.messageGroup}>
              <ChatBubble
                role={item.sender === 'user' ? 'user' : 'assistant'}
                text={item.text}
                footer={
                  item.sender === 'bot' ? (
                    <Pressable
                      onPress={() => handleSpeak(item)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={
                        speakingMessageId === item.id
                          ? t('chatbot.stopListening')
                          : t('chatbot.listen')
                      }
                      style={styles.speakRow}
                    >
                      {speakingMessageId === item.id ? (
                        <VolumeX size={16} strokeWidth={1.75} color={colors.danger} />
                      ) : (
                        <Volume2 size={16} strokeWidth={1.75} color={colors.primary} />
                      )}
                      <Text
                        style={[
                          textStyle('caption'),
                          {
                            color:
                              speakingMessageId === item.id ? colors.danger : colors.primary,
                          },
                        ]}
                      >
                        {speakingMessageId === item.id
                          ? t('chatbot.stopListening')
                          : t('chatbot.listen')}
                      </Text>
                    </Pressable>
                  ) : undefined
                }
              />

              {item.sender === 'bot' &&
              item.suggestedFollowups &&
              item.suggestedFollowups.length > 0 ? (
                <SuggestionChips
                  items={item.suggestedFollowups}
                  onSelect={(q) => handleSubmit(q)}
                  style={{ marginTop: 6 }}
                />
              ) : null}

              {item.sender === 'bot' &&
              item.relatedFeatures &&
              item.relatedFeatures.length > 0 ? (
                <View style={styles.relatedRow}>
                  {item.relatedFeatures.map((feat, idx) => (
                    <Chip
                      key={`${feat.href}-${idx}`}
                      label={feat.name}
                      onPress={() => router.push(resolveFeatureRoute(feat.href) as never)}
                      icon={<ExternalLink size={14} strokeWidth={1.75} color={colors.primary} />}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          )}
          ListFooterComponent={isLoading ? <TypingIndicator /> : null}
        />

        {/* Sticky Composer */}
        <View
          style={[
            styles.composer,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          <IconButton
            accessibilityLabel={t('chatbot.micLabel')}
            variant="muted"
            onPress={() => setShowMicSheet(true)}
            icon={<Mic size={20} strokeWidth={1.75} color={colors.ink} />}
          />

          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t('chatbot.inputPlaceholder')}
            placeholderTextColor={colors.inkTertiary}
            multiline
            maxLength={600}
            style={[
              textStyle('body'),
              styles.composerInput,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                borderRadius: borderRadius.input,
                color: colors.ink,
              },
            ]}
          />

          <AnimatedPressable
            onPress={() => handleSubmit()}
            onPressIn={onSendPressIn}
            onPressOut={onSendPressOut}
            disabled={!hasText || isLoading}
            accessibilityRole="button"
            accessibilityLabel={t('chatbot.sendLabel')}
            accessibilityState={{ disabled: !hasText || isLoading, busy: isLoading }}
            style={[styles.sendBtn, sendBtnStyle]}
          >
            {isLoading ? (
              <ActivityIndicator
                size="small"
                color={hasText ? colors.onPrimary : colors.inkSecondary}
              />
            ) : (
              <Send
                size={18}
                strokeWidth={1.75}
                color={hasText ? colors.onPrimary : colors.inkSecondary}
              />
            )}
          </AnimatedPressable>
        </View>
      </KeyboardAvoidingView>

      {/* Language Picker Bottom Sheet */}
      <DraggableSheet
        visible={showLangSheet}
        onClose={() => setShowLangSheet(false)}
        title={t('chatbot.languageLabel')}
      >
        <View style={{ gap: 10 }}>
          {LANGUAGE_OPTIONS.map((opt) => (
            <JournalCard
              key={opt.value}
              title={opt.shortLabel}
              description={opt.label}
              showChevron={ttsLanguage !== opt.value}
              trailingElement={
                ttsLanguage === opt.value ? (
                  <Chip label={t('common.yes')} selected />
                ) : undefined
              }
              onPress={() => {
                setTtsLanguage(opt.value);
                setShowLangSheet(false);
              }}
            />
          ))}
        </View>
      </DraggableSheet>

      {/* Voice Route Sheet */}
      <DraggableSheet
        visible={showMicSheet}
        onClose={() => setShowMicSheet(false)}
        title={t('chatbot.micNoticeTitle')}
      >
        <Text style={[textStyle('body'), { color: colors.inkSecondary, marginBottom: 16 }]}>
          {t('chatbot.micNoticeBody')}
        </Text>
        <PrimaryButton
          label={t('aiHub.voiceAction')}
          onPress={() => {
            setShowMicSheet(false);
            router.push('/(app)/voice');
          }}
          icon={<Mic size={18} strokeWidth={1.75} color={colors.onPrimary} />}
        />
      </DraggableSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 12,
  },
  welcomeWrap: {
    gap: 16,
    paddingTop: 12,
  },
  welcomeCard: {
    padding: 20,
  },
  messageGroup: {
    gap: 6,
  },
  speakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
  },
  relatedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  composerInput: {
    flex: 1,
    minHeight: 48,
    maxHeight: 116,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
