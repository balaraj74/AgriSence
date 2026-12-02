import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { Bell, Calendar, Sprout, TrendingUp } from 'lucide-react-native';
import { useTheme, type AppearanceMode, type AppLocale } from '../../src/theme';
import { useI18n } from '../../src/i18n';
import {
  AppHeader,
  AppLogo,
  CardSkeleton,
  ChatBubble,
  Chip,
  ContentCrossFade,
  DraggableSheet,
  EmptyState,
  IconButton,
  InlineError,
  JournalCard,
  JournalToast,
  MetricCard,
  OfflineBanner,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  SegmentedControl,
  StaggerEntrance,
  TextButton,
  TypingIndicator,
  WeatherStrip,
  useJournalTextStyle,
} from '../../src/components/journal';

export default function DesignSystemPreviewScreen() {
  const { colors, spacing, appearanceMode, setAppearanceMode } = useTheme();
  const { locale, setLocale } = useI18n();
  const textStyle = useJournalTextStyle();
  const scrollY = useSharedValue(0);

  const [selectedDay, setSelectedDay] = useState(0);
  const [selectedChip, setSelectedChip] = useState('All');
  const [showToast, setShowToast] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const sampleDays = [
    { id: 0, day: 'Today', temp: 29, weatherCode: 1, isToday: true },
    { id: 1, day: 'Thu', temp: 30, weatherCode: 0 },
    { id: 2, day: 'Fri', temp: 27, weatherCode: 61 },
    { id: 3, day: 'Sat', temp: 28, weatherCode: 2 },
    { id: 4, day: 'Sun', temp: 31, weatherCode: 0 },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Field Journal UI"
        subtitle="Shared components and typography specimens"
        showBack
        scrollY={scrollY}
        rightAction={
          <IconButton
            accessibilityLabel="Notification bell preview"
            onPress={() => setShowToast(true)}
            icon={<Bell size={20} strokeWidth={1.75} color={colors.ink} />}
          />
        }
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: spacing.screenPadding },
        ]}
      >
        <StaggerEntrance index={0}>
          <JournalCard>
            <View style={styles.brandRow}>
              <AppLogo size={52} />
              <View style={{ flex: 1 }}>
                <Text style={[textStyle('title2'), { color: colors.ink }]}>
                  AgriSence Design System
                </Text>
                <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                  Original brand mark on paper palette
                </Text>
              </View>
            </View>
          </JournalCard>
        </StaggerEntrance>

        <StaggerEntrance index={1} style={styles.section}>
          <SectionHeader title="Theme and Language" />
          <SegmentedControl<AppearanceMode>
            value={appearanceMode}
            onChange={setAppearanceMode}
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <SegmentedControl<AppLocale>
            value={locale}
            onChange={setLocale}
            options={[
              { value: 'en', label: 'English' },
              { value: 'hi', label: 'Hindi' },
              { value: 'kn', label: 'Kannada' },
            ]}
          />
        </StaggerEntrance>

        <StaggerEntrance index={2} style={styles.section}>
          <SectionHeader title="Typography Scale" />
          <JournalCard>
            <View style={styles.typeList}>
              <Text style={[textStyle('display'), { color: colors.ink }]}>Display 34</Text>
              <Text style={[textStyle('title1'), { color: colors.ink }]}>Title One 26</Text>
              <Text style={[textStyle('title2'), { color: colors.ink }]}>Title Two 20</Text>
              <Text style={[textStyle('body'), { color: colors.ink }]}>Body 16 regular</Text>
              <Text style={[textStyle('bodyStrong'), { color: colors.ink }]}>Body Strong 16</Text>
              <Text style={[textStyle('label'), { color: colors.inkSecondary }]}>Label 13 +0.2</Text>
              <Text style={[textStyle('caption'), { color: colors.inkTertiary }]}>Caption 12</Text>
              <Text style={[textStyle('metric'), { color: colors.primary }]}>40.5 ac</Text>
            </View>
          </JournalCard>
        </StaggerEntrance>

        <StaggerEntrance index={3} style={styles.section}>
          <SectionHeader title="Buttons and Chips" />
          <View style={styles.rowGap}>
            <PrimaryButton label="Save Field Entry" onPress={() => setShowToast(true)} />
            <SecondaryButton label="Open Bottom Sheet" onPress={() => setShowSheet(true)} />
            <TextButton
              label={showSkeleton ? 'Show Live Card' : 'Preview Skeleton'}
              onPress={() => setShowSkeleton((s) => !s)}
            />
          </View>
          <View style={styles.chipRow}>
            {['All', 'Wheat', 'Tomato', 'Paddy'].map((c) => (
              <Chip
                key={c}
                label={c}
                selected={selectedChip === c}
                onPress={() => setSelectedChip(c)}
              />
            ))}
          </View>
        </StaggerEntrance>

        <StaggerEntrance index={4} style={styles.section}>
          <SectionHeader title="Cards and Metrics" />
          <ContentCrossFade loading={showSkeleton} skeleton={<CardSkeleton />}>
            <JournalCard
              title="Emerald Valley Plot"
              description="4.5 acres • Transplanted tomato"
              icon={<Sprout size={22} strokeWidth={1.75} color={colors.primary} />}
              showChevron
              onPress={() => setShowToast(true)}
            />
          </ContentCrossFade>
          <View style={styles.metricRow}>
            <MetricCard
              label="Active Crops"
              numericValue={4}
              delta="+1 season"
              deltaTone="positive"
              sparkline={[2, 2, 3, 3, 4]}
              icon={<TrendingUp size={18} strokeWidth={1.75} color={colors.primary} />}
              style={{ flex: 1 }}
            />
            <MetricCard
              label="Yield Forecast"
              valueText={null}
              emptyHint="Add harvest log"
              icon={<Calendar size={18} strokeWidth={1.75} color={colors.inkSecondary} />}
              style={{ flex: 1 }}
            />
          </View>
        </StaggerEntrance>

        <StaggerEntrance index={5} style={styles.section}>
          <SectionHeader title="Weather Strip" />
          <View
            style={[
              styles.weatherCard,
              { backgroundColor: colors.primary },
            ]}
          >
            <WeatherStrip
              days={sampleDays}
              selectedId={selectedDay}
              onSelect={setSelectedDay}
            />
          </View>
        </StaggerEntrance>

        <StaggerEntrance index={6} style={styles.section}>
          <SectionHeader title="Chat and States" />
          <ChatBubble role="user" text="When should I irrigate my tomato plot?" />
          <ChatBubble
            role="assistant"
            text="Irrigate early morning for 25 minutes before soil temperature rises."
          />
          <TypingIndicator />
          <OfflineBanner />
          <InlineError message="Could not sync market prices right now." onRetry={() => setShowToast(true)} />
          <EmptyState
            illustration="field"
            title="No fields mapped"
            description="Mark your plot corners to unlock satellite health and seasonal tracking."
            actionLabel="Map field"
            onActionPress={() => setShowSheet(true)}
          />
        </StaggerEntrance>
      </Animated.ScrollView>

      <JournalToast
        visible={showToast}
        message="Saved to Field Journal"
        onDismiss={() => setShowToast(false)}
      />

      <DraggableSheet
        visible={showSheet}
        onClose={() => setShowSheet(false)}
        title="Sheet Preview"
      >
        <Text style={[textStyle('body'), { color: colors.inkSecondary, marginBottom: 16 }]}>
          Drag down to dismiss or tap an action below.
        </Text>
        <PrimaryButton label="Confirm Action" onPress={() => setShowSheet(false)} />
      </DraggableSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingTop: 12,
    paddingBottom: 48,
    gap: 24,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  section: {
    gap: 12,
  },
  typeList: {
    gap: 8,
  },
  rowGap: {
    gap: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 12,
  },
  weatherCard: {
    borderRadius: 20,
    padding: 16,
  },
});
