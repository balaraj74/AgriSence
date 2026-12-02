import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import {
  Bell,
  BookOpen,
  CircleHelp,
  Globe,
  Layers,
  LogOut,
  Mail,
  Pen,
  Phone,
  Shield,
  Sprout,
  Sun,
  User,
} from 'lucide-react-native';
import { useTheme, type AppLocale } from '../../../src/theme';
import { useI18n } from '../../../src/i18n';
import { useAuth } from '../../../src/hooks/useAuth';
import { useDashboardStats } from '../../../src/hooks/useFarmerContext';
import {
  sendPasswordReset,
  signOut,
  updateUserDisplayName,
} from '../../../src/services/auth';
import { useAuthStore } from '../../../src/store/auth.store';
import { queryClient } from '../../_layout';
import {
  AppHeader,
  AppLogo,
  DraggableSheet,
  IconButton,
  JournalCard,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  SegmentedControl,
  StaggerEntrance,
  useJournalTextStyle,
} from '../../../src/components/journal';

const NOTIF_STORAGE_KEY = '@agrisence/notifications';
const BIOMETRIC_STORAGE_KEY = '@agrisence/biometric_lock';

type SeasonKey = 'kharif' | 'rabi' | 'zaid';

function getCurrentSeasonKey(): SeasonKey {
  const month = new Date().getMonth() + 1;
  if (month >= 6 && month <= 10) return 'kharif';
  if (month >= 11 || month <= 2) return 'rabi';
  return 'zaid';
}

function getInitials(name: string): string {
  const cleanName = (name || 'Farmer').trim();
  const parts = cleanName.split(/\s+/).filter(Boolean);
  if (parts.length >= 2 && parts[0] && parts[parts.length - 1]) {
    const firstChar = parts[0][0] || '';
    const lastChar = parts[parts.length - 1]![0] || '';
    return `${firstChar}${lastChar}`.toUpperCase();
  }
  if (parts[0]) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return 'FA';
}

type ProfileModalType =
  | null
  | 'editProfile'
  | 'notifications'
  | 'security'
  | 'guide'
  | 'support';

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const setUser = useAuthStore((s) => s.setUser);
  const { stats } = useDashboardStats(user?.uid);
  const {
    appearanceMode,
    setAppearanceMode,
    colors,
    borderRadius,
    elevation,
    isDark,
  } = useTheme();
  const { locale, setLocale, t } = useI18n();
  const textStyle = useJournalTextStyle();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const [signingOut, setSigningOut] = useState(false);
  const [activeModal, setActiveModal] = useState<ProfileModalType>(null);

  const [editName, setEditName] = useState(user?.displayName ?? '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState({
    weatherAlerts: true,
    diseaseAlerts: true,
    marketAlerts: true,
    cropReminders: true,
  });

  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);

  const openEditProfile = () => {
    setEditName(user?.displayName ?? '');
    setActiveModal('editProfile');
  };

  useEffect(() => {
    AsyncStorage.getItem(NOTIF_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          setNotifPrefs((prev) => ({ ...prev, ...JSON.parse(raw) }));
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(BIOMETRIC_STORAGE_KEY)
      .then((val) => setBiometricEnabled(val === 'true'))
      .catch(() => {});

    Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ])
      .then(([hasHw, isEnrolled]) => setBiometricSupported(hasHw && isEnrolled))
      .catch(() => setBiometricSupported(false));
  }, []);

  const updateNotifPref = (key: keyof typeof notifPrefs, val: boolean) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: val };
      AsyncStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const handleToggleBiometric = async (enable: boolean) => {
    if (enable) {
      if (!biometricSupported) {
        Alert.alert(
          'Unavailable',
          'No enrolled fingerprint or biometric hardware detected on this device.',
        );
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Verify biometric identity to enable App Lock',
      });
      if (!res.success) return;
    }
    setBiometricEnabled(enable);
    AsyncStorage.setItem(BIOMETRIC_STORAGE_KEY, String(enable)).catch(() => {});
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Validation', 'Display name cannot be empty.');
      return;
    }
    setIsSavingProfile(true);
    try {
      const updatedUser = await updateUserDisplayName(editName);
      if (updatedUser) {
        setUser(updatedUser);
      }
      setActiveModal(null);
      Alert.alert('Saved', 'Profile name updated successfully.');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Could not update profile.';
      Alert.alert('Error', message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleResetPassword = async () => {
    if (!user?.email) {
      Alert.alert('Unavailable', 'No email address is linked to this account.');
      return;
    }
    try {
      await sendPasswordReset(user.email);
      Alert.alert('Email Sent', `A password reset link was sent to ${user.email}.`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to send reset email.';
      Alert.alert('Error', message);
    }
  };

  const handleSignOut = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Alert.alert(t('profile.signOut'), t('profile.signOutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.signOut'),
        style: 'destructive',
        onPress: async () => {
          try {
            setSigningOut(true);
            queryClient.clear();
            await signOut();
            router.replace('/(auth)');
          } catch (error) {
            console.error('Failed to sign out:', error);
            Alert.alert('Error', 'Failed to sign out. Please try again.');
          } finally {
            setSigningOut(false);
          }
        },
      },
    ]);
  };

  const displayName = user?.displayName ?? 'Farmer';
  const hasPhoto = Boolean(user?.photoURL);
  const seasonKey = getCurrentSeasonKey();
  const seasonLabel = t(`seasons.${seasonKey}`);

  const modalTitle =
    activeModal === 'editProfile'
      ? t('profile.editProfile')
      : activeModal === 'notifications'
      ? t('profile.notifications')
      : activeModal === 'security'
      ? t('profile.security')
      : activeModal === 'guide'
      ? t('profile.guide')
      : activeModal === 'support'
      ? t('profile.support')
      : undefined;

  const glassBg = isDark ? 'rgba(19, 43, 29, 0.78)' : 'rgba(255, 255, 255, 0.82)';
  const glassBorder = isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(220, 214, 198, 0.92)';
  const glassSheen = isDark
    ? ['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.01)']
    : ['rgba(255, 255, 255, 0.95)', 'rgba(246, 245, 240, 0.55)'];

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

      <AppHeader title={t('profile.title')} scrollY={scrollY} />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) + 32 },
        ]}
      >
        {/* Profile Identity Header Card */}
        <StaggerEntrance index={0}>
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: glassBg,
                borderColor: glassBorder,
                borderRadius: borderRadius.card,
                ...(isDark ? {} : elevation.card),
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={glassSheen}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.heroTop}>
              <View
                style={[
                  styles.avatarRing,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primary,
                  },
                ]}
              >
                {hasPhoto ? (
                  <Image
                    source={{ uri: user?.photoURL ?? undefined }}
                    style={styles.avatarImg}
                  />
                ) : (
                  <Text
                    style={[
                      textStyle('title2'),
                      { color: colors.primary, fontWeight: '700' },
                    ]}
                  >
                    {getInitials(displayName)}
                  </Text>
                )}
              </View>

              <View style={styles.heroInfo}>
                <View style={styles.nameRow}>
                  <Text
                    style={[textStyle('title2'), { color: colors.ink, flex: 1 }]}
                    numberOfLines={2}
                  >
                    {displayName}
                  </Text>
                  <IconButton
                    icon={<Pen size={18} strokeWidth={1.75} color={colors.primary} />}
                    onPress={openEditProfile}
                    accessibilityLabel={t('profile.editProfile')}
                  />
                </View>

                {user?.email ? (
                  <Text
                    style={[textStyle('caption'), { color: colors.inkSecondary }]}
                    numberOfLines={1}
                  >
                    {user.email}
                  </Text>
                ) : null}

                <View
                  style={[
                    styles.seasonPill,
                    {
                      backgroundColor: colors.primarySoft,
                      borderRadius: borderRadius.pill,
                    },
                  ]}
                >
                  <Sprout size={14} strokeWidth={1.75} color={colors.primary} />
                  <Text
                    numberOfLines={1}
                    style={[
                      textStyle('caption'),
                      { color: colors.primary, fontWeight: '600', flexShrink: 0 },
                    ]}
                  >
                    {t('profile.activeSeason', { season: seasonLabel })}
                  </Text>
                </View>
              </View>
            </View>

            {/* Three Divided Stats */}
            <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
              <View style={styles.statCell}>
                <Text
                  style={[
                    textStyle('title1'),
                    styles.statNumeral,
                    { color: colors.ink },
                  ]}
                >
                  {stats?.totalFields ?? 0}
                </Text>
                <Text
                  style={[textStyle('caption'), { color: colors.inkSecondary }]}
                  numberOfLines={1}
                >
                  {t('profile.fieldsStat')}
                </Text>
              </View>

              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

              <View style={styles.statCell}>
                <Text
                  style={[
                    textStyle('title1'),
                    styles.statNumeral,
                    { color: colors.ink },
                  ]}
                >
                  {stats?.activeCrops ?? 0}
                </Text>
                <Text
                  style={[textStyle('caption'), { color: colors.inkSecondary }]}
                  numberOfLines={1}
                >
                  {t('profile.cropsStat')}
                </Text>
              </View>

              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

              <View style={styles.statCell}>
                <Text
                  style={[
                    textStyle('title2'),
                    styles.statNumeral,
                    { color: colors.ink },
                  ]}
                  numberOfLines={1}
                >
                  {seasonLabel}
                </Text>
                <Text
                  style={[textStyle('caption'), { color: colors.inkSecondary }]}
                  numberOfLines={1}
                >
                  {t('profile.seasonStat')}
                </Text>
              </View>
            </View>
          </View>
        </StaggerEntrance>

        {/* Preferences Section */}
        <StaggerEntrance index={1} style={styles.sectionBlock}>
          <SectionHeader title={t('profile.groupPreferences')} />

          <View
            style={[
              styles.prefsCard,
              {
                backgroundColor: glassBg,
                borderColor: glassBorder,
                borderRadius: borderRadius.card,
                ...(isDark ? {} : elevation.card),
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={glassSheen}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.prefGroup}>
              <View style={styles.prefHeader}>
                <Sun size={18} strokeWidth={1.75} color={colors.primary} />
                <Text style={[textStyle('bodyStrong'), { color: colors.ink }]}>
                  {t('profile.appearance')}
                </Text>
              </View>
              <SegmentedControl<'system' | 'light' | 'dark'>
                value={appearanceMode}
                onChange={setAppearanceMode}
                options={[
                  { value: 'system', label: t('profile.modeSystem') },
                  { value: 'light', label: t('profile.modeLight') },
                  { value: 'dark', label: t('profile.modeDark') },
                ]}
              />
            </View>

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            <View style={styles.prefGroup}>
              <View style={styles.prefHeader}>
                <Globe size={18} strokeWidth={1.75} color={colors.primary} />
                <Text style={[textStyle('bodyStrong'), { color: colors.ink }]}>
                  {t('profile.language')}
                </Text>
              </View>
              <SegmentedControl<AppLocale>
                value={locale}
                onChange={setLocale}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'hi', label: 'हिन्दी' },
                  { value: 'kn', label: 'ಕನ್ನಡ' },
                ]}
              />
            </View>
          </View>
        </StaggerEntrance>

        {/* Account Section */}
        <StaggerEntrance index={2} style={styles.sectionBlock}>
          <SectionHeader title={t('profile.groupAccount')} />
          <View style={styles.stackList}>
            <JournalCard
              title={t('profile.editProfile')}
              description={displayName}
              icon={<User size={20} strokeWidth={1.75} color={colors.primary} />}
              iconTint={colors.primarySoft}
              showChevron
              onPress={openEditProfile}
            />
            <JournalCard
              title={t('profile.notifications')}
              description={t('profile.notificationsDesc')}
              icon={<Bell size={20} strokeWidth={1.75} color={colors.accent} />}
              iconTint={colors.accentSoft}
              showChevron
              onPress={() => setActiveModal('notifications')}
            />
            <JournalCard
              title={t('profile.security')}
              description={
                biometricEnabled ? t('profile.securityOn') : t('profile.securityOff')
              }
              icon={<Shield size={20} strokeWidth={1.75} color={colors.primary} />}
              iconTint={colors.primarySoft}
              showChevron
              onPress={() => setActiveModal('security')}
            />
          </View>
        </StaggerEntrance>

        {/* Help Section */}
        <StaggerEntrance index={3} style={styles.sectionBlock}>
          <SectionHeader title={t('profile.groupHelp')} />
          <View style={styles.stackList}>
            <JournalCard
              title={t('profile.guide')}
              description={t('profile.guideDesc')}
              icon={<BookOpen size={20} strokeWidth={1.75} color={colors.primary} />}
              iconTint={colors.primarySoft}
              showChevron
              onPress={() => setActiveModal('guide')}
            />
            <JournalCard
              title={t('profile.support')}
              description={t('profile.supportDesc')}
              icon={<CircleHelp size={20} strokeWidth={1.75} color={colors.info} />}
              iconTint={colors.surfaceMuted}
              showChevron
              onPress={() => setActiveModal('support')}
            />
          </View>
        </StaggerEntrance>

        {/* About Section (moved quietly out of AI Hub) */}
        <StaggerEntrance index={4} style={styles.sectionBlock}>
          <SectionHeader title={t('profile.groupAbout')} />
          <View
            style={[
              styles.aboutCard,
              {
                backgroundColor: glassBg,
                borderColor: glassBorder,
                borderRadius: borderRadius.card,
                ...(isDark ? {} : elevation.card),
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={glassSheen}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.aboutHeader}>
              <AppLogo size={44} />
              <View style={styles.aboutMeta}>
                <Text style={[textStyle('bodyStrong'), { color: colors.ink }]}>
                  {t('profile.aboutTitle')}
                </Text>
                <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                  {t('profile.aboutDev')} • v1.0.0
                </Text>
              </View>
            </View>

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            <JournalCard
              variant="list"
              title={t('profile.aboutContact')}
              description="balarajr483@gmail.com"
              icon={<Mail size={19} strokeWidth={1.75} color={colors.primary} />}
              iconTint={colors.primarySoft}
              showChevron
              onPress={() =>
                Linking.openURL('mailto:balarajr483@gmail.com').catch(() => {})
              }
              style={styles.embeddedCard}
            />

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            <JournalCard
              variant="list"
              title={t('profile.aboutPreview')}
              icon={<Layers size={19} strokeWidth={1.75} color={colors.inkSecondary} />}
              iconTint={colors.surfaceMuted}
              showChevron
              onPress={() => router.push('/(app)/design-system')}
              style={styles.embeddedCard}
            />
          </View>
        </StaggerEntrance>

        {/* Sign Out */}
        <StaggerEntrance index={5} style={styles.sectionBlock}>
          <Pressable
            onPress={handleSignOut}
            disabled={signingOut}
            accessibilityRole="button"
            accessibilityLabel={t('profile.signOut')}
            style={({ pressed }) => [
              styles.signOutBtn,
              {
                backgroundColor: pressed ? colors.surfaceMuted : colors.surface,
                borderColor: colors.danger,
                borderRadius: borderRadius.card,
                opacity: signingOut ? 0.6 : 1,
              },
            ]}
          >
            <LogOut size={19} strokeWidth={1.75} color={colors.danger} />
            <Text style={[textStyle('bodyStrong'), { color: colors.danger }]}>
              {t('profile.signOut')}
            </Text>
          </Pressable>
        </StaggerEntrance>
      </Animated.ScrollView>

      {/* Bottom Sheets */}
      <DraggableSheet
        visible={activeModal !== null}
        onClose={() => setActiveModal(null)}
        title={modalTitle}
      >
        {activeModal === 'editProfile' && (
          <View style={styles.sheetBody}>
            <Text style={[textStyle('label'), { color: colors.inkSecondary }]}>
              {t('profile.displayName')}
            </Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder={t('profile.displayName')}
              placeholderTextColor={colors.inkTertiary}
              style={[
                textStyle('body'),
                styles.sheetInput,
                {
                  color: colors.ink,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceMuted,
                  borderRadius: borderRadius.input,
                },
              ]}
            />
            <PrimaryButton
              label={t('profile.saveProfile')}
              onPress={handleSaveProfile}
              loading={isSavingProfile}
              haptic
            />
          </View>
        )}

        {activeModal === 'notifications' && (
          <View style={styles.sheetBody}>
            {[
              { key: 'weatherAlerts' as const, label: 'Weather and rain warnings' },
              { key: 'diseaseAlerts' as const, label: 'Crop disease outbreak alerts' },
              { key: 'marketAlerts' as const, label: 'Mandi price alerts' },
              { key: 'cropReminders' as const, label: 'Crop calendar task reminders' },
            ].map((item) => (
              <View key={item.key} style={styles.switchRow}>
                <Text style={[textStyle('body'), { color: colors.ink, flex: 1 }]}>
                  {item.label}
                </Text>
                <Switch
                  value={notifPrefs[item.key]}
                  onValueChange={(v) => updateNotifPref(item.key, v)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.surface}
                />
              </View>
            ))}
          </View>
        )}

        {activeModal === 'security' && (
          <View style={styles.sheetBody}>
            <View style={styles.switchRow}>
              <View style={styles.switchLabelCol}>
                <Text style={[textStyle('bodyStrong'), { color: colors.ink }]}>
                  Biometric app lock
                </Text>
                <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                  {biometricSupported
                    ? 'Require fingerprint or face unlock before opening app data'
                    : 'Enroll biometrics in device settings to enable'}
                </Text>
              </View>
              <Switch
                value={biometricEnabled}
                onValueChange={handleToggleBiometric}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.surface}
              />
            </View>

            <SecondaryButton
              label="Send password reset email"
              onPress={handleResetPassword}
            />
          </View>
        )}

        {activeModal === 'guide' && (
          <View style={styles.sheetBody}>
            <ScrollView style={styles.guideScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.guideList}>
                <View
                  style={[
                    styles.guideItem,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: borderRadius.tile,
                    },
                  ]}
                >
                  <Text style={[textStyle('bodyStrong'), { color: colors.ink }]}>
                    Kharif (June to October)
                  </Text>
                  <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                    Monsoon crops: paddy, maize, cotton, soybean, tur. Watch leaf blight and waterlogging with Satellite health.
                  </Text>
                </View>

                <View
                  style={[
                    styles.guideItem,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: borderRadius.tile,
                    },
                  ]}
                >
                  <Text style={[textStyle('bodyStrong'), { color: colors.ink }]}>
                    Rabi (November to February)
                  </Text>
                  <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                    Winter crops: wheat, gram, mustard, onion. Check Soil advisor before basal fertilizer application.
                  </Text>
                </View>

                <View
                  style={[
                    styles.guideItem,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: borderRadius.tile,
                    },
                  ]}
                >
                  <Text style={[textStyle('bodyStrong'), { color: colors.ink }]}>
                    Zaid (March to May)
                  </Text>
                  <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                    Summer crops: moong, watermelon, vegetables. Schedule drip irrigation during high heat.
                  </Text>
                </View>
              </View>
            </ScrollView>

            <PrimaryButton
              label="Open crop calendar"
              onPress={() => {
                setActiveModal(null);
                router.push('/(app)/crops');
              }}
              haptic
            />
          </View>
        )}

        {activeModal === 'support' && (
          <View style={styles.sheetBody}>
            <Text style={[textStyle('bodyStrong'), { color: colors.ink }]}>
              Common questions
            </Text>
            <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
              Crop scans are saved automatically under Records once a leaf is checked. Map your field boundaries in Field mapping to unlock satellite stress readings. AI tools require an active connection.
            </Text>
            <View style={styles.supportActions}>
              <SecondaryButton
                label="Call"
                icon={<Phone size={17} strokeWidth={1.75} color={colors.primary} />}
                onPress={() => Linking.openURL('tel:+918431206594').catch(() => {})}
                style={styles.flexBtn}
              />
              <PrimaryButton
                label="Email"
                icon={<Mail size={17} strokeWidth={1.75} color={colors.onPrimary} />}
                onPress={() =>
                  Linking.openURL('mailto:balarajr483@gmail.com').catch(() => {})
                }
                style={styles.flexBtn}
              />
            </View>
          </View>
        )}
      </DraggableSheet>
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
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 24,
  },
  heroCard: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
  },
  avatarRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  heroInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seasonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 6,
    gap: 2,
  },
  statDivider: {
    width: 1,
    marginVertical: 10,
  },
  statNumeral: {
    fontFamily: 'Fraunces_600SemiBold',
    fontVariant: ['tabular-nums'],
  },
  sectionBlock: {
    gap: 12,
  },
  prefsCard: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  prefGroup: {
    padding: 16,
    gap: 12,
  },
  prefHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowDivider: {
    height: 1,
  },
  stackList: {
    gap: 10,
  },
  aboutCard: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  aboutMeta: {
    flex: 1,
    gap: 2,
  },
  embeddedCard: {
    borderWidth: 0,
    borderRadius: 0,
    shadowOpacity: 0,
    elevation: 0,
  },
  signOutBtn: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  sheetBody: {
    gap: 16,
  },
  sheetInput: {
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  switchRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchLabelCol: {
    flex: 1,
    gap: 2,
  },
  guideScroll: {
    maxHeight: 300,
  },
  guideList: {
    gap: 10,
  },
  guideItem: {
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  supportActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  flexBtn: {
    flex: 1,
  },
});
