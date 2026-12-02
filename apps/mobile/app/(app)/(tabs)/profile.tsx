import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  Image,
  Switch,
  Modal,
  TextInput,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { useTheme } from '../../../src/theme';
import { useAuth } from '../../../src/hooks/useAuth';
import { useDashboardStats } from '../../../src/hooks/useFarmerContext';
import {
  signOut,
  updateUserDisplayName,
  sendPasswordReset,
} from '../../../src/services/auth';
import { useAuthStore } from '../../../src/store/auth.store';
import { queryClient } from '../../_layout';
import {
  LogOut,
  Moon,
  Sun,
  Shield,
  Bell,
  ChevronRight,
  BookOpen,
  Phone,
  CircleHelp as HelpCircle,
  Pen as Edit3,
  X,
  Mail,
} from 'lucide-react-native';

const NOTIF_STORAGE_KEY = '@agrisence/notifications';
const BIOMETRIC_STORAGE_KEY = '@agrisence/biometric_lock';

function getCurrentSeason(): string {
  const month = new Date().getMonth() + 1;
  if (month >= 6 && month <= 10) return 'Kharif';
  if (month >= 11 || month <= 2) return 'Rabi';
  return 'Zaid';
}

// ─── Initials Avatar ──────────────────────────────────────────────────────────
function InitialsAvatar({ name, size = 80 }: { name: string; size?: number }) {
  const cleanName = (name || 'Farmer').trim();
  const parts = cleanName.split(/\s+/).filter(Boolean);
  let initials = '';
  if (parts.length >= 2 && parts[0] && parts[parts.length - 1]) {
    const firstChar = parts[0][0] || '';
    const lastChar = parts[parts.length - 1]![0] || '';
    initials = `${firstChar}${lastChar}`.toUpperCase();
  } else if (parts[0]) {
    initials = parts[0].slice(0, 2).toUpperCase();
  } else {
    initials = 'FA';
  }
  return (
    <View
      style={[
        initialsStyles.container,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Text style={[initialsStyles.text, { fontSize: size * 0.32 }]}>
        {initials}
      </Text>
    </View>
  );
}

const initialsStyles = StyleSheet.create({
  container: {
    backgroundColor: '#ff7a00',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    color: '#fff',
    fontWeight: '700',
  },
});

// ─── Screen ───────────────────────────────────────────────────────────────────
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
  const { colors, typography, colorScheme, toggleTheme } = useTheme();
  const [signingOut, setSigningOut] = useState(false);
  const [activeModal, setActiveModal] = useState<ProfileModalType>(null);

  // Edit profile state
  const [editName, setEditName] = useState(user?.displayName ?? '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Notification preferences
  const [notifPrefs, setNotifPrefs] = useState({
    weatherAlerts: true,
    diseaseAlerts: true,
    marketAlerts: true,
    cropReminders: true,
  });

  // Biometric lock state
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);

  useEffect(() => {
    setEditName(user?.displayName ?? '');
  }, [user?.displayName]);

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
          'No enrolled fingerprint or biometric hardware detected on this device.'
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
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not update profile.');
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
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to send reset email.');
    }
  };

  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();

  const displayName = user?.displayName ?? 'Farmer Partner';
  const hasPhoto = !!user?.photoURL;

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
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
      ],
    );
  };

  const profileOptions = [
    {
      title: 'Notifications',
      desc: 'Weather, disease & mandi alerts',
      icon: Bell,
      color: '#ff7a00',
      onPress: () => setActiveModal('notifications'),
    },
    {
      title: 'Privacy & Security',
      desc: biometricEnabled ? 'Biometric lock active' : 'Biometrics & password reset',
      icon: Shield,
      color: '#8b5cf6',
      onPress: () => setActiveModal('security'),
    },
    {
      title: 'Farming Guide',
      desc: 'Seasonal cultivation handbook',
      icon: BookOpen,
      color: '#10b981',
      onPress: () => setActiveModal('guide'),
    },
    {
      title: 'Support & Help',
      desc: 'FAQs and direct support',
      icon: HelpCircle,
      color: '#2563eb',
      onPress: () => setActiveModal('support'),
    },
    {
      title: 'Contact AgriSence',
      desc: 'balarajr483@gmail.com • +91 8431206594',
      icon: Phone,
      color: '#d97706',
      onPress: () =>
        Alert.alert('Contact AgriSence', 'Phone: +91 8431206594\nEmail: balarajr483@gmail.com', [
          { text: 'Call', onPress: () => Linking.openURL('tel:+918431206594').catch(() => {}) },
          { text: 'Email', onPress: () => Linking.openURL('mailto:balarajr483@gmail.com').catch(() => {}) },
          { text: 'Close', style: 'cancel' },
        ]),
    },
  ];

  // Light glassmorphic card background
  const glassCardBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.85)';
  const glassBorder = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)';

  return (
    <View style={[styles.safe, { backgroundColor: isDark ? '#0f1117' : '#f4f6f9' }]}>
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <View style={[styles.header, { backgroundColor: isDark ? '#0f1117' : '#f4f6f9', paddingTop: insets.top + 10 }]}>
        <Text
          style={[
            styles.headerTitle,
            { color: colors.foreground, fontFamily: typography.fontFamily.sansBold },
          ]}
        >
          My Profile
        </Text>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            setEditName(user?.displayName ?? '');
            setActiveModal('editProfile');
          }}
          style={[styles.editBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)' }]}
        >
          <Edit3 size={18} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8 }}
      >
        {/* ── Hero User Card ───────────────────────────────────────────── */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: glassCardBg,
              borderColor: glassBorder,
              ...Platform.select({
                ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16 },
                android: { elevation: 4 },
              }),
            },
          ]}
        >
          <View style={styles.heroTop}>
            {/* Avatar */}
            <View style={[styles.avatarRing, { borderColor: '#ff7a00' }]}>
              {hasPhoto ? (
                <Image source={{ uri: user!.photoURL! }} style={styles.avatarImg} />
              ) : (
                <InitialsAvatar name={displayName} size={76} />
              )}
            </View>
            {/* Info */}
            <View style={styles.heroInfo}>
              <Text
                style={[styles.userName, { color: colors.foreground, fontFamily: typography.fontFamily.sansBold }]}
              >
                {displayName}
              </Text>
              <Text
                style={[styles.userEmail, { color: colors.mutedForeground, fontFamily: typography.fontFamily.sans }]}
              >
                {user?.email ?? 'farmer@agrisence.org'}
              </Text>
              <View style={[styles.badge, { backgroundColor: '#ff7a0018', borderColor: '#ff7a0030' }]}>
                <View style={styles.greenDot} />
                <Text style={[styles.badgeText, { fontFamily: typography.fontFamily.sansMedium, color: '#ff7a00' }]}>
                  Active Farmer
                </Text>
              </View>
            </View>
          </View>

          {/* Stats row */}
          <View style={[styles.statsRow, { borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}>
            {[
              { label: 'Fields', value: String(stats?.totalFields ?? 0) },
              { label: 'Crops', value: String(stats?.activeCrops ?? 0) },
              { label: 'Season', value: getCurrentSeason() },
            ].map((s, i, arr) => (
              <View
                key={s.label}
                style={[
                  styles.statItem,
                  i < arr.length - 1 && {
                    borderRightWidth: 1,
                    borderRightColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  },
                ]}
              >
                <Text style={[styles.statValue, { color: colors.foreground, fontFamily: typography.fontFamily.sansBold }]}>
                  {s.value}
                </Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground, fontFamily: typography.fontFamily.sans }]}>
                  {s.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Theme Toggle Card ────────────────────────────────────────── */}
        <View
          style={[
            styles.glassCard,
            {
              backgroundColor: glassCardBg,
              borderColor: glassBorder,
              marginTop: 16,
              ...Platform.select({
                ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10 },
                android: { elevation: 3 },
              }),
            },
          ]}
        >
          <View style={styles.themeRow}>
            <View style={[styles.themeIconBox, { backgroundColor: isDark ? '#1e2a3a' : '#fff3e6' }]}>
              {isDark ? (
                <Moon size={20} color="#60a5fa" />
              ) : (
                <Sun size={20} color="#ff7a00" />
              )}
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[styles.settingTitle, { color: colors.foreground, fontFamily: typography.fontFamily.sansSemiBold }]}>
                {isDark ? 'Dark Mode' : 'Light Mode'}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.mutedForeground, fontFamily: typography.fontFamily.sans }]}>
                Switch visual appearance
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: '#e5e7eb', true: '#374151' }}
              thumbColor={isDark ? '#60a5fa' : '#ff7a00'}
            />
          </View>
        </View>

        {/* ── Settings List ─────────────────────────────────────────────── */}
        <View
          style={[
            styles.glassCard,
            {
              backgroundColor: glassCardBg,
              borderColor: glassBorder,
              marginTop: 16,
              overflow: 'hidden',
              ...Platform.select({
                ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10 },
                android: { elevation: 3 },
              }),
            },
          ]}
        >
          {profileOptions.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              style={[
                styles.optionRow,
                idx > 0 && {
                  borderTopWidth: 1,
                  borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                },
              ]}
              onPress={item.onPress}
              activeOpacity={0.65}
            >
              <View style={[styles.optionIconBox, { backgroundColor: `${item.color}15` }]}>
                <item.icon size={20} color={item.color} />
              </View>
              <View style={styles.optionText}>
                <Text style={[styles.optionName, { color: colors.foreground, fontFamily: typography.fontFamily.sansSemiBold }]}>
                  {item.title}
                </Text>
                <Text style={[styles.optionDesc, { color: colors.mutedForeground, fontFamily: typography.fontFamily.sans }]}>
                  {item.desc}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          ))}
        </View>

        {/* ── App Info ─────────────────────────────────────────────────── */}
        <Text style={[styles.versionText, { color: colors.mutedForeground, fontFamily: typography.fontFamily.sans }]}>
          AgriSence v1.0.0 — Made with 💚 for Indian Farmers
        </Text>

        {/* ── Sign Out Button ──────────────────────────────────────────── */}
        <TouchableOpacity
          style={[
            styles.signOutBtn,
            {
              backgroundColor: isDark ? 'rgba(239,68,68,0.12)' : 'rgba(220,38,38,0.08)',
              borderColor: isDark ? 'rgba(239,68,68,0.3)' : 'rgba(220,38,38,0.2)',
            },
          ]}
          onPress={handleSignOut}
          activeOpacity={0.7}
          disabled={signingOut}
        >
          <LogOut size={20} color="#dc2626" />
          <Text style={[styles.signOutText, { fontFamily: typography.fontFamily.sansSemiBold }]}>
            {signingOut ? 'Signing out...' : 'Sign Out'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── Profile Modals ─────────────────────────────────────────────── */}
      <Modal
        visible={activeModal !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: isDark ? '#141820' : '#ffffff', borderColor: glassBorder },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: typography.fontFamily.sansBold }]}>
                {activeModal === 'editProfile' && 'Edit Profile'}
                {activeModal === 'notifications' && 'Notification Preferences'}
                {activeModal === 'security' && 'Privacy & Security'}
                {activeModal === 'guide' && 'Seasonal Farming Guide'}
                {activeModal === 'support' && 'Support & Help'}
              </Text>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.modalCloseBtn}>
                <X size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            {activeModal === 'editProfile' && (
              <View style={{ gap: 14 }}>
                <Text style={[styles.modalLabel, { color: colors.mutedForeground }]}>Display Name</Text>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Enter your name"
                  placeholderTextColor={colors.mutedForeground}
                  style={[
                    styles.modalInput,
                    { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background },
                  ]}
                />
                <TouchableOpacity
                  onPress={handleSaveProfile}
                  disabled={isSavingProfile}
                  style={[styles.modalPrimaryBtn, { backgroundColor: '#ff7a00' }]}
                >
                  <Text style={styles.modalPrimaryBtnText}>
                    {isSavingProfile ? 'Saving...' : 'Save Changes'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {activeModal === 'notifications' && (
              <View style={{ gap: 14 }}>
                {[
                  { key: 'weatherAlerts' as const, label: 'Weather & Rain Warnings' },
                  { key: 'diseaseAlerts' as const, label: 'Crop Disease Outbreak Alerts' },
                  { key: 'marketAlerts' as const, label: 'Mandi Price Alerts' },
                  { key: 'cropReminders' as const, label: 'Crop Calendar Task Reminders' },
                ].map((item) => (
                  <View key={item.key} style={styles.modalSwitchRow}>
                    <Text style={{ color: colors.foreground, flex: 1, fontFamily: typography.fontFamily.sansMedium }}>
                      {item.label}
                    </Text>
                    <Switch
                      value={notifPrefs[item.key]}
                      onValueChange={(v) => updateNotifPref(item.key, v)}
                      trackColor={{ false: '#d1d5db', true: '#ff7a00' }}
                      thumbColor="#ffffff"
                    />
                  </View>
                ))}
              </View>
            )}

            {activeModal === 'security' && (
              <View style={{ gap: 16 }}>
                <View style={styles.modalSwitchRow}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={{ color: colors.foreground, fontFamily: typography.fontFamily.sansSemiBold }}>
                      Biometric App Lock
                    </Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}>
                      {biometricSupported
                        ? 'Use fingerprint / face unlock before opening sensitive actions'
                        : 'Enroll biometrics in device Settings to enable'}
                    </Text>
                  </View>
                  <Switch
                    value={biometricEnabled}
                    onValueChange={handleToggleBiometric}
                    trackColor={{ false: '#d1d5db', true: '#8b5cf6' }}
                    thumbColor="#ffffff"
                  />
                </View>

                <TouchableOpacity
                  onPress={handleResetPassword}
                  style={[styles.modalPrimaryBtn, { backgroundColor: '#8b5cf6' }]}
                >
                  <Text style={styles.modalPrimaryBtnText}>Send Password Reset Email</Text>
                </TouchableOpacity>
              </View>
            )}

            {activeModal === 'guide' && (
              <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
                <View style={{ gap: 12 }}>
                  <View style={[styles.guideCard, { borderColor: colors.border }]}>
                    <Text style={[styles.guideTitle, { color: colors.foreground }]}>Kharif (Jun – Oct)</Text>
                    <Text style={[styles.guideDesc, { color: colors.mutedForeground }]}>
                      Monsoon cropping: Paddy, Maize, Cotton, Soybean, Tur. Monitor leaf blight & waterlogging via Satellite Health.
                    </Text>
                  </View>
                  <View style={[styles.guideCard, { borderColor: colors.border }]}>
                    <Text style={[styles.guideTitle, { color: colors.foreground }]}>Rabi (Nov – Feb)</Text>
                    <Text style={[styles.guideDesc, { color: colors.mutedForeground }]}>
                      Winter cropping: Wheat, Gram, Mustard, Onion. Use Soil Advisor before basal NPK application.
                    </Text>
                  </View>
                  <View style={[styles.guideCard, { borderColor: colors.border }]}>
                    <Text style={[styles.guideTitle, { color: colors.foreground }]}>Zaid (Mar – May)</Text>
                    <Text style={[styles.guideDesc, { color: colors.mutedForeground }]}>
                      Summer cropping: Moong, Watermelon, Vegetables. Schedule drip irrigation during high ETc.
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      setActiveModal(null);
                      router.push('/(app)/crops');
                    }}
                    style={[styles.modalPrimaryBtn, { backgroundColor: '#10b981' }]}
                  >
                    <Text style={styles.modalPrimaryBtnText}>Open Crop Calendar</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}

            {activeModal === 'support' && (
              <View style={{ gap: 12 }}>
                <Text style={{ color: colors.foreground, fontFamily: typography.fontFamily.sansSemiBold }}>
                  Frequently Asked Questions
                </Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 13, lineHeight: 19 }}>
                  • Disease scans are saved automatically under your History tab when a plant leaf is detected.{'\n'}
                  • Map your field polygons in Field Mapping to unlock Satellite Stress & Water Balance insights.{'\n'}
                  • AI features require an active internet connection.
                </Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
                  <TouchableOpacity
                    onPress={() => Linking.openURL('tel:+918431206594').catch(() => {})}
                    style={[styles.modalPrimaryBtn, { flex: 1, backgroundColor: '#2563eb' }]}
                  >
                    <Phone size={16} color="#fff" />
                    <Text style={styles.modalPrimaryBtnText}>Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => Linking.openURL('mailto:balarajr483@gmail.com').catch(() => {})}
                    style={[styles.modalPrimaryBtn, { flex: 1, backgroundColor: '#10b981' }]}
                  >
                    <Mail size={16} color="#fff" />
                    <Text style={styles.modalPrimaryBtnText}>Email</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerTitle: {
    fontSize: 24,
    letterSpacing: -0.5,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Hero card
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    gap: 16,
  },
  avatarRing: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 3,
    overflow: 'hidden',
    flexShrink: 0,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  heroInfo: {
    flex: 1,
    gap: 3,
  },
  userName: {
    fontSize: 19,
    letterSpacing: -0.4,
  },
  userEmail: {
    fontSize: 13,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
    marginTop: 4,
    gap: 5,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4ade80',
  },
  badgeText: {
    fontSize: 11,
  },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    gap: 2,
  },
  statValue: {
    fontSize: 18,
  },
  statLabel: {
    fontSize: 11,
  },

  // Glass card
  glassCard: {
    borderRadius: 20,
    borderWidth: 1,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  themeIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingTitle: {
    fontSize: 15,
  },
  settingDesc: {
    fontSize: 12,
    marginTop: 2,
  },

  // Options
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 14,
  },
  optionIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionText: {
    flex: 1,
  },
  optionName: {
    fontSize: 15,
  },
  optionDesc: {
    fontSize: 12,
    marginTop: 2,
  },

  // Version
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 24,
    marginBottom: 12,
  },

  // Sign out
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 16,
    marginBottom: 8,
  },
  signOutText: {
    fontSize: 16,
    color: '#dc2626',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalLabel: {
    fontSize: 13,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  modalPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 4,
  },
  modalPrimaryBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  modalSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  guideCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  guideTitle: {
    fontWeight: '700',
    fontSize: 14,
  },
  guideDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
});
