import React, { useRef, useState } from 'react';
import {
  Alert,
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
  StaggerEntrance,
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
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style="light" backgroundColor="transparent" translucent />

      <ImageBackground
        source={isDark ? DRONE_DARK_HERO : TRACTOR_HERO}
        style={styles.heroBg}
        resizeMode="cover"
      >
        <LinearGradient
          colors={['rgba(12,22,16,0.74)', 'rgba(12,22,16,0.10)', 'rgba(12,22,16,0.66)', '#101A14']}
          locations={[0, 0.39, 0.65, 1]}
          style={StyleSheet.absoluteFill}
        />
        <ScrollView
          bounces={false}
          contentContainerStyle={[
            styles.overlayContent,
            {
              paddingTop: insets.top + 18,
              paddingBottom: Math.max(insets.bottom, 16) + 12,
            },
          ]}
        >
          <View style={styles.brandRow}>
            <AppLogo size={38} />
            <Text style={[textStyle('bodyStrong'), styles.lightText]}>AgriSence</Text>
          </View>

          <StaggerEntrance style={styles.bottomDock}>
            <View style={styles.headline}>
              <Text accessibilityRole="header" style={[textStyle('display'), styles.lightText]}>
                Your farm at a glance
              </Text>
              <Text style={[textStyle('body'), styles.heroDescription]}>
                Check the forecast, scan crop problems, and keep your field records together.
              </Text>
            </View>
            <PrimaryButton
              label="Create an account"
              onPress={() => openAuthDrawer(false)}
              icon={<ArrowRight size={18} strokeWidth={2} color={colors.onPrimary} />}
            />
            <Pressable
              onPress={() => openAuthDrawer(true)}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              style={({ pressed }) => [styles.signInLinkBtn, pressed && { opacity: 0.72 }]}
            >
              <Text style={[textStyle('label'), styles.lightText]}>
                Already have an account? <Text style={styles.signInLink}>Sign in</Text>
              </Text>
            </Pressable>
          </StaggerEntrance>
        </ScrollView>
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
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    gap: 36,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lightText: {
    color: '#F5F5EE',
  },
  bottomDock: {
    gap: 8,
  },
  headline: {
    gap: 10,
    marginBottom: 16,
  },
  heroDescription: {
    color: '#DCE7DB',
    maxWidth: 360,
  },
  signInLinkBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInLink: {
    textDecorationLine: 'underline',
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
