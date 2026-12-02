import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Canvas, Circle } from '@shopify/react-native-skia';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import {
  Mic,
  MicOff,
  RotateCcw,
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
  InlineError,
  JournalCard,
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
  StaggerEntrance,
  TypingIndicator,
  useJournalTextStyle,
  usePressFeedback,
} from '../../src/components/journal';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking';
type VoiceLocaleCode = 'en-IN' | 'hi-IN' | 'kn-IN';

const RING_CANVAS_SIZE = 224;
const RING_CENTER = RING_CANVAS_SIZE / 2;

function useVoiceRings(voiceState: VoiceState, meterLevel: number) {
  const { motion, reducedMotion } = useTheme();
  const audioLevel = useSharedValue(0);
  const breath = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion || meterLevel <= 0) {
      audioLevel.value = withTiming(0, { duration: 160 });
    } else {
      audioLevel.value = withSpring(meterLevel, motion.spring);
    }
  }, [audioLevel, meterLevel, motion.spring, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      breath.value = 0;
      return;
    }
    if (voiceState === 'idle') {
      breath.value = withRepeat(
        withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
    } else if (voiceState === 'speaking') {
      breath.value = withRepeat(
        withTiming(1, { duration: 520, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
    } else if (voiceState === 'thinking') {
      breath.value = withRepeat(
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
    } else {
      breath.value = withTiming(0.25, { duration: 180 });
    }
  }, [breath, reducedMotion, voiceState]);

  const innerRingRadius = useDerivedValue(() => {
    if (reducedMotion) return 58;
    if (voiceState === 'listening') {
      return 56 + audioLevel.value * 24 + breath.value * 4;
    }
    if (voiceState === 'speaking') {
      return 56 + breath.value * 20;
    }
    return 54 + breath.value * 8;
  });

  const outerRingRadius = useDerivedValue(() => {
    if (reducedMotion) return 72;
    if (voiceState === 'listening') {
      return 74 + audioLevel.value * 34 + breath.value * 6;
    }
    if (voiceState === 'speaking') {
      return 72 + breath.value * 28;
    }
    return 68 + breath.value * 10;
  });

  return { innerRingRadius, outerRingRadius };
}

export default function VoiceAdvisorScreen() {
  const { user } = useAuth();
  const { data: farmerContext } = useFarmerContext(user?.uid);
  const { colors, borderRadius, reducedMotion } = useTheme();
  const { t, bcp47Code } = useI18n();
  const textStyle = useJournalTextStyle();
  const insets = useSafeAreaInsets();

  const [selectedLanguage, setSelectedLanguage] = useState<VoiceLocaleCode>(bcp47Code);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [meterLevel, setMeterLevel] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);

  const voiceState: VoiceState = isLoading
    ? 'thinking'
    : isListening
    ? 'listening'
    : isSpeaking
    ? 'speaking'
    : 'idle';

  const { innerRingRadius, outerRingRadius } = useVoiceRings(voiceState, meterLevel);
  const { scale: micScale, onPressIn: micPressIn, onPressOut: micPressOut } =
    usePressFeedback(isLoading);

  const stopMeteringRecording = useCallback(async () => {
    const rec = recordingRef.current;
    recordingRef.current = null;
    setMeterLevel(0);
    if (rec) {
      rec.setOnRecordingStatusUpdate(null);
      await rec.stopAndUnloadAsync().catch(() => {});
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false }).catch(() => {});
    }
  }, []);

  const ringColor = voiceState === 'listening' ? colors.accent : colors.primary;

  const micAnimStyle = useAnimatedStyle(() => ({
    transform: reducedMotion ? [] : [{ scale: micScale.value }],
  }));

  useEffect(() => {
    return () => {
      Speech.stop();
      void stopMeteringRecording();
    };
  }, [stopMeteringRecording]);

  const handleStopSpeaking = () => {
    Speech.stop();
    setIsSpeaking(false);
  };

  const handleSpeak = async (text: string) => {
    if (!text) return;
    try {
      setIsSpeaking(true);
      await Speech.stop();
      await Speech.speak(text, {
        language: selectedLanguage,
        pitch: 1.0,
        rate: 0.94,
        onDone: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    } catch {
      setIsSpeaking(false);
    }
  };

  const processVoiceQuery = async (text: string) => {
    if (!text.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);
    setResponse('');

    try {
      const languageText =
        selectedLanguage === 'kn-IN'
          ? 'Kannada'
          : selectedLanguage === 'hi-IN'
          ? 'Hindi'
          : 'English';
      const result = await farmingChatbot({
        question: text.trim(),
        language: languageText,
        farmerContext: farmerContext ? contextToPromptString(farmerContext) : undefined,
      });

      setResponse(result.answer);
      AccessibilityInfo.announceForAccessibility(result.answer);
      void handleSpeak(result.answer);
    } catch {
      setErrorMsg('Failed to process voice advice. Please check your connection and retry.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartListening = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setErrorMsg(null);
    handleStopSpeaking();
    setIsListening(true);

    try {
      const perm = await Audio.requestPermissionsAsync();
      if (perm.status !== 'granted') {
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync({
        ...Audio.RecordingOptionsPresets.LOW_QUALITY,
        isMeteringEnabled: true,
      });
      rec.setProgressUpdateInterval(80);
      rec.setOnRecordingStatusUpdate((status) => {
        if (status.isRecording && typeof status.metering === 'number') {
          const normalized = Math.max(0, Math.min(1, (status.metering + 60) / 55));
          setMeterLevel(normalized);
        }
      });
      await rec.startAsync();
      recordingRef.current = rec;
    } catch {
      // Fall back silently to visual listening state + keyboard dictation
    }
  };

  const handleStopListening = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setIsListening(false);
    await stopMeteringRecording();
    if (transcript.trim()) {
      void processVoiceQuery(transcript);
    }
  };

  const handleReset = () => {
    setTranscript('');
    setResponse('');
    setIsListening(false);
    setErrorMsg(null);
    handleStopSpeaking();
    void stopMeteringRecording();
  };

  const stateHeadline =
    voiceState === 'listening'
      ? t('voice.listening')
      : voiceState === 'thinking'
      ? t('voice.thinking')
      : voiceState === 'speaking'
      ? t('voice.speaking')
      : t('voice.idle');

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title={t('voice.title')}
        subtitle={t('voice.subtitle')}
        showBack
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 24) + 16 },
          ]}
        >
          {/* Language Segmented Control */}
          <StaggerEntrance index={0}>
            <SegmentedControl<VoiceLocaleCode>
              value={selectedLanguage}
              onChange={setSelectedLanguage}
              options={[
                { value: 'en-IN', label: 'English' },
                { value: 'hi-IN', label: 'हिन्दी' },
                { value: 'kn-IN', label: 'ಕನ್ನಡ' },
              ]}
            />
          </StaggerEntrance>

          {/* Centered 96 dp Mic Stage with Skia Concentric Rings */}
          <StaggerEntrance index={1} style={styles.stageWrap}>
            <View style={styles.ringStage}>
              <Canvas style={styles.skiaCanvas} pointerEvents="none">
                <Circle
                  cx={RING_CENTER}
                  cy={RING_CENTER}
                  r={outerRingRadius}
                  color={ringColor}
                  opacity={voiceState === 'idle' ? 0.1 : 0.16}
                />
                <Circle
                  cx={RING_CENTER}
                  cy={RING_CENTER}
                  r={innerRingRadius}
                  color={ringColor}
                  opacity={voiceState === 'idle' ? 0.16 : 0.28}
                />
              </Canvas>

              <AnimatedPressable
                onPress={isListening ? handleStopListening : handleStartListening}
                onPressIn={micPressIn}
                onPressOut={micPressOut}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityLabel={isListening ? t('voice.tapToStop') : t('voice.tapToSpeak')}
                accessibilityState={{ disabled: isLoading, busy: isLoading }}
                style={[
                  styles.micBtn96,
                  {
                    backgroundColor: isListening ? colors.accent : colors.primary,
                  },
                  micAnimStyle,
                ]}
              >
                {isLoading ? (
                  <ActivityIndicator size="large" color={colors.onPrimary} />
                ) : isListening ? (
                  <MicOff size={34} strokeWidth={1.75} color={colors.onAccent} />
                ) : (
                  <Mic size={34} strokeWidth={1.75} color={colors.onPrimary} />
                )}
              </AnimatedPressable>
            </View>

            <Text style={[textStyle('title2'), { color: colors.ink, textAlign: 'center' }]}>
              {stateHeadline}
            </Text>
            <Text style={[textStyle('caption'), { color: colors.inkSecondary, textAlign: 'center', marginTop: 4 }]}>
              {isListening ? t('voice.tapToStop') : t('voice.tapToSpeak')}
            </Text>
          </StaggerEntrance>

          {/* Transcript Input & Actions */}
          <StaggerEntrance index={2}>
            <JournalCard>
              <TextInput
                value={transcript}
                onChangeText={setTranscript}
                placeholder={t('voice.transcriptPlaceholder')}
                placeholderTextColor={colors.inkTertiary}
                multiline
                editable={!isLoading}
                accessibilityLabel={t('voice.transcriptPlaceholder')}
                style={[
                  textStyle('body'),
                  styles.transcriptInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    borderRadius: borderRadius.input,
                    color: colors.ink,
                  },
                ]}
              />

              {transcript.trim().length > 0 ? (
                <View style={styles.actionsRow}>
                  <PrimaryButton
                    label={t('voice.askTyped')}
                    loading={isLoading}
                    onPress={() => {
                      setIsListening(false);
                      void stopMeteringRecording();
                      void processVoiceQuery(transcript);
                    }}
                    style={{ flex: 1 }}
                  />
                  <SecondaryButton
                    label={t('voice.clearSession')}
                    onPress={handleReset}
                    icon={<RotateCcw size={16} strokeWidth={1.75} color={colors.ink} />}
                  />
                </View>
              ) : null}
            </JournalCard>
          </StaggerEntrance>

          {errorMsg ? (
            <InlineError
              message={errorMsg}
              onRetry={() => processVoiceQuery(transcript)}
            />
          ) : null}

          {isLoading ? <TypingIndicator label={t('voice.thinking')} /> : null}

          {response ? (
            <StaggerEntrance index={3}>
              <JournalCard>
                <Text selectable style={[textStyle('body'), { color: colors.ink }]}>
                  {response}
                </Text>
                <View style={styles.playbackRow}>
                  <SecondaryButton
                    label={isSpeaking ? t('voice.stopAudio') : t('voice.replay')}
                    onPress={() => (isSpeaking ? handleStopSpeaking() : void handleSpeak(response))}
                    icon={
                      isSpeaking ? (
                        <VolumeX size={18} strokeWidth={1.75} color={colors.danger} />
                      ) : (
                        <Volume2 size={18} strokeWidth={1.75} color={colors.primary} />
                      )
                    }
                    style={{ flex: 1 }}
                  />
                </View>
              </JournalCard>
            </StaggerEntrance>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 20,
  },
  stageWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  ringStage: {
    width: RING_CANVAS_SIZE,
    height: RING_CANVAS_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skiaCanvas: {
    position: 'absolute',
    width: RING_CANVAS_SIZE,
    height: RING_CANVAS_SIZE,
  },
  micBtn96: {
    width: 96,
    height: 96,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transcriptInput: {
    minHeight: 88,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  playbackRow: {
    flexDirection: 'row',
    marginTop: 14,
  },
});
