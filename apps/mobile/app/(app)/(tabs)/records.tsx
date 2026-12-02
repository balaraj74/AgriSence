import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import {
  BarChart3,
  FileText,
  IndianRupee,
  Map as MapIcon,
  Plus,
  Scale,
  Search,
  Sprout,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../../src/theme';
import { useI18n } from '../../../src/i18n';
import { useAuth } from '../../../src/hooks/useAuth';
import { useFarmerContext } from '../../../src/hooks/useFarmerContext';
import {
  AppHeader,
  ContentCrossFade,
  DraggableSheet,
  EmptyState,
  InlineError,
  JournalCard,
  LeafPullToRefresh,
  MetricSkeleton,
  OfflineBanner,
  StaggerEntrance,
  useJournalTextStyle,
} from '../../../src/components/journal';

interface RecordTileItem {
  id: string;
  title: string;
  desc: string;
  metricValue: string;
  subtitleChip?: string;
  href:
    | '/(app)/crops'
    | '/(app)/expenses'
    | '/(app)/harvest'
    | '/(app)/field-mapping'
    | '/(app)/land-records'
    | '/(app)/analytics';
  icon: React.ReactNode;
  isLarge?: boolean;
}

export default function RecordsHubScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { user } = useAuth();
  const { colors, isDark, spacing, borderRadius } = useTheme();
  const { t } = useI18n();
  const textStyle = useJournalTextStyle();
  const scrollY = useSharedValue(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);

  const {
    data: context,
    isLoading,
    isError,
    refetch,
  } = useFarmerContext(user?.uid);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const tiles: RecordTileItem[] = useMemo(() => {
    const cropsCount = context?.crops.total ?? 0;
    const activeCrops = context?.crops.active ?? 0;
    const monthlySpend = context?.expenses.thisMonth ?? 0;
    const harvestsCount = context?.harvests.total ?? 0;
    const latestHarvest = context?.harvests.recentHarvests[0];
    const fieldsCount = context?.fields.total ?? 0;
    const fieldsArea = context?.fields.totalArea ?? 0;

    return [
      {
        id: 'crops',
        title: t('records.cropsTitle'),
        desc: t('records.cropsDesc'),
        metricValue: cropsCount > 0 ? String(cropsCount) : '—',
        subtitleChip:
          activeCrops > 0
            ? t('records.cropsMetric', { count: activeCrops })
            : undefined,
        href: '/(app)/crops',
        icon: <Sprout size={22} strokeWidth={1.75} color={colors.primary} />,
        isLarge: true,
      },
      {
        id: 'expenses',
        title: t('records.expensesTitle'),
        desc: t('records.expensesDesc'),
        metricValue:
          monthlySpend > 0
            ? `₹${Math.round(monthlySpend).toLocaleString('en-IN')}`
            : '—',
        subtitleChip: t('home.monthlySpend'),
        href: '/(app)/expenses',
        icon: <IndianRupee size={22} strokeWidth={1.75} color={colors.primary} />,
      },
      {
        id: 'harvest',
        title: t('records.harvestTitle'),
        desc: t('records.harvestDesc'),
        metricValue: latestHarvest
          ? `${latestHarvest.quantity} ${latestHarvest.unit}`
          : harvestsCount > 0
          ? String(harvestsCount)
          : '—',
        subtitleChip:
          harvestsCount > 0
            ? t('records.harvestMetric', { count: harvestsCount })
            : undefined,
        href: '/(app)/harvest',
        icon: <Scale size={22} strokeWidth={1.75} color={colors.primary} />,
      },
      {
        id: 'fields',
        title: t('records.fieldsTitle'),
        desc: t('records.fieldsDesc'),
        metricValue: fieldsCount > 0 ? String(fieldsCount) : '—',
        subtitleChip:
          fieldsArea > 0
            ? `${fieldsArea.toFixed(1)} ${t('common.acresShort')}`
            : undefined,
        href: '/(app)/field-mapping',
        icon: <MapIcon size={22} strokeWidth={1.75} color={colors.primary} />,
      },
      {
        id: 'land',
        title: t('records.landTitle'),
        desc: t('records.landDesc'),
        metricValue: fieldsCount > 0 ? String(fieldsCount) : '—',
        subtitleChip: t('records.landMetric'),
        href: '/(app)/land-records',
        icon: <FileText size={22} strokeWidth={1.75} color={colors.primary} />,
      },
      {
        id: 'analytics',
        title: t('records.analyticsTitle'),
        desc: t('records.analyticsDesc'),
        metricValue:
          context && context.diagnoses.total > 0
            ? `${context.diagnoses.healthScore}%`
            : '—',
        subtitleChip: t('records.analyticsMetric'),
        href: '/(app)/analytics',
        icon: <BarChart3 size={22} strokeWidth={1.75} color={colors.primary} />,
        isLarge: true,
      },
    ];
  }, [colors.primary, context, t]);

  const filteredTiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tiles;
    return tiles.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q)
    );
  }, [searchQuery, tiles]);

  const hasCachedError = isError && !!context;
  const hasBlockingError = isError && !context;

  const openCategory = (href: RecordTileItem['href']) => {
    setSheetVisible(false);
    router.push(href);
  };

  const addHeaderButton = (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        setSheetVisible(true);
      }}
      accessibilityRole="button"
      accessibilityLabel={t('records.addRecord')}
      style={({ pressed }) => [
        styles.headerAddBtn,
        {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          borderRadius: borderRadius.pill,
        },
      ]}
    >
      <Plus size={16} strokeWidth={2.2} color={colors.onPrimary} />
      <Text style={[textStyle('label'), { color: colors.onPrimary }]} numberOfLines={1}>
        {t('common.add')}
      </Text>
    </Pressable>
  );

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

      {isFocused && (
        <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor="transparent" translucent />
      )}

      <AppHeader
        title={t('records.title')}
        subtitle={t('records.subtitle')}
        rightAction={addHeaderButton}
        scrollY={scrollY}
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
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
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: spacing.screenPadding },
        ]}
      >
        <LeafPullToRefresh refreshing={refreshing} />

        {hasCachedError ? <OfflineBanner /> : null}

        {/* Search Field */}
        <StaggerEntrance index={0}>
          <View
            style={[
              styles.searchWrap,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: borderRadius.pill,
              },
            ]}
          >
            <Search size={18} strokeWidth={1.75} color={colors.inkSecondary} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t('records.searchPlaceholder')}
              placeholderTextColor={colors.inkTertiary}
              returnKeyType="search"
              onSubmitEditing={() => Keyboard.dismiss()}
              accessibilityLabel={t('records.searchPlaceholder')}
              style={[textStyle('body'), styles.searchInput, { color: colors.ink }]}
            />
            {searchQuery.length > 0 ? (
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
        </StaggerEntrance>

        {/* Bento Grid */}
        <StaggerEntrance index={1}>
          {hasBlockingError ? (
            <InlineError message={t('common.errorGeneric')} onRetry={() => refetch()} />
          ) : (
            <ContentCrossFade
              loading={isLoading}
              skeleton={
                <View style={styles.bentoGrid}>
                  <MetricSkeleton style={styles.largeTile} />
                  <MetricSkeleton style={styles.smallTile} />
                  <MetricSkeleton style={styles.smallTile} />
                  <MetricSkeleton style={styles.smallTile} />
                  <MetricSkeleton style={styles.smallTile} />
                </View>
              }
            >
              {filteredTiles.length === 0 ? (
                <EmptyState
                  illustration="journal"
                  title={t('records.title')}
                  description={t('records.noSearchMatch')}
                  actionLabel={t('common.reset')}
                  onActionPress={() => setSearchQuery('')}
                />
              ) : (
                <View style={styles.bentoGrid}>
                  {filteredTiles.map((item) => {
                    const isWide = item.isLarge && !searchQuery.trim();
                    return (
                      <JournalCard
                        key={item.id}
                        onPress={() => openCategory(item.href)}
                        accessibilityLabel={`${item.title} ${item.metricValue}`}
                        style={isWide ? styles.largeTile : styles.smallTile}
                      >
                        <View style={styles.tileInner}>
                          <View style={styles.tileTopRow}>
                            <View
                              style={[
                                styles.tileIconBox,
                                {
                                  backgroundColor: colors.primarySoft,
                                  borderColor: isDark
                                    ? 'rgba(118, 189, 59, 0.35)'
                                    : 'rgba(31, 107, 59, 0.14)',
                                  borderRadius: borderRadius.pill,
                                },
                              ]}
                            >
                              {item.icon}
                            </View>
                            <Text
                              style={[
                                textStyle('metric'),
                                {
                                  color: colors.ink,
                                  fontSize: isWide ? 32 : 24,
                                  lineHeight: isWide ? 36 : 28,
                                },
                              ]}
                              numberOfLines={1}
                            >
                              {item.metricValue}
                            </Text>
                          </View>

                          <View style={styles.tileBody}>
                            <Text
                              style={[textStyle('bodyStrong'), { color: colors.ink }]}
                              numberOfLines={1}
                            >
                              {item.title}
                            </Text>
                            <Text
                              style={[
                                textStyle('caption'),
                                { color: colors.inkSecondary, marginTop: 2 },
                              ]}
                              numberOfLines={2}
                            >
                              {item.desc}
                            </Text>
                          </View>

                          {item.subtitleChip ? (
                            <View
                              style={[
                                styles.footerPill,
                                {
                                  backgroundColor: colors.surfaceMuted,
                                  borderColor: colors.border,
                                  borderRadius: borderRadius.pill,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  textStyle('caption'),
                                  { color: colors.inkSecondary, fontWeight: '600' },
                                ]}
                                numberOfLines={1}
                              >
                                {item.subtitleChip}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </JournalCard>
                    );
                  })}
                </View>
              )}
            </ContentCrossFade>
          )}
        </StaggerEntrance>
      </Animated.ScrollView>

      {/* Draggable Bottom Sheet for 6 Record Types */}
      <DraggableSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        title={t('records.chooseRecordType')}
      >
        <View style={styles.sheetList}>
          {tiles.map((item) => (
            <JournalCard
              key={item.id}
              variant="list"
              title={item.title}
              description={item.desc}
              icon={item.icon}
              trailingValue={item.metricValue}
              onPress={() => openCategory(item.href)}
            />
          ))}
        </View>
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
  headerAddBtn: {
    minHeight: 40,
    minWidth: 76,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  content: {
    paddingTop: 10,
    paddingBottom: 40,
    gap: 16,
  },
  searchWrap: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  largeTile: {
    width: '100%',
  },
  smallTile: {
    width: '48%',
    flexGrow: 1,
    minHeight: 176,
  },
  tileInner: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 10,
  },
  tileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tileIconBox: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBody: {
    gap: 2,
  },
  footerPill: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sheetList: {
    gap: 10,
  },
});
