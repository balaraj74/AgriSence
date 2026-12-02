import React, { useRef, useState } from 'react';
import {
  Alert,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Sprout,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import {
  AppLogo,
  DraggableSheet,
  PrimaryButton,
  SecondaryButton,
  useJournalTextStyle,
} from '../../src/components/journal';
import {
  getAuthErrorMessage,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogleNative,
  signUpWithEmail,
} from '../../src/services/auth';

const TRACTOR_HERO = require('../../assets/images/photos/onboarding-tractor.jpg');
const DRONE_DARK_HERO = require('../../assets/images/photos/onboarding-drone-dark.jpg');
const FIELD_PILL_THUMB = require('../../assets/images/photos/field-aerial-green.jpg');

export default function AuthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, borderRadius, isDark } = useTheme();
  const textStyle = useJournalTextStyle();

  const [authSheetOpen, setAuthSheetOpen] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const isAuthPendingRef = useRef(false);
  const isAuthPending = isLoading || isGoogleLoading;
  const [showPassword, setShowPassword] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const openAuthDrawer = (loginMode: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setError('');
    setIsLogin(loginMode);
    setAuthSheetOpen(true);
  };

  const handleAuth = async () => {
    if (isAuthPendingRef.current || isAuthPending) return;
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    if (!trimmedEmail || !password || (!isLogin && !trimmedName)) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isLogin && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    isAuthPendingRef.current = true;
    setError('');
    setIsLoading(true);
    try {
      if (isLogin) {
        await signInWithEmail(trimmedEmail, password);
      } else {
        await signUpWithEmail(trimmedEmail, password, trimmedName);
      }
      setAuthSheetOpen(false);
      router.replace('/(app)');
    } catch (err: unknown) {
      setError(getAuthErrorMessage(err));
    } finally {
      isAuthPendingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isAuthPendingRef.current || isAuthPending) return;
    isAuthPendingRef.current = true;
    setError('');
    setIsGoogleLoading(true);
    try {
      const cred = await signInWithGoogleNative();
      if (cred) {
        setAuthSheetOpen(false);
        router.replace('/(app)');
      }
    } catch (err: unknown) {
      setError(getAuthErrorMessage(err));
    } finally {
      isAuthPendingRef.current = false;
      setIsGoogleLoading(false);
    }
  };

  const handleSendReset = async () => {
    const targetEmail = resetEmail.trim();
    if (!targetEmail) {
      Alert.alert('Email Required', 'Please enter your registered email address.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(targetEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    setIsResetting(true);
    try {
      await sendPasswordReset(targetEmail);
      setShowResetModal(false);
      Alert.alert(
        'Reset Link Sent',
        `Check ${targetEmail} for password reset instructions.`
      );
    } catch (err: unknown) {
      Alert.alert('Reset Failed', getAuthErrorMessage(err));
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor="transparent" translucent />

      <ImageBackground
        source={isDark ? DRONE_DARK_HERO : TRACTOR_HERO}
        style={styles.heroBg}
        resizeMode="cover"
      >
        {isDark ? (
          <LinearGradient
            colors={['rgba(10, 31, 19, 0.55)', 'rgba(10, 31, 19, 0.12)', 'rgba(10, 31, 19, 0.94)']}
            locations={[0, 0.45, 0.92]}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <LinearGradient
            colors={['rgba(246, 245, 240, 0.96)', 'rgba(246, 245, 240, 0.82)', 'rgba(18, 32, 23, 0.05)', 'rgba(12, 22, 16, 0.65)']}
            locations={[0, 0.3, 0.62, 1]}
            style={StyleSheet.absoluteFill}
          />
        )}

        <View
          style={[
            styles.overlayContent,
            {
              paddingTop: Math.max(insets.top, 20) + 12,
              paddingBottom: Math.max(insets.bottom, 20) + 12,
            },
          ]}
        >
          {/* Top Copy Block (Light Mode sits cleanly at top; Dark Mode pushes headline lower) */}
          {!isDark ? (
            <View style={styles.lightTopBlock}>
              <AppLogo size={46} />

              <View style={styles.headlineGroup}>
                <Text
                  style={[
                    textStyle('display'),
                    styles.heroTitleLight,
                    { color: colors.ink },
                  ]}
                >
                  <Text style={{ color: colors.primary }}>Smart </Text>
                  Solutions
                </Text>

                <View style={styles.inlinePillRow}>
                  <Image source={FIELD_PILL_THUMB} style={styles.inlineFieldPill} />
                  <Text
                    style={[
                      textStyle('display'),
                      styles.heroTitleLight,
                      { color: colors.ink },
                    ]}
                  >
                    Modern{' '}
                    <Text style={{ color: colors.primary }}>Farmers</Text>
                  </Text>
                </View>
              </View>

              <Text style={[textStyle('body'), { color: colors.inkSecondary, maxWidth: 310 }]}>
                Live weather advisories, crop scanning, and market prices in one calm workspace.
              </Text>
            </View>
          ) : (
            <View style={styles.darkTopPillWrap}>
              <View style={styles.darkFloatingBadge}>
                <AppLogo size={26} />
                <View>
                  <Text style={[textStyle('label'), { color: '#F2F7F3' }]}>
                    AgriSence Field Ready
                  </Text>
                  <Text style={[textStyle('caption'), { color: '#A8C0B0' }]}>
                    Weather • Crops • Disease Scan
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Bottom CTA Dock */}
          <View style={styles.bottomDock}>
            {isDark ? (
              <View style={styles.darkHeadlineWrap}>
                <Text style={[textStyle('display'), styles.heroTitleDark]}>
                  Your farm elevated to the{' '}
                  <Text style={{ color: colors.primary }}>next level</Text>
                </Text>
                <Text style={[textStyle('body'), { color: '#A8C0B0' }]}>
                  Precision tools built for field scouting, crop records, and instant advice.
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => openAuthDrawer(false)}
              accessibilityRole="button"
              accessibilityLabel="Get started"
              style={({ pressed }) => [
                styles.ctaCapsule,
                isDark
                  ? {
                      backgroundColor: pressed ? colors.primaryPressed : colors.primary,
                      borderColor: 'rgba(255,255,255,0.2)',
                    }
                  : {
                      backgroundColor: pressed
                        ? 'rgba(18, 32, 23, 0.88)'
                        : 'rgba(18, 32, 23, 0.72)',
                      borderColor: 'rgba(255,255,255,0.28)',
                    },
              ]}
            >
              {!isDark ? (
                <View style={styles.ctaCircleLight}>
                  <ArrowRight size={20} strokeWidth={2} color="#122017" />
                </View>
              ) : (
                <View style={styles.ctaSpacer} />
              )}

              <Text
                style={[
                  textStyle('bodyStrong'),
                  { color: isDark ? colors.onPrimary : '#FFFFFF', flex: 1, textAlign: 'center' },
                ]}
              >
                Get Started
              </Text>

              <View style={styles.chevronsWrap}>
                <ChevronRight
                  size={16}
                  strokeWidth={2}
                  color={isDark ? colors.onPrimary : 'rgba(255,255,255,0.55)'}
                />
                <ChevronRight
                  size={16}
                  strokeWidth={2}
                  color={isDark ? colors.onPrimary : 'rgba(255,255,255,0.85)'}
                  style={styles.overlapChevron}
                />
                <ChevronRight
                  size={16}
                  strokeWidth={2}
                  color={isDark ? colors.onPrimary : '#FFFFFF'}
                  style={styles.overlapChevron}
                />
              </View>
            </Pressable>

            <Pressable
              onPress={() => openAuthDrawer(true)}
              accessibilityRole="button"
              accessibilityLabel="Sign in to existing account"
              style={styles.signInLinkBtn}
            >
              <Text style={[textStyle('label'), { color: '#FFFFFF' }]}>
                Already have an account?{' '}
                <Text style={{ color: isDark ? colors.primary : '#FDECD8', textDecorationLine: 'underline' }}>
                  Sign in
                </Text>
              </Text>
            </Pressable>
          </View>
        </View>
      </ImageBackground>

      {/* Authentication Sheet */}
      <DraggableSheet
        visible={authSheetOpen}
        onClose={() => setAuthSheetOpen(false)}
        title={isLogin ? 'Sign in to AgriSence' : 'Create your farm account'}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.formStack}>
              {!isLogin ? (
                <View style={styles.inputGroup}>
                  <Text style={[textStyle('label'), { color: colors.inkSecondary }]}>
                    Full name
                  </Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Enter your name"
                    placeholderTextColor={colors.inkTertiary}
                    autoCapitalize="words"
                    style={[
                      textStyle('body'),
                      styles.sheetInput,
                      {
                        color: colors.ink,
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                        borderRadius: borderRadius.input,
                      },
                    ]}
                  />
                </View>
              ) : null}

              <View style={styles.inputGroup}>
                <Text style={[textStyle('label'), { color: colors.inkSecondary }]}>
                  Email address
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="farmer@agrisence.org"
                  placeholderTextColor={colors.inkTertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={[
                    textStyle('body'),
                    styles.sheetInput,
                    {
                      color: colors.ink,
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: borderRadius.input,
                    },
                  ]}
                />
              </View>

              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={[textStyle('label'), { color: colors.inkSecondary }]}>
                    Password
                  </Text>
                  {isLogin ? (
                    <Pressable
                      onPress={() => {
                        setResetEmail(email.trim());
                        setShowResetModal(true);
                      }}
                    >
                      <Text style={[textStyle('label'), { color: colors.primary }]}>
                        Forgot password?
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
                <View style={styles.passwordWrap}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Min. 6 characters"
                    placeholderTextColor={colors.inkTertiary}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    style={[
                      textStyle('body'),
                      styles.sheetInput,
                      styles.passwordInput,
                      {
                        color: colors.ink,
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                        borderRadius: borderRadius.input,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeBtn}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff size={18} strokeWidth={1.75} color={colors.inkSecondary} />
                    ) : (
                      <Eye size={18} strokeWidth={1.75} color={colors.inkSecondary} />
                    )}
                  </Pressable>
                </View>
              </View>

              {error ? (
                <Text style={[textStyle('caption'), { color: colors.danger }]}>{error}</Text>
              ) : null}

              <PrimaryButton
                label={isLogin ? 'Sign in' : 'Create account'}
                onPress={handleAuth}
                loading={isLoading}
                disabled={isAuthPending}
                haptic
              />

              <View style={styles.orRow}>
                <View style={[styles.orLine, { backgroundColor: colors.border }]} />
                <Text style={[textStyle('caption'), { color: colors.inkTertiary }]}>OR</Text>
                <View style={[styles.orLine, { backgroundColor: colors.border }]} />
              </View>

              <SecondaryButton
                label="Continue with Google"
                onPress={handleGoogleSignIn}
                loading={isGoogleLoading}
                disabled={isAuthPending}
                icon={<Sprout size={17} strokeWidth={1.75} color={colors.primary} />}
              />

              <Pressable
                onPress={() => {
                  setError('');
                  setIsLogin(!isLogin);
                }}
                style={styles.switchModeBtn}
              >
                <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                  {isLogin ? "New to AgriSence? " : 'Already have an account? '}
                  <Text style={{ color: colors.primary, fontWeight: '600' }}>
                    {isLogin ? 'Create account' : 'Sign in'}
                  </Text>
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </DraggableSheet>

      {/* Password Reset Modal */}
      <Modal
        visible={showResetModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={styles.resetOverlay}>
          <View
            style={[
              styles.resetCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: borderRadius.card,
              },
            ]}
          >
            <Text style={[textStyle('title2'), { color: colors.ink }]}>
              Reset password
            </Text>
            <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
              Enter your registered email to receive a password reset link.
            </Text>
            <TextInput
              value={resetEmail}
              onChangeText={setResetEmail}
              placeholder="farmer@agrisence.org"
              placeholderTextColor={colors.inkTertiary}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[
                textStyle('body'),
                styles.sheetInput,
                {
                  color: colors.ink,
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  borderRadius: borderRadius.input,
                },
              ]}
            />
            <View style={styles.resetBtns}>
              <SecondaryButton
                label="Cancel"
                onPress={() => setShowResetModal(false)}
                disabled={isResetting}
                style={styles.flexBtn}
              />
              <PrimaryButton
                label="Send link"
                onPress={handleSendReset}
                loading={isResetting}
                style={styles.flexBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  heroBg: {
    flex: 1,
  },
  overlayContent: {
    flex: 1,
    paddingHorizontal: 22,
    justifyContent: 'space-between',
  },
  lightTopBlock: {
    gap: 14,
  },
  headlineGroup: {
    gap: 2,
    marginTop: 4,
  },
  heroTitleLight: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  inlinePillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  inlineFieldPill: {
    width: 60,
    height: 32,
    borderRadius: 16,
  },
  darkTopPillWrap: {
    alignItems: 'center',
  },
  darkFloatingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(19, 43, 29, 0.78)',
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  bottomDock: {
    gap: 14,
  },
  darkHeadlineWrap: {
    gap: 10,
    marginBottom: 4,
  },
  heroTitleDark: {
    fontSize: 36,
    lineHeight: 42,
    color: '#FFFFFF',
    letterSpacing: -0.6,
  },
  ctaCapsule: {
    minHeight: 58,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingRight: 18,
  },
  ctaCircleLight: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaSpacer: {
    width: 28,
  },
  chevronsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  overlapChevron: {
    marginLeft: -7,
  },
  signInLinkBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formStack: {
    gap: 14,
    paddingBottom: 12,
  },
  inputGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetInput: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  passwordWrap: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 48,
  },
  eyeBtn: {
    position: 'absolute',
    right: 6,
    top: 2,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 2,
  },
  orLine: {
    flex: 1,
    height: 1,
  },
  switchModeBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'center',
    padding: 20,
  },
  resetCard: {
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  resetBtns: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  flexBtn: {
    flex: 1,
  },
});
