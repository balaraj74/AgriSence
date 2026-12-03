import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ImageBackground,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import LinearGradient from 'react-native-linear-gradient';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Camera,
  Droplets,
  HeartPulse,
  IndianRupee,
  Map as MapIcon,
  MapPin,
  RefreshCw,
  MessageSquare,
  Search,
  Sprout,
  TrendingUp,
  Wind,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../../src/theme';
import { useI18n, type TranslationKey } from '../../../src/i18n';
import { useAuth } from '../../../src/hooks/useAuth';
import { useDashboardStats } from '../../../src/hooks/useFarmerContext';
import { useLocationStore } from '../../../src/store/location.store';
import { getFields } from '../../../src/services/firestore';
import { getWeather } from '../../../src/services/ai';
import {
  AppLogo,
  FarmBackdrop,
  IconButton,
  useDockContentInset,
  CardSkeleton,
  ContentCrossFade,
  InlineError,
  JournalCard,
  MetricCard,
  MetricSkeleton,
  OfflineBanner,
  PrimaryButton,
  SectionHeader,
  StaggerEntrance,
  WeatherStrip,
  renderWmoIcon,
  useJournalTextStyle,
} from '../../../src/components/journal';

const AERIAL_FIELD_PHOTO = require('../../../assets/images/photos/field-aerial-green.jpg');

const DEFAULT_CROPS = [
  {
    name: 'Wheat',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?q=80&w=300',
  },
  {
    name: 'Grapes',
    image: 'https://images.unsplash.com/photo-1537640538966-79f369143f8f?q=80&w=300',
  },
  {
    name: 'Potato',
    image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?q=80&w=300',
  },
  {
    name: 'Mango',
    image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?q=80&w=300',
  },
  {
    name: 'Corn',
    image: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?q=80&w=300',
  },
  {
    name: 'Rice',
    image: 'https://images.unsplash.com/photo-1568254183919-78a4f43a2877?q=80&w=300',
  },
];

function weatherConditionKey(code?: number): TranslationKey {
  if (code === undefined || code === null) return 'weather.clear';
  if (code === 0) return 'weather.clear';
  if (code >= 1 && code <= 3) return 'weather.partlyCloudy';
  if (code >= 45 && code <= 48) return 'weather.fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'weather.rain';
  if (
    code === 71 ||
    code === 73 ||
    code === 75 ||
    code === 77 ||
    code === 85 ||
    code === 86
  ) {
    return 'weather.snow';
  }
  if (code >= 95) return 'weather.storm';
  return 'weather.cloudy';
}

function isBadSprayWeather(
  code?: number,
  wind?: number | null,
  humidity?: number | null
): boolean {
  if ((code ?? 0) >= 51) return true;
  if ((wind ?? 0) > 15) return true;
  if ((humidity ?? 0) > 85) return true;
  return false;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'FA').toUpperCase();
}

export default function HomeScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const dockInset = useDockContentInset();
  const { user } = useAuth();
  const { stats, context, isLoading, isError: statsError, refetch } = useDashboardStats(user?.uid);
  const { location, fetchLocation } = useLocationStore();
  const { colors, isDark, spacing, borderRadius, elevation, reducedMotion, motion } = useTheme();
  const { t, bcp47Code } = useI18n();
  const textStyle = useJournalTextStyle();

  const [baseTimestamp] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDayId, setSelectedDayId] = useState<number>(0);
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: fieldsList,
    isLoading: fieldsLoading,
    isError: fieldsError,
    refetch: refetchFields,
  } = useQuery({
    queryKey: ['fields', user?.uid],
    queryFn: () => getFields(user!.uid),
    enabled: !!user?.uid,
  });

  const weatherCoords = location ?? { latitude: 12.9716, longitude: 77.5946 };
  const {
    data: weatherData,
    isLoading: weatherLoading,
    isError: weatherError,
    refetch: refetchWeather,
  } = useQuery({
    queryKey: ['dashboard-weather', weatherCoords.latitude, weatherCoords.longitude],
    queryFn: () => getWeather({ lat: weatherCoords.latitude, lon: weatherCoords.longitude }),
    staleTime: 1000 * 60 * 15,
  });

  const weatherDays = useMemo(() => {
    const weekdays = new Intl.DateTimeFormat(bcp47Code, { weekday: 'short' });
    if (weatherData?.daily && weatherData.daily.length > 0) {
      return weatherData.daily.slice(0, 5).map((item, i) => {
        const d = new Date(item.date);
        const validDate = !isNaN(d.getTime()) ? d : new Date(baseTimestamp + i * 86400000);
        const wCode = i === 0 ? weatherData.current?.weatherCode ?? item.weatherCode : item.weatherCode;
        const dailyItem = item as typeof item & {
          humidity?: number | null;
          windSpeed?: number | null;
        };
        const humidity =
          typeof dailyItem.humidity === 'number'
            ? dailyItem.humidity
            : i === 0
            ? weatherData.current?.humidity ?? null
            : null;
        const wind =
          typeof dailyItem.windSpeed === 'number'
            ? Math.round(dailyItem.windSpeed)
            : i === 0 && weatherData.current
            ? Math.round(weatherData.current.windSpeed)
            : null;
        const avgTemp = Math.round(
          i === 0 && weatherData.current
            ? weatherData.current.temperature
            : (item.maxTemp + item.minTemp) / 2
        );
        return {
          id: i,
          day: i === 0 ? t('home.today') : weekdays.format(validDate),
          temp: avgTemp,
          humidity,
          wind,
          weatherCode: wCode,
          condition: t(weatherConditionKey(wCode)),
          isToday: i === 0,
        };
      });
    }

    return Array.from({ length: 5 }, (_, i) => {
      const d = new Date(baseTimestamp + i * 86400000);
      return {
        id: i,
        day: i === 0 ? t('home.today') : weekdays.format(d),
        temp: null as number | null,
        humidity: null as number | null,
        wind: null as number | null,
        weatherCode: undefined as number | undefined,
        condition: weatherLoading ? t('home.weatherLoading') : t('home.weatherUnavailable'),
        isToday: i === 0,
      };
    });
  }, [baseTimestamp, bcp47Code, t, weatherData, weatherLoading]);

  const todayLabel = new Intl.DateTimeFormat(bcp47Code, { weekday: 'long', day: 'numeric', month: 'long' }).format(baseTimestamp);
  const activeDay = weatherDays[selectedDayId] ?? weatherDays[0]!;

  const greetingTitle = useMemo(() => {
    const rawName = user?.displayName?.trim();
    if (rawName) {
      const firstName = rawName.split(/\s+/)[0] || rawName;
      return t('greetings.named', { name: firstName });
    }
    const hour = new Date().getHours();
    if (hour < 12) return t('greetings.morning');
    if (hour < 17) return t('greetings.afternoon');
    return t('greetings.evening');
  }, [t, user?.displayName]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.allSettled([refetch(), refetchFields(), fetchLocation(true), refetchWeather()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleLocationTarget = () => {
    Alert.alert(
      t('home.locationSet'),
      'Open Field Mapping to view or mark your farm plots?',
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('records.fieldsTitle'), onPress: () => router.push('/(app)/field-mapping') },
      ]
    );
  };

  const fields = useMemo(() => fieldsList ?? [], [fieldsList]);
  const filteredFields = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fields.filter((f) => {
      const matchesQuery =
        !q ||
        f.fieldName.toLowerCase().includes(q) ||
        (f.village || '').toLowerCase().includes(q) ||
        (f.cropName || '').toLowerCase().includes(q);
      const matchesCrop =
        !selectedCrop ||
        (f.cropName || '').toLowerCase().includes(selectedCrop.toLowerCase());
      return matchesQuery && matchesCrop;
    });
  }, [fields, searchQuery, selectedCrop]);

  const cropItems = useMemo(() => {
    const activeCropNames = context?.crops?.names ?? [];
    if (activeCropNames.length > 0) {
      return activeCropNames.map((name) => {
        const match = DEFAULT_CROPS.find((c) => c.name.toLowerCase() === name.toLowerCase());
        return { name, image: match?.image ?? DEFAULT_CROPS[0]!.image };
      });
    }
    return DEFAULT_CROPS;
  }, [context?.crops?.names]);

  const displayName = user?.displayName?.trim() || 'Farmer';
  const hasPhoto = Boolean(user?.photoURL);
  const badSpray = isBadSprayWeather(activeDay.weatherCode, activeDay.wind, activeDay.humidity);

  const hasOfflineCachedError =
    (statsError || fieldsError || weatherError) && (!!stats || !!fieldsList || !!weatherData);
  const hasBlockingWeatherError = weatherError && !weatherData;
  const locationName =
    weatherData?.location?.name?.split(',')[0] ||
    (location ? t('home.locationSet') : t('home.locationNeeded'));

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FarmBackdrop />
      {isFocused ? (
        <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor="transparent" translucent />
      ) : null}

      <View
        style={[
          styles.masthead,
          {
            paddingTop: insets.top + spacing[2],
            paddingHorizontal: spacing.screenPadding,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <AppLogo size={32} />
          <Text style={[textStyle('bodyStrong'), { color: colors.primary }]}>AgriSence</Text>
        </View>
        <View style={styles.mastheadActions}>
          <IconButton
            icon={<RefreshCw size={18} strokeWidth={1.75} color={colors.primary} />}
            accessibilityLabel={t('home.refresh')}
            onPress={handleRefresh}
            disabled={refreshing}
            style={{ borderRadius: 24 }}
          />
          <Pressable
            onPress={() => router.push('/(app)/(tabs)/profile')}
            accessibilityRole="button"
            accessibilityLabel={t('tabs.profile')}
            style={({ pressed }) => [
              styles.avatarButton,
              { backgroundColor: pressed ? colors.surfaceMuted : colors.primarySoft },
            ]}
          >
            {hasPhoto ? (
              <Image source={{ uri: user?.photoURL ?? undefined }} style={styles.avatarImage} />
            ) : (
              <Text style={[textStyle('label'), { color: colors.primary }]}>
                {getInitials(displayName)}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={{ paddingBottom: dockInset }}
      >
        <View style={[styles.dashboardIntro, { paddingHorizontal: spacing.screenPadding }]}>
          <Text style={[textStyle('body'), { color: colors.inkSecondary }]}>{greetingTitle}</Text>
          <Text accessibilityRole="header" style={[textStyle('display'), { color: colors.ink }]}>
            {t('home.farmToday')}
          </Text>
          <Text style={[textStyle('label'), { color: colors.inkSecondary }]}>
            {todayLabel}
          </Text>
        </View>

        <View style={{ paddingHorizontal: spacing.screenPadding }}>
          {hasOfflineCachedError ? <OfflineBanner /> : null}

          <StaggerEntrance>
            {hasBlockingWeatherError ? (
              <InlineError message={t('home.weatherUnavailable')} onRetry={() => refetchWeather()} />
            ) : (
              <View style={styles.weatherCard}>
                <Pressable
                  onPress={() => router.push('/(app)/weather')}
                  accessibilityRole="button"
                  accessibilityLabel={t('tools.weatherTitle')}
                  style={({ pressed }) => [styles.weatherHeader, pressed && { opacity: 0.7 }]}
                >
                  <View style={styles.weatherHeading}>
                    <Text style={[textStyle('title2'), { color: colors.ink }]}>
                      {t('home.weatherLabel')}
                    </Text>
                    <View style={styles.weatherLocation}>
                      <MapPin size={13} strokeWidth={1.75} color={colors.inkSecondary} />
                      <Text style={[textStyle('caption'), { color: colors.inkSecondary, flexShrink: 1 }]}>
                        {locationName}
                      </Text>
                    </View>
                  </View>
                  <ArrowUpRight size={19} strokeWidth={1.75} color={colors.primary} />
                </Pressable>

                <Animated.View
                  key={activeDay.id}
                  entering={reducedMotion ? undefined : FadeIn.duration(motion.duration.fast)}
                  style={[
                    styles.weatherSplit,
                    {
                      backgroundColor: isDark ? 'rgba(25,40,32,0.32)' : 'rgba(255,255,255,0.32)',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <BlurView pointerEvents="none" intensity={45} blurReductionFactor={2} experimentalBlurMethod="dimezisBlurView" tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
                  <View style={styles.weatherReading}>
                    <View style={styles.tempRow}>
                      {renderWmoIcon(activeDay.weatherCode, 27, colors.accent)}
                      <Text
                        style={[textStyle('metric'), styles.weatherTempNum, { color: colors.ink }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {activeDay.temp !== null ? `${activeDay.temp}°C` : '—'}
                      </Text>
                    </View>
                    <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                      {activeDay.condition}
                    </Text>
                  </View>

                  <View style={styles.weatherStats}>
                    {[
                      {
                        label: t('home.humidity'),
                        value: activeDay.humidity !== null ? `${activeDay.humidity}%` : '—',
                        Icon: Droplets,
                      },
                      {
                        label: t('home.wind'),
                        value: activeDay.wind !== null ? `${activeDay.wind} km/h` : '—',
                        Icon: Wind,
                      },
                    ].map(({ label, value, Icon }) => (
                      <View key={label} style={styles.weatherMetricLine}>
                        <Icon size={14} strokeWidth={1.75} color={colors.primary} />
                        <Text style={[textStyle('caption'), { color: colors.inkSecondary, flexShrink: 1 }]}>
                          {label}
                        </Text>
                        <Text style={[textStyle('label'), styles.weatherStatNum, { color: colors.ink }]}>
                          {value}
                        </Text>
                      </View>
                    ))}
                    {activeDay.wind !== null && activeDay.humidity !== null ? (
                      <Text
                        style={[textStyle('caption'), { color: badSpray ? colors.accent : colors.primary }]}
                      >
                        {t(badSpray ? 'home.sprayCautionShort' : 'home.sprayGoodShort')}
                      </Text>
                    ) : null}
                  </View>
                </Animated.View>

                <WeatherStrip days={weatherDays} selectedId={activeDay.id} onSelect={setSelectedDayId} />
              </View>
            )}
          </StaggerEntrance>
        </View>

        <View style={[styles.bodySections, { paddingHorizontal: spacing.screenPadding }]}>
          <StaggerEntrance index={1}>
            <SectionHeader title={t('home.shortcuts')} style={styles.sectionGap} />
            <View style={styles.shortcutsRow}>
              {[
                {
                  label: t('home.scanCrop'),
                  href: '/(app)/disease-check' as const,
                  icon: <Camera size={19} strokeWidth={1.75} color={colors.primary} />,
                },
                {
                  label: t('home.askAi'),
                  href: '/(app)/chatbot' as const,
                  icon: <MessageSquare size={19} strokeWidth={1.75} color={colors.primary} />,
                },
                {
                  label: t('home.marketPrices'),
                  href: '/(app)/market' as const,
                  icon: <TrendingUp size={19} strokeWidth={1.75} color={colors.primary} />,
                },
              ].map((item) => (
                <JournalCard
                  key={item.href}
                  onPress={() => router.push(item.href)}
                  accessibilityLabel={item.label}
                  style={styles.shortcutTile}
                >
                  <View style={styles.shortcutInner}>
                    <View
                      style={[
                        styles.shortcutCircle,
                        { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      {item.icon}
                    </View>
                    <Text
                      style={[textStyle('label'), styles.shortcutLabel, { color: colors.ink }]}
                      numberOfLines={2}
                    >
                      {item.label}
                    </Text>
                  </View>
                </JournalCard>
              ))}
            </View>
          </StaggerEntrance>
          <StaggerEntrance index={2}>
            <SectionHeader
              title={t('home.myFields')}
              onActionPress={() => router.push('/(app)/field-mapping')}
              style={styles.sectionGap}
            />
            <View style={styles.searchRow}>
              <View style={[styles.fieldSearch, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Search size={18} strokeWidth={1.75} color={colors.inkSecondary} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={t('home.searchPlaceholder')}
                  placeholderTextColor={colors.inkTertiary}
                  selectionColor={colors.primary}
                  returnKeyType="search"
                  onSubmitEditing={Keyboard.dismiss}
                  style={[textStyle('body'), styles.fieldSearchInput, { color: colors.ink }]}
                  accessibilityLabel={t('home.searchPlaceholder')}
                />
                {searchQuery ? (
                  <Pressable
                    onPress={() => setSearchQuery('')}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.clear')}
                  >
                    <X size={16} strokeWidth={1.75} color={colors.inkSecondary} />
                  </Pressable>
                ) : null}
              </View>
              <IconButton
                onPress={handleLocationTarget}
                accessibilityLabel={t('records.fieldsTitle')}
                icon={<MapPin size={19} strokeWidth={1.75} color={colors.primary} />}
              />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.cropPillsRow}
            >
              <Pressable
                onPress={() => setSelectedCrop(null)}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedCrop === null }}
                accessibilityLabel={t('home.allCrops')}
                style={[
                  styles.cropPill,
                  {
                    backgroundColor: selectedCrop === null ? colors.primarySoft : colors.surface,
                    borderColor: selectedCrop === null ? colors.primary : colors.border,
                    borderRadius: borderRadius.tile,
                  },
                ]}
              >
                <Sprout size={15} strokeWidth={1.75} color={colors.primary} />
                <Text
                  style={[textStyle('label'), { color: selectedCrop === null ? colors.primary : colors.ink }]}
                  numberOfLines={1}
                >
                  {t('home.allCrops')}
                </Text>
              </Pressable>

              {cropItems.map((crop) => {
                const selected = selectedCrop === crop.name;
                return (
                  <Pressable
                    key={crop.name}
                    onPress={() => setSelectedCrop(selected ? null : crop.name)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={crop.name}
                    style={[
                      styles.cropPill,
                      {
                        backgroundColor: selected ? colors.primarySoft : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                        borderRadius: borderRadius.tile,
                      },
                    ]}
                  >
                    <Image source={{ uri: crop.image }} style={styles.cropPillAvatar} />
                    <Text
                      style={[
                        textStyle('label'),
                        { color: selected ? colors.primary : colors.ink },
                      ]}
                      numberOfLines={1}
                    >
                      {crop.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <ContentCrossFade
              loading={fieldsLoading}
              skeleton={
                <View style={styles.stackGap}>
                  <CardSkeleton />
                  <CardSkeleton />
                </View>
              }
            >
              {fields.length === 0 ? (
                <ImageBackground
                  source={AERIAL_FIELD_PHOTO}
                  style={[
                    styles.emptyFieldHero,
                    elevation.card(isDark),
                    { borderColor: colors.border },
                  ]}
                  imageStyle={styles.fieldPhotoImg}
                  resizeMode="cover"
                >
                  <LinearGradient
                    colors={['rgba(10, 31, 19, 0.28)', 'rgba(10, 31, 19, 0.88)']}
                    locations={[0, 0.72]}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.emptyFieldContent}>
                    <View style={styles.areaBadgeFrosted}>
                      <Sprout size={14} strokeWidth={1.75} color="#76BD3B" />
                      <Text style={[textStyle('caption'), { color: '#FFFFFF' }]}>
                        {t('records.fieldsTitle')}
                      </Text>
                    </View>
                    <View style={styles.emptyFieldTextGroup}>
                      <Text style={[textStyle('title2'), { color: '#FFFFFF' }]}>
                        {t('home.addFirstField')}
                      </Text>
                      <Text
                        style={[textStyle('caption'), { color: 'rgba(255,255,255,0.82)' }]}
                        numberOfLines={2}
                      >
                        {t('home.addFirstFieldDesc')}
                      </Text>
                    </View>
                    <PrimaryButton
                      label={t('home.addFieldBtn')}
                      onPress={() => router.push('/(app)/field-mapping')}
                      haptic
                    />
                  </View>
                </ImageBackground>
              ) : filteredFields.length === 0 ? (
                <JournalCard
                  title={t('common.reset')}
                  description={
                    selectedCrop
                      ? t('home.noFieldsForCrop', { crop: selectedCrop })
                      : t('records.noSearchMatch')
                  }
                  icon={<Sprout size={20} strokeWidth={1.75} color={colors.primary} />}
                  showChevron
                  onPress={() => {
                    setSearchQuery('');
                    setSelectedCrop(null);
                  }}
                />
              ) : (
                <View style={styles.stackGap}>
                  {filteredFields.slice(0, 3).map((field) => (
                    <Pressable
                      key={field.id}
                      onPress={() => router.push('/(app)/field-mapping')}
                      accessibilityRole="button"
                      accessibilityLabel={field.fieldName}
                    >
                      <ImageBackground
                        source={AERIAL_FIELD_PHOTO}
                        style={[
                          styles.fieldPhotoCard,
                          elevation.card(isDark),
                          { borderColor: colors.border },
                        ]}
                        imageStyle={styles.fieldPhotoImg}
                        resizeMode="cover"
                      >
                        <LinearGradient
                          colors={[
                            'rgba(10, 24, 15, 0.18)',
                            'rgba(10, 24, 15, 0.48)',
                            'rgba(10, 24, 15, 0.88)',
                          ]}
                          locations={[0, 0.5, 1]}
                          style={StyleSheet.absoluteFill}
                        />

                        <View style={styles.fieldTopBadges}>
                          <View style={styles.areaBadgeFrosted}>
                            <Sprout size={13} strokeWidth={2} color="#76BD3B" />
                            <Text
                              style={[
                                textStyle('label'),
                                { color: '#FFFFFF', fontVariant: ['tabular-nums'] },
                              ]}
                            >
                              {Number(field.area ?? 0).toFixed(1)} {t('common.acresShort')}
                            </Text>
                          </View>

                          <View style={styles.areaBadgeFrosted}>
                            <Text style={[textStyle('caption'), { color: '#FFFFFF' }]}>
                              {field.cropName || t('home.mapped')}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.fieldBottomRow}>
                          <View style={styles.fieldMetaCol}>
                            <View style={styles.fieldLocRow}>
                              <MapPin size={12} strokeWidth={1.75} color="rgba(255,255,255,0.8)" />
                              <Text
                                style={[
                                  textStyle('caption'),
                                  { color: 'rgba(255,255,255,0.82)' },
                                ]}
                                numberOfLines={1}
                              >
                                {field.village || field.cropName || t('home.mapped')}
                              </Text>
                            </View>
                            <Text
                              style={[textStyle('title2'), { color: '#FFFFFF' }]}
                              numberOfLines={1}
                            >
                              {field.fieldName}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.fieldArrowBtn,
                              { backgroundColor: isDark ? colors.primary : '#FFFFFF' },
                            ]}
                          >
                            <ArrowUpRight
                              size={20}
                              strokeWidth={2}
                              color={isDark ? colors.onPrimary : '#122017'}
                            />
                          </View>
                        </View>
                      </ImageBackground>
                    </Pressable>
                  ))}
                </View>
              )}
            </ContentCrossFade>
          </StaggerEntrance>

          <StaggerEntrance index={3}>
            <SectionHeader
              title={t('home.farmInsights')}
              onActionPress={() => router.push('/(app)/(tabs)/records')}
              style={styles.sectionGap}
            />
            <ContentCrossFade
              loading={isLoading}
              skeleton={
                <View style={styles.metricsGrid}>
                  <MetricSkeleton style={styles.metricCell} />
                  <MetricSkeleton style={styles.metricCell} />
                  <MetricSkeleton style={styles.metricCell} />
                  <MetricSkeleton style={styles.metricCell} />
                </View>
              }
            >
              <View style={styles.metricsGrid}>
                <MetricCard
                  label={t('home.mappedArea')}
                  numericValue={
                    stats?.totalAreaAcres && stats.totalAreaAcres > 0
                      ? stats.totalAreaAcres
                      : null
                  }
                  formatValue={(v) => `${v.toFixed(1)} ${t('common.acresShort')}`}
                  delta={
                    stats && stats.totalFields > 0
                      ? `${stats.totalFields} ${t('home.mapped').toLowerCase()}`
                      : undefined
                  }
                  deltaTone="positive"
                  emptyHint={t('home.hintMapField')}
                  icon={<MapIcon size={18} strokeWidth={1.75} color={colors.primary} />}
                  onPress={() => router.push('/(app)/field-mapping')}
                  style={styles.metricCell}
                />
                <MetricCard
                  label={t('home.activeCrops')}
                  numericValue={
                    stats?.activeCrops && stats.activeCrops > 0 ? stats.activeCrops : null
                  }
                  emptyHint={t('home.hintAddCrop')}
                  icon={<Sprout size={18} strokeWidth={1.75} color={colors.primary} />}
                  onPress={() => router.push('/(app)/crops')}
                  style={styles.metricCell}
                />
                <MetricCard
                  label={t('home.healthScore')}
                  numericValue={
                    stats && (stats.recentDiagnoses ?? 0) > 0 ? stats.healthScore : null
                  }
                  formatValue={(v) => `${Math.round(v)}%`}
                  emptyHint={t('home.hintRunScan')}
                  icon={<HeartPulse size={18} strokeWidth={1.75} color={colors.primary} />}
                  onPress={() => router.push('/(app)/disease-check')}
                  style={styles.metricCell}
                />
                <MetricCard
                  label={t('home.monthlySpend')}
                  numericValue={
                    stats?.monthlyExpenses && stats.monthlyExpenses > 0
                      ? stats.monthlyExpenses
                      : null
                  }
                  formatValue={(v) => `₹${Math.round(v).toLocaleString('en-IN')}`}
                  emptyHint={t('home.hintAddExpense')}
                  icon={<IndianRupee size={18} strokeWidth={1.75} color={colors.primary} />}
                  onPress={() => router.push('/(app)/expenses')}
                  style={styles.metricCell}
                />
              </View>
            </ContentCrossFade>
          </StaggerEntrance>

        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  masthead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 9,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  mastheadActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  dashboardIntro: {
    paddingTop: 16,
    paddingBottom: 18,
    gap: 4,
  },
  weatherCard: {
    gap: 10,
  },
  weatherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 44,
  },
  weatherHeading: {
    flex: 1,
    gap: 3,
  },
  weatherLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  weatherSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  weatherReading: {
    flex: 1,
    gap: 3,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  weatherTempNum: {
    flexShrink: 1,
    fontSize: 40,
    lineHeight: 46,
  },
  weatherStats: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 5,
  },
  weatherMetricLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  weatherStatNum: {
    fontVariant: ['tabular-nums'],
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  fieldSearch: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fieldSearchInput: {
    flex: 1,
    paddingVertical: 8,
  },
  bodySections: {
    marginTop: 20,
    gap: 24,
  },
  cropPillsRow: {
    gap: 10,
    paddingBottom: 12,
  },
  cropPill: {
    minHeight: 44,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cropPillAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  sectionGap: {
    marginBottom: 10,
  },
  stackGap: {
    gap: 12,
  },
  fieldPhotoCard: {
    height: 188,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 16,
    justifyContent: 'space-between',
  },
  fieldPhotoImg: {
    borderRadius: 24,
  },
  fieldTopBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  areaBadgeFrosted: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 24, 15, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  fieldBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  fieldMetaCol: {
    flex: 1,
    gap: 2,
  },
  fieldLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fieldArrowBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  emptyFieldHero: {
    minHeight: 210,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 18,
    justifyContent: 'flex-end',
  },
  emptyFieldContent: {
    gap: 12,
    alignItems: 'flex-start',
  },
  emptyFieldTextGroup: {
    gap: 4,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCell: {
    flexBasis: '45%',
    flexGrow: 1,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  shortcutTile: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  shortcutInner: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
  },
  shortcutLabel: {
    textAlign: 'center',
  },
  shortcutCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
