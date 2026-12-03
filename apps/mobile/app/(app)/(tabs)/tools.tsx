import React from 'react';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import {
  Camera,
  CloudSun,
  FlaskConical,
  Handshake,
  Landmark,
  Leaf,
  LineChart,
  Satellite,
  ScanLine,
  ScrollText,
  Store,
  Video,
} from 'lucide-react-native';
import { useTheme } from '../../../src/theme';
import { useI18n } from '../../../src/i18n';
import {
  AppHeader,
  FarmBackdrop,
  useDockContentInset,
  JournalCard,
  SectionHeader,
  StaggerEntrance,
  useJournalTextStyle,
} from '../../../src/components/journal';

const AERIAL_HERO = require('../../../assets/images/photos/field-aerial-green.jpg');

interface ToolItem {
  title: string;
  desc: string;
  href:
    | '/(app)/medicinal-plants'
    | '/(app)/satellite-health'
    | '/(app)/soil-advisor'
    | '/(app)/weather'
    | '/(app)/live-advisor'
    | '/(app)/loan-assistant'
    | '/(app)/market-matchmaking'
    | '/(app)/market'
    | '/(app)/schemes'
    | '/(app)/fertilizer-finder';
  icon: React.ReactNode;
  tag?: string;
}

export default function ToolsHubScreen() {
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

  const diagnoseTools: ToolItem[] = [
    {
      title: t('tools.medicinalTitle'),
      desc: t('tools.medicinalDesc'),
      href: '/(app)/medicinal-plants',
      icon: <Leaf size={22} strokeWidth={1.75} color={colors.primary} />,
    },
  ];

  const monitorTools: ToolItem[] = [
    {
      title: t('tools.satelliteTitle'),
      desc: t('tools.satelliteDesc'),
      href: '/(app)/satellite-health',
      icon: <Satellite size={22} strokeWidth={1.75} color={colors.primary} />,
      tag: t('common.betaTag'),
    },
    {
      title: t('tools.soilTitle'),
      desc: t('tools.soilDesc'),
      href: '/(app)/soil-advisor',
      icon: <FlaskConical size={22} strokeWidth={1.75} color={colors.primary} />,
    },
    {
      title: t('tools.weatherTitle'),
      desc: t('tools.weatherDesc'),
      href: '/(app)/weather',
      icon: <CloudSun size={22} strokeWidth={1.75} color={colors.primary} />,
    },
  ];

  const planFinanceTools: ToolItem[] = [
    {
      title: t('tools.liveAdvisorTitle'),
      desc: t('tools.liveAdvisorDesc'),
      href: '/(app)/live-advisor',
      icon: <Video size={22} strokeWidth={1.75} color={colors.accent} />,
      tag: t('common.betaTag'),
    },
    {
      title: t('tools.loanTitle'),
      desc: t('tools.loanDesc'),
      href: '/(app)/loan-assistant',
      icon: <Landmark size={22} strokeWidth={1.75} color={colors.primary} />,
    },
    {
      title: t('tools.matchmakingTitle'),
      desc: t('tools.matchmakingDesc'),
      href: '/(app)/market-matchmaking',
      icon: <Handshake size={22} strokeWidth={1.75} color={colors.primary} />,
    },
    {
      title: t('tools.marketTitle'),
      desc: t('tools.marketDesc'),
      href: '/(app)/market',
      icon: <LineChart size={22} strokeWidth={1.75} color={colors.primary} />,
    },
    {
      title: t('tools.schemesTitle'),
      desc: t('tools.schemesDesc'),
      href: '/(app)/schemes',
      icon: <ScrollText size={22} strokeWidth={1.75} color={colors.primary} />,
    },
    {
      title: t('tools.fertilizerTitle'),
      desc: t('tools.fertilizerDesc'),
      href: '/(app)/fertilizer-finder',
      icon: <Store size={22} strokeWidth={1.75} color={colors.primary} />,
    },
  ];

  const renderToolItem = (item: ToolItem) => (
    <JournalCard
      key={item.href}
      style={styles.toolRow}
      title={item.title}
      description={item.desc}
      icon={item.icon}
      iconTint={item.href === '/(app)/live-advisor' ? colors.accentSoft : colors.primarySoft}
      showChevron={!item.tag}
      trailingElement={
        item.tag ? (
          <View
            style={[
              styles.tagBadge,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: borderRadius.tile,
              },
            ]}
          >
            <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
              {item.tag}
            </Text>
          </View>
        ) : undefined
      }
      onPress={() => router.push(item.href)}
    />
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FarmBackdrop />

      {isFocused && (
        <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor="transparent" translucent />
      )}

      <AppHeader
        style={styles.header}
        title={t('tools.title')}
        subtitle={t('tools.subtitle')}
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
        {/* Diagnose Section — Hero Crop Diagnosis + Medicinal Plants */}
        <StaggerEntrance index={0} style={styles.section}>
          <SectionHeader title={t('tools.sectionDiagnose')} />

          <JournalCard
            style={styles.heroTapTarget}
            onPress={() => router.push('/(app)/disease-check')}
            accessibilityLabel={t('tools.cropDiagnosisTitle')}
          >
            <ImageBackground
              source={AERIAL_HERO}
              style={[
                styles.heroCard,
                { borderColor: colors.border, borderRadius: borderRadius.card },
              ]}
              imageStyle={{ borderRadius: borderRadius.card }}
              resizeMode="cover"
            >
              <LinearGradient
                colors={[
                  'rgba(10, 31, 19, 0.45)',
                  'rgba(10, 31, 19, 0.78)',
                  'rgba(10, 31, 19, 0.94)',
                ]}
                locations={[0, 0.55, 1]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.heroHeaderRow}>
                <View style={styles.heroIconBox}>
                  <ScanLine size={24} strokeWidth={1.75} color="#AED594" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[textStyle('title2'), { color: '#FFFFFF' }]}>
                    {t('tools.cropDiagnosisTitle')}
                  </Text>
                  <Text
                    style={[
                      textStyle('body'),
                      { color: 'rgba(255,255,255,0.82)', marginTop: 4 },
                    ]}
                  >
                    {t('tools.cropDiagnosisDesc')}
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.heroCtaBtn,
                  {
                    backgroundColor: '#EEF4E8',
                    borderRadius: borderRadius.pill,
                  },
                ]}
              >
                <Camera
                  size={18}
                  strokeWidth={2}
                  color="#245D40"
                />
                <Text
                  style={[
                    textStyle('bodyStrong'),
                    { color: '#245D40' },
                  ]}
                >
                  {t('tools.cropDiagnosisAction')}
                </Text>
              </View>
            </ImageBackground>
          </JournalCard>

          <View style={[styles.toolGroup, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: borderRadius.card }]}>
            {diagnoseTools.map((item, index) => (
              <React.Fragment key={item.href}>
                {index > 0 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
                {renderToolItem(item)}
              </React.Fragment>
            ))}
          </View>
        </StaggerEntrance>

        {/* Monitor Section */}
        <StaggerEntrance index={1} style={styles.section}>
          <SectionHeader title={t('tools.sectionMonitor')} />
          <View style={[styles.toolGroup, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: borderRadius.card }]}>
            {monitorTools.map((item, index) => (
              <React.Fragment key={item.href}>
                {index > 0 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
                {renderToolItem(item)}
              </React.Fragment>
            ))}
          </View>
        </StaggerEntrance>

        {/* Plan and Finance Section */}
        <StaggerEntrance index={2} style={styles.section}>
          <SectionHeader title={t('tools.sectionPlanFinance')} />
          <View style={[styles.toolGroup, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: borderRadius.card }]}>
            {planFinanceTools.map((item, index) => (
              <React.Fragment key={item.href}>
                {index > 0 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
                {renderToolItem(item)}
              </React.Fragment>
            ))}
          </View>
        </StaggerEntrance>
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
    gap: 24,
  },
  section: {
    gap: 12,
  },
  toolGroup: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  toolRow: {
    borderRadius: 0,
    borderWidth: 0,
    paddingVertical: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 72,
  },
  heroTapTarget: {
    padding: 0,
    borderWidth: 0,
  },
  heroCard: {
    padding: 20,
    borderWidth: 1,
    overflow: 'hidden',
    gap: 18,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  heroIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(118, 189, 59, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(118, 189, 59, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  heroCtaBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingHorizontal: 14,
  },
  tagBadge: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: 8,
  },
});
