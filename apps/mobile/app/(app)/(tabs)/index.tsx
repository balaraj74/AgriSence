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
  MessageSquare,
  Search,
  Sprout,
  TrendingUp,
  Wind,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../../src/theme';
import { useI18n } from '../../../src/i18n';
import { useAuth } from '../../../src/hooks/useAuth';
import { useDashboardStats } from '../../../src/hooks/useFarmerContext';
import { useLocationStore } from '../../../src/store/location.store';
import { getFields } from '../../../src/services/firestore';
import { getWeather } from '../../../src/services/ai';
import {
  CardSkeleton,
  ContentCrossFade,
  InlineError,
  JournalCard,
  LeafPullToRefresh,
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

const WHEAT_SUNSET_HERO = require('../../../assets/images/photos/hero-wheat-sunset.jpg');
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

function describeCondition(code?: number): string {
  if (code === undefined || code === null) return 'Clear';
  if (code === 0) return 'Bright and Sunny';
  if (code >= 1 && code <= 3) return 'Partly cloudy';
  if (code >= 45 && code <= 48) return 'Foggy';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'Rain';
  if (
    code === 71 ||
    code === 73 ||
    code === 75 ||
    code === 77 ||
    code === 85 ||
    code === 86
  ) {
    return 'Snow';
  }
  if (code >= 95) return 'Storm';
  return 'Cloudy';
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
  const { user } = useAuth();
  const { stats, context, isLoading, isError: statsError, refetch } = useDashboardStats(user?.uid);
  const { location, fetchLocation } = useLocationStore();
  const { colors, isDark, spacing, borderRadius, elevation } = useTheme();
  const { t } = useI18n();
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
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    if (weatherData?.daily && weatherData.daily.length > 0) {
      return weatherData.daily.slice(0, 5).map((item, i) => {
        const d = new Date(item.date);
        const validDate = !isNaN(d.getTime()) ? d : new Date(baseTimestamp + i * 86400000);
        const wCode = i === 0 ? weatherData.current?.weatherCode : item.weatherCode;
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
          day: i === 0 ? 'Today' : dayNames[validDate.getDay()] ?? 'Day',
          dateStr: `${dayNames[validDate.getDay()]}, ${validDate.getDate().toString().padStart(2, '0')} ${monthNames[validDate.getMonth()]} ${validDate.getFullYear()}`,
          temp: avgTemp,
          humidity,
          wind,
          weatherCode: wCode,
          condition: describeCondition(wCode),
          isToday: i === 0,
        };
      });
    }

    return Array.from({ length: 5 }, (_, i) => {
      const d = new Date(baseTimestamp + i * 86400000);
      return {
        id: i,
        day: i === 0 ? 'Today' : dayNames[d.getDay()]!,
        dateStr: `${dayNames[d.getDay()]}, ${d.getDate().toString().padStart(2, '0')} ${monthNames[d.getMonth()]} ${validYear(d)}`,
        temp: null as number | null,
        humidity: null as number | null,
        wind: null as number | null,
        weatherCode: undefined as number | undefined,
        condition: weatherLoading ? t('home.weatherLoading') : t('home.weatherUnavailable'),
        isToday: i === 0,
      };
    });
  }, [baseTimestamp, t, weatherData, weatherLoading]);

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
    setRefreshing(true);
    await Promise.all([refetch(), refetchFields(), fetchLocation(true), refetchWeather()]);
    setRefreshing(false);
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
      {isFocused ? (
        <StatusBar style="light" backgroundColor="transparent" translucent />
      ) : null}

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
        contentContainerStyle={styles.scrollContent}
      >
        {/* Full-bleed Photographic Hero Header (Screenshot 1 & 2) */}
        <ImageBackground
          source={isDark ? AERIAL_FIELD_PHOTO : WHEAT_SUNSET_HERO}
          style={[styles.heroBanner, { paddingTop: Math.max(insets.top, 20) + 10 }]}
          imageStyle={styles.heroBannerImg}
          resizeMode="cover"
        >
          <LinearGradient
            colors={
              isDark
                ? ['rgba(10, 31, 19, 0.78)', 'rgba(10, 31, 19, 0.52)', 'rgba(10, 31, 19, 0.94)']
                : ['rgba(36, 22, 10, 0.62)', 'rgba(48, 30, 12, 0.34)', 'rgba(28, 18, 8, 0.74)']
            }
            locations={[0, 0.5, 1]}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.heroInner}>
            {/* Top Avatar & Greeting Row */}
            <View style={styles.heroTopRow}>
              <View style={styles.greetingCol}>
                <Text style={[textStyle('title2'), styles.heroGreeting]} numberOfLines={1}>
                  {greetingTitle}
                </Text>
                <Text style={[textStyle('caption'), styles.heroDate]} numberOfLines={1}>
                  {activeDay.dateStr}
                </Text>
              </View>

              <Pressable
                onPress={() => router.push('/(app)/(tabs)/profile')}
                accessibilityRole="button"
                accessibilityLabel={t('tabs.profile')}
                style={styles.heroAvatarBtn}
              >
                {hasPhoto ? (
                  <Image source={{ uri: user!.photoURL! }} style={styles.avatarImage} />
                ) : (
                  <Text style={[textStyle('label'), { color: '#FFFFFF' }]}>
                    {getInitials(displayName)}
                  </Text>
                )}
              </Pressable>
            </View>

            {/* Bold Hero Headline */}
            <Text style={[textStyle('title1'), styles.heroHeadline]} numberOfLines={2}>
              {t('home.heroHeadline')}
            </Text>

            {/* Frosted Glass Search Pill + Circular White/Green Location Pin */}
            <View style={styles.searchRow}>
              <View style={styles.heroSearchPill}>
                <Search size={18} strokeWidth={1.75} color="rgba(255,255,255,0.88)" />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={t('home.searchPlaceholder')}
                  placeholderTextColor="rgba(255,255,255,0.72)"
                  returnKeyType="search"
                  onSubmitEditing={() => Keyboard.dismiss()}
                  style={[textStyle('body'), styles.heroSearchInput]}
                  accessibilityLabel={t('home.searchPlaceholder')}
                />
                {searchQuery.length > 0 ? (
                  <Pressable
                    onPress={() => setSearchQuery('')}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.clear')}
                  >
                    <X size={16} strokeWidth={1.75} color="#FFFFFF" />
                  </Pressable>
                ) : null}
              </View>

              <Pressable
                onPress={handleLocationTarget}
                accessibilityRole="button"
                accessibilityLabel={locationName}
                style={[
                  styles.locationCircleBtn,
                  { backgroundColor: isDark ? colors.primary : '#FFFFFF' },
                ]}
              >
                <MapPin
                  size={20}
                  strokeWidth={2}
                  color={isDark ? colors.onPrimary : colors.primary}
                />
              </Pressable>
            </View>
          </View>
        </ImageBackground>

        {/* Overlapping Frosted Weather Showcase Card */}
        <View style={[styles.overlapSection, { paddingHorizontal: spacing.screenPadding }]}>
          <LeafPullToRefresh refreshing={refreshing} label={t('home.weatherLoading')} />

          {hasOfflineCachedError ? <OfflineBanner /> : null}

          <StaggerEntrance index={0}>
            {hasBlockingWeatherError ? (
              <InlineError
                message={t('home.weatherUnavailable')}
                onRetry={() => refetchWeather()}
              />
            ) : (
              <Pressable
                onPress={() => router.push('/(app)/weather')}
                accessibilityRole="button"
                accessibilityLabel={t('tools.weatherTitle')}
                style={[
                  styles.weatherGlassCard,
                  elevation.floating(isDark),
                  isDark
                    ? {
                        backgroundColor: 'rgba(19, 43, 29, 0.88)',
                        borderColor: 'rgba(255, 255, 255, 0.18)',
                      }
                    : {
                        backgroundColor: 'rgba(255, 255, 255, 0.92)',
                        borderColor: 'rgba(220, 214, 198, 0.95)',
                      },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={
                    isDark
                      ? ['rgba(255, 255, 255, 0.09)', 'rgba(255, 255, 255, 0.01)']
                      : ['rgba(255, 255, 255, 0.98)', 'rgba(246, 244, 236, 0.88)']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />

                {/* 5-Day Full-Width Pills across top */}
                <WeatherStrip
                  days={weatherDays}
                  selectedId={selectedDayId}
                  onSelect={setSelectedDayId}
                  inverted={isDark}
                />

                {/* Weather Temperature & Aligned Stats Split */}
                <View style={styles.weatherSplit}>
                  <View style={styles.weatherLeft}>
                    <View style={styles.tempRow}>
                      {renderWmoIcon(
                        activeDay.weatherCode,
                        34,
                        isDark ? colors.primary : colors.accent
                      )}
                      <Text
                        style={[
                          textStyle('display'),
                          styles.weatherTempNum,
                          { color: isDark ? '#FFFFFF' : colors.ink },
                        ]}
                      >
                        {activeDay.temp !== null ? `${activeDay.temp}°C` : '--°'}
                      </Text>
                    </View>
                    <View style={styles.weatherSubRow}>
                      <MapPin
                        size={13}
                        strokeWidth={1.75}
                        color={isDark ? 'rgba(255,255,255,0.82)' : colors.primary}
                      />
                      <Text
                        style={[
                          textStyle('caption'),
                          {
                            color: isDark ? 'rgba(255,255,255,0.9)' : colors.ink,
                            fontWeight: '600',
                            flexShrink: 1,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {locationName}
                      </Text>
                    </View>
                    <Text
                      style={[
                        textStyle('caption'),
                        { color: isDark ? 'rgba(255,255,255,0.74)' : colors.inkSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {activeDay.condition}
                    </Text>
                  </View>

                  <View style={styles.weatherRight}>
                    <View style={styles.weatherMetricLine}>
                      <Droplets
                        size={14}
                        strokeWidth={1.75}
                        color={isDark ? 'rgba(255,255,255,0.82)' : colors.primary}
                      />
                      <Text
                        style={[
                          textStyle('caption'),
                          { color: isDark ? 'rgba(255,255,255,0.78)' : colors.inkSecondary },
                        ]}
                      >
                        {t('home.humidity')}
                      </Text>
                      <Text
                        style={[
                          textStyle('label'),
                          styles.weatherStatNum,
                          { color: isDark ? '#FFFFFF' : colors.ink },
                        ]}
                      >
                        {activeDay.humidity !== null ? `${activeDay.humidity}%` : '--%'}
                      </Text>
                    </View>

                    <View style={styles.weatherMetricLine}>
                      <Wind
                        size={14}
                        strokeWidth={1.75}
                        color={isDark ? 'rgba(255,255,255,0.82)' : colors.primary}
                      />
                      <Text
                        style={[
                          textStyle('caption'),
                          { color: isDark ? 'rgba(255,255,255,0.78)' : colors.inkSecondary },
                        ]}
                      >
                        {t('home.wind')}
                      </Text>
                      <Text
                        style={[
                          textStyle('label'),
                          styles.weatherStatNum,
                          { color: isDark ? '#FFFFFF' : colors.ink },
                        ]}
                      >
                        {activeDay.wind !== null ? `${activeDay.wind} km/h` : '--'}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.sprayBadgePill,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255, 255, 255, 0.16)'
                            : badSpray
                            ? colors.accentSoft
                            : colors.primarySoft,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.glowDot,
                          {
                            backgroundColor: badSpray
                              ? '#D97706'
                              : isDark
                              ? '#4ADE80'
                              : colors.success,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          textStyle('caption'),
                          {
                            color: isDark
                              ? '#FFFFFF'
                              : badSpray
                              ? '#9A3412'
                              : colors.primary,
                            fontWeight: '600',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {activeDay.wind !== null && activeDay.humidity !== null
                          ? t(badSpray ? 'home.sprayCautionShort' : 'home.sprayGoodShort')
                          : t('home.weatherLabel')}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            )}
          </StaggerEntrance>
        </View>

        <View style={[styles.bodySections, { paddingHorizontal: spacing.screenPadding }]}>
          {/* Crop Filter Pills with "All" + Circular Crop Thumbnails */}
          <StaggerEntrance index={1}>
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
                  styles.allCropPill,
                  elevation.card(isDark),
                  {
                    backgroundColor:
                      selectedCrop === null
                        ? isDark
                          ? colors.primary
                          : colors.accent
                        : colors.surface,
                    borderColor:
                      selectedCrop === null
                        ? isDark
                          ? colors.primary
                          : colors.accent
                        : colors.border,
                    borderRadius: borderRadius.pill,
                  },
                ]}
              >
                <View
                  style={[
                    styles.allCropIconCircle,
                    {
                      backgroundColor:
                        selectedCrop === null
                          ? 'rgba(255,255,255,0.22)'
                          : colors.primarySoft,
                    },
                  ]}
                >
                  <Sprout
                    size={15}
                    strokeWidth={2}
                    color={
                      selectedCrop === null
                        ? isDark
                          ? colors.onPrimary
                          : colors.onAccent
                        : colors.primary
                    }
                  />
                </View>
                <Text
                  style={[
                    textStyle('label'),
                    {
                      color:
                        selectedCrop === null
                          ? isDark
                            ? colors.onPrimary
                            : colors.onAccent
                          : colors.ink,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {t('home.allCrops')}
                </Text>
              </Pressable>

              {cropItems.map((crop) => {
                const selected = selectedCrop === crop.name;
                const activeBg = isDark ? colors.primary : colors.accent;
                const activeText = isDark ? colors.onPrimary : colors.onAccent;
                return (
                  <Pressable
                    key={crop.name}
                    onPress={() => setSelectedCrop(selected ? null : crop.name)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={crop.name}
                    style={[
                      styles.cropPill,
                      elevation.card(isDark),
                      {
                        backgroundColor: selected ? activeBg : colors.surface,
                        borderColor: selected ? activeBg : colors.border,
                        borderRadius: borderRadius.pill,
                      },
                    ]}
                  >
                    <Image source={{ uri: crop.image }} style={styles.cropPillAvatar} />
                    <Text
                      style={[
                        textStyle('label'),
                        { color: selected ? activeText : colors.ink },
                      ]}
                      numberOfLines={1}
                    >
                      {crop.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </StaggerEntrance>

          {/* My Fields — Full-bleed Aerial Field Cards (Screenshot 1 & 2) */}
          <StaggerEntrance index={2}>
            <SectionHeader
              title={t('home.myFields')}
              onActionPress={() => router.push('/(app)/field-mapping')}
              style={styles.sectionGap}
            />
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

          {/* Farm Insights — 2x2 MetricCards with Circular Icon Badges (Screenshot 2) */}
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
                  sparkline={
                    stats?.activeCrops && stats.activeCrops > 0
                      ? [1, 2, stats.activeCrops]
                      : undefined
                  }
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
                  sparkline={
                    stats && (stats.recentDiagnoses ?? 0) > 0
                      ? [82, 86, stats.healthScore]
                      : undefined
                  }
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

          {/* Quick Actions Strip */}
          <StaggerEntrance index={4}>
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
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {item.label}
                    </Text>
                  </View>
                </JournalCard>
              ))}
            </View>
          </StaggerEntrance>
        </View>
      </ScrollView>
    </View>
  );
}

function validYear(d: Date): number {
  return Number.isNaN(d.getTime()) ? 2026 : d.getFullYear();
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroBanner: {
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingBottom: 88,
  },
  heroBannerImg: {
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  heroInner: {
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greetingCol: {
    flex: 1,
    minWidth: 0,
  },
  heroGreeting: {
    color: '#FFFFFF',
  },
  heroDate: {
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  heroAvatarBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.42)',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  heroHeadline: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 30,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroSearchPill: {
    flex: 1,
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroSearchInput: {
    flex: 1,
    color: '#FFFFFF',
    paddingVertical: 8,
  },
  locationCircleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlapSection: {
    marginTop: -66,
  },
  weatherGlassCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 14,
    overflow: 'hidden',
  },
  weatherSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  weatherLeft: {
    flex: 1,
    gap: 6,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  weatherTempNum: {
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
    fontSize: 34,
    lineHeight: 38,
  },
  weatherSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  weatherRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  weatherMetricLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  weatherStatNum: {
    fontVariant: ['tabular-nums'],
  },
  sprayBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 2,
  },
  glowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  bodySections: {
    marginTop: 20,
    gap: 24,
  },
  cropPillsRow: {
    gap: 10,
    paddingVertical: 2,
  },
  cropPill: {
    minHeight: 44,
    borderWidth: 1,
    paddingLeft: 6,
    paddingRight: 14,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  allCropPill: {
    paddingLeft: 8,
    paddingRight: 16,
  },
  allCropIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cropPillAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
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
    width: '48%',
    flexGrow: 1,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  shortcutTile: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 14,
  },
  shortcutInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  shortcutLabel: {
    textAlign: 'center',
  },
  shortcutCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
