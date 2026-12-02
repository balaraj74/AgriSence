import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Modal,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import {
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogleNative,
  sendPasswordReset,
  getAuthErrorMessage,
} from '../../src/services/auth';
import { Eye, EyeOff } from 'lucide-react-native';

export default function AuthScreen() {
  const router = useRouter();
  const { colors, typography, spacing, borderRadius } = useTheme();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const isAuthPendingRef = React.useRef(false);
  const isAuthPending = isLoading || isGoogleLoading;
  const [showPassword, setShowPassword] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const handleAuth = async () => {
    if (isAuthPendingRef.current || isAuthPending) return;
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    if (!trimmedEmail || !password || (!isLogin && !trimmedName)) {
      setError('Please fill in all fields.');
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
      router.replace('/(app)' as any);
    } catch (err: any) {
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
        router.replace('/(app)' as any);
      }
    } catch (err: any) {
      setError(getAuthErrorMessage(err));
    } finally {
      isAuthPendingRef.current = false;
      setIsGoogleLoading(false);
    }
  };

  const handleSendReset = async () => {
    const targetEmail = resetEmail.trim();
    if (!/^\S+@\S+\.\S+$/.test(targetEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    setIsResetting(true);
    try {
      await sendPasswordReset(targetEmail);
      setShowResetModal(false);
      Alert.alert('Reset Link Sent', `Check ${targetEmail} for password reset instructions.`);
    } catch (err: any) {
      Alert.alert('Reset Failed', getAuthErrorMessage(err));
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { padding: spacing[6] }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/images/icon.png')}
                style={{ width: 72, height: 72, borderRadius: 20 }}
                resizeMode="cover"
              />
            </View>
            <Text
              style={[
                styles.title,
                {
                  color: colors.foreground,
                  fontFamily: typography.fontFamily.sansBold,
                  fontSize: typography.fontSize['3xl'],
                },
              ]}
            >
              AgriSence
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  color: colors.mutedForeground,
                  fontFamily: typography.fontFamily.sans,
                  fontSize: typography.fontSize.base,
                },
              ]}
            >
              {isLogin
                ? 'Empowering farmers with AI insights'
                : 'Create your account to start farming smarter'}
            </Text>
          </View>

          <View style={styles.form}>
            {!isLogin && (
              <Input
                label="Full Name"
                placeholder="Enter your name"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            )}
            <Input
              label="Email Address"
              placeholder="farmer@agrisence.org"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <View style={styles.passwordWrapper}>
              <Input
                label="Password"
                placeholder="Min. 6 characters"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                style={[styles.eyeIcon, { top: labelOffset(spacing) }]}
                onPress={() => setShowPassword(!showPassword)}
                activeOpacity={0.7}
              >
                {showPassword ? (
                  <EyeOff size={20} color={colors.mutedForeground} />
                ) : (
                  <Eye size={20} color={colors.mutedForeground} />
                )}
              </TouchableOpacity>
            </View>

            {isLogin && (
              <TouchableOpacity
                onPress={() => {
                  setResetEmail(email.trim());
                  setShowResetModal(true);
                }}
                style={{ alignSelf: 'flex-end', marginTop: -6 }}
                activeOpacity={0.7}
              >
                <Text
                  style={{
                    color: colors.primary,
                    fontFamily: typography.fontFamily.sansMedium,
                    fontSize: typography.fontSize.sm,
                  }}
                >
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            )}

            {error ? (
              <Text
                style={[
                  styles.errorText,
                  {
                    color: colors.destructive,
                    fontFamily: typography.fontFamily.sansMedium,
                    fontSize: typography.fontSize.sm,
                  },
                ]}
              >
                {error}
              </Text>
            ) : null}

            <Button
              variant="default"
              size="lg"
              isLoading={isLoading}
              disabled={isAuthPending}
              onPress={handleAuth}
              style={[styles.submitButton, { marginTop: spacing[4] }]}
            >
              {isLogin ? 'Sign In' : 'Create Account'}
            </Button>
          </View>

          <View style={styles.dividerContainer}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text
              style={[
                styles.dividerText,
                {
                  color: colors.mutedForeground,
                  fontFamily: typography.fontFamily.sans,
                  fontSize: typography.fontSize.sm,
                  backgroundColor: colors.background,
                  paddingHorizontal: spacing[3],
                },
              ]}
            >
              OR CONTINUE WITH
            </Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <Button
            variant="outline"
            size="lg"
            isLoading={isGoogleLoading}
            disabled={isLoading || isGoogleLoading}
            onPress={handleGoogleSignIn}
            style={styles.googleButton}
          >
            Sign in with Google
          </Button>

          <View style={[styles.toggleContainer, { marginTop: spacing[6] }]}>
            <Text
              style={[
                styles.toggleText,
                {
                  color: colors.mutedForeground,
                  fontFamily: typography.fontFamily.sans,
                  fontSize: typography.fontSize.base,
                },
              ]}
            >
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setError('');
                setIsLogin(!isLogin);
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.toggleLink,
                  {
                    color: colors.primary,
                    fontFamily: typography.fontFamily.sansSemiBold,
                    fontSize: typography.fontSize.base,
                  },
                ]}
              >
                {isLogin ? 'Sign Up' : 'Sign In'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={showResetModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: typography.fontFamily.sansBold }]}>
              Reset Password
            </Text>
            <Text style={[styles.modalDesc, { color: colors.mutedForeground, fontFamily: typography.fontFamily.sans }]}>
              Enter your registered email to receive a password reset link.
            </Text>
            <Input
              label="Email Address"
              placeholder="farmer@agrisence.org"
              keyboardType="email-address"
              autoCapitalize="none"
              value={resetEmail}
              onChangeText={setResetEmail}
            />
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
              <Button
                variant="outline"
                label="Cancel"
                style={{ flex: 1 }}
                onPress={() => setShowResetModal(false)}
                disabled={isResetting}
              />
              <Button
                label="Send Link"
                style={{ flex: 1 }}
                isLoading={isResetting}
                onPress={handleSendReset}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const labelOffset = (spacing: any) => 38; // fixed offset for text inputs to align eye button vertically

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    width: 72,
    height: 72,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  form: {
    width: '100%',
    gap: 16,
  },
  passwordWrapper: {
    position: 'relative',
    width: '100%',
  },
  eyeIcon: {
    position: 'absolute',
    right: 14,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButton: {
    width: '100%',
    alignSelf: 'stretch',
  },
  errorText: {
    textAlign: 'center',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    width: '100%',
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {},
  googleButton: {
    width: '100%',
    alignSelf: 'stretch',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleText: {},
  toggleLink: {},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  modalTitle: {
    fontSize: 18,
  },
  modalDesc: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 4,
  },
});
