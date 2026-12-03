import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocationStore } from '../../src/store/location.store';
import { useTheme } from '../../src/theme';
import { useI18n } from '../../src/i18n';
import { IconButton, StaggerEntrance, useJournalTextStyle } from '../../src/components/journal';
import { Header } from '../../src/components/ui/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { getWeather, WeatherOutput } from '../../src/services/ai';
import {
  CloudSun,
  Cloud,
  Sun,
  CloudRain,
  Snowflake,
  Zap,
  CloudFog,
  CloudDrizzle,
  Cloudy,
  AlertCircle,
  Wind,
  Droplets,
  Sunrise,
  Sunset,
  RefreshCw,
} from 'lucide-react-native';

const weatherCodeMap: { [key: number]: { description: string; icon: React.ElementType } } = {
  0: { description: 'Clear sky', icon: Sun },
  1: { description: 'Mainly clear', icon: Sun },
  2: { description: 'Partly cloudy', icon: CloudSun },
  3: { description: 'Overcast', icon: Cloud },
  45: { description: 'Fog', icon: CloudFog },
  48: { description: 'Rime fog', icon: CloudFog },
  51: { description: 'Light drizzle', icon: CloudDrizzle },
  53: { description: 'Drizzle', icon: CloudDrizzle },
  55: { description: 'Dense drizzle', icon: CloudDrizzle },
  56: { description: 'Light freezing drizzle', icon: CloudDrizzle },
  57: { description: 'Dense freezing drizzle', icon: CloudDrizzle },
  61: { description: 'Slight rain', icon: CloudRain },
  63: { description: 'Rain', icon: CloudRain },
  65: { description: 'Heavy rain', icon: CloudRain },
  66: { description: 'Light freezing rain', icon: CloudRain },
  67: { description: 'Heavy freezing rain', icon: CloudRain },
  71: { description: 'Slight snow', icon: Snowflake },
  73: { description: 'Snow', icon: Snowflake },
  75: { description: 'Heavy snow', icon: Snowflake },
  77: { description: 'Snow grains', icon: Snowflake },
  80: { description: 'Slight showers', icon: CloudRain },
  81: { description: 'Showers', icon: CloudRain },
  82: { description: 'Violent showers', icon: CloudRain },
  85: { description: 'Slight snow showers', icon: Snowflake },
  86: { description: 'Heavy snow showers', icon: Snowflake },
  95: { description: 'Thunderstorm', icon: Zap },
  96: { description: 'Thunderstorm, slight hail', icon: Zap },
  99: { description: 'Thunderstorm, heavy hail', icon: Zap },
};

function WeatherIconComponent({ code, size, color }: { code: number; size: number; color: string }) {
  const IconComponent = weatherCodeMap[code]?.icon || Cloudy;
  return <IconComponent size={size} color={color} />;
}

function getWeatherDescription(code: number): string {
  return weatherCodeMap[code]?.description || 'Unknown';
}

export default function WeatherScreen() {
  const { colors, typography, spacing, borderRadius } = useTheme();
  const { t, bcp47Code } = useI18n();
  const textStyle = useJournalTextStyle();

  const [weatherData, setWeatherData] = useState<WeatherOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('Getting your location...');

  const fetchLocation = useLocationStore((state) => state.fetchLocation);

  const fetchWeather = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setErrorMsg(null);
    setWeatherData(null);
    setStatusText('Getting your location...');

    try {
      let loc = useLocationStore.getState().location;
      if (!loc || forceRefresh) {
        await fetchLocation(forceRefresh);
        loc = useLocationStore.getState().location;
      }

      if (!loc) {
        setErrorMsg('Location permission denied. Enable location to view weather forecast.');
        setIsLoading(false);
        return;
      }

      setStatusText('Checking the skies...');
      const result = await getWeather({
        lat: loc.latitude,
        lon: loc.longitude,
      });

      setWeatherData(result);
    } catch (e: any) {
      console.error(e);
      setErrorMsg(e.message || 'Unable to retrieve weather forecast.');
    } finally {
      setIsLoading(false);
    }
  }, [fetchLocation]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchWeather();
    });
    return () => { active = false; };
  }, [fetchWeather]);

  const getDayName = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      return date.toLocaleDateString(bcp47Code, { weekday: 'short', day: 'numeric', month: 'short' });
    } catch {
      return dateStr;
    }
  };

  const todayStr = new Date().toLocaleDateString(bcp47Code, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Header
        title={t('tools.weatherTitle')}
        rightElement={
          <IconButton
            icon={<RefreshCw size={18} strokeWidth={1.75} color={colors.primary} />}
            accessibilityLabel="Refresh forecast"
            disabled={isLoading}
            onPress={() => fetchWeather(true)}
          />
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Error Alert */}
        {errorMsg && (
          <Card style={[styles.errorCard, { borderColor: `${colors.destructive}45` }]}>
            <CardContent style={styles.errorContent}>
              <AlertCircle size={24} color={colors.destructive} style={{ marginRight: spacing[3] }} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.errorTitle, { color: colors.destructive, fontFamily: typography.fontFamily.sansBold }]}>
                  Weather Update Failed
                </Text>
                <Text style={[styles.errorText, { color: colors.foreground, fontFamily: typography.fontFamily.sans }]}>
                  {errorMsg}
                </Text>
                <Button
                  label="Try Again"
                  size="sm"
                  onPress={() => fetchWeather(true)}
                  style={{ marginTop: spacing[3], alignSelf: 'flex-start' }}
                  icon={<RefreshCw size={14} color={colors.primaryForeground} />}
                />
              </View>
            </CardContent>
          </Card>
        )}

        {/* Loading Skeletons */}
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} style={{ marginBottom: spacing[2] }} />
            <Text style={[styles.statusText, { color: colors.mutedForeground, fontFamily: typography.fontFamily.sans }]}>
              {statusText}
            </Text>
            <View style={{ width: '100%', gap: 16, marginTop: 16 }}>
              <Skeleton width="100%" height={160} style={{ borderRadius: borderRadius.md }} />
              <Skeleton width="100%" height={240} style={{ borderRadius: borderRadius.md }} />
            </View>
          </View>
        )}

        {/* Weather Content */}
        {weatherData && !isLoading && (
          <StaggerEntrance style={styles.weatherContainer}>
            <Card style={{ borderColor: colors.border, backgroundColor: colors.primarySoft }}>
              <CardHeader>
                <CardTitle style={styles.locationTitle}>{weatherData.location?.name || 'Your Farm'}</CardTitle>
                <CardDescription>{todayStr}</CardDescription>
              </CardHeader>
              <CardContent>
                <View style={styles.currentBody}>
                  <View style={styles.currentTempRow}>
                    <WeatherIconComponent code={weatherData.current.weatherCode} size={56} color={colors.primary} />
                    <View style={{ marginLeft: spacing[4] }}>
                      <Text style={[textStyle('metric'), styles.tempText, { color: colors.ink }]}>
                        {Math.round(weatherData.current.temperature)}°C
                      </Text>
                      <Text
                        style={[
                          styles.weatherDesc,
                          { color: colors.mutedForeground, fontFamily: typography.fontFamily.sansMedium },
                        ]}
                      >
                        {getWeatherDescription(weatherData.current.weatherCode)}
                      </Text>
                    </View>
                  </View>

                  {/* Conditions Grid */}
                  <View style={[styles.grid, { backgroundColor: colors.surface, borderRadius: borderRadius.md }]}>
                    <View style={styles.gridItem}>
                      <Droplets size={20} color={colors.primary} style={{ marginBottom: 4 }} />
                      <Text
                        style={[
                          styles.gridLabel,
                          { color: colors.mutedForeground, fontFamily: typography.fontFamily.sansMedium },
                        ]}
                      >
                        {t('home.humidity')}
                      </Text>
                      <Text
                        style={[
                          styles.gridVal,
                          { color: colors.foreground, fontFamily: typography.fontFamily.sansBold },
                        ]}
                      >
                        {weatherData.current.humidity}%
                      </Text>
                    </View>

                    <View style={styles.gridItem}>
                      <Wind size={20} color={colors.primary} style={{ marginBottom: 4 }} />
                      <Text
                        style={[
                          styles.gridLabel,
                          { color: colors.mutedForeground, fontFamily: typography.fontFamily.sansMedium },
                        ]}
                      >
                        {t('home.wind')}
                      </Text>
                      <Text
                        style={[
                          styles.gridVal,
                          { color: colors.foreground, fontFamily: typography.fontFamily.sansBold },
                        ]}
                      >
                        {weatherData.current.windSpeed} km/h
                      </Text>
                    </View>

                    {/* Sunrise (if available in payload) */}
                    {(weatherData as any).sunrise && (
                      <View style={styles.gridItem}>
                        <Sunrise size={20} color={colors.primary} style={{ marginBottom: 4 }} />
                        <Text
                          style={[
                            styles.gridLabel,
                            { color: colors.mutedForeground, fontFamily: typography.fontFamily.sansMedium },
                          ]}
                        >
                          Sunrise
                        </Text>
                        <Text
                          style={[
                            styles.gridVal,
                            { color: colors.foreground, fontFamily: typography.fontFamily.sansBold },
                          ]}
                        >
                          {(weatherData as any).sunrise}
                        </Text>
                      </View>
                    )}

                    {/* Sunset (if available in payload) */}
                    {(weatherData as any).sunset && (
                      <View style={styles.gridItem}>
                        <Sunset size={20} color={colors.primary} style={{ marginBottom: 4 }} />
                        <Text
                          style={[
                            styles.gridLabel,
                            { color: colors.mutedForeground, fontFamily: typography.fontFamily.sansMedium },
                          ]}
                        >
                          Sunset
                        </Text>
                        <Text
                          style={[
                            styles.gridVal,
                            { color: colors.foreground, fontFamily: typography.fontFamily.sansBold },
                          ]}
                        >
                          {(weatherData as any).sunset}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </CardContent>
            </Card>

            {/* 5-Day Forecast Card */}
            <Card style={{ borderColor: colors.border, backgroundColor: colors.card }}>
              <CardHeader>
                <CardTitle>{t('weather.dailyForecast')}</CardTitle>
                {(weatherData as any).summary && (
                  <CardDescription style={{ fontFamily: typography.fontFamily.sans }}>
                    {(weatherData as any).summary}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                {weatherData.daily?.map((day, index) => (
                  <View
                    key={day.date}
                    style={[
                      styles.forecastItem,
                      index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
                    ]}
                  >
                    <WeatherIconComponent code={day.weatherCode} size={23} color={colors.primary} />
                    <View style={styles.forecastCopy}>
                      <Text style={[textStyle('label'), { color: colors.ink }]}>
                        {getDayName(day.date)}
                      </Text>
                      <Text style={[textStyle('caption'), { color: colors.inkSecondary }]}>
                        {getWeatherDescription(day.weatherCode)}
                      </Text>
                    </View>
                    <Text
                      accessibilityLabel={`High ${Math.round(day.maxTemp)} degrees, low ${Math.round(day.minTemp)} degrees`}
                      style={[textStyle('label'), styles.forecastTemps, { color: colors.ink }]}
                    >
                      {Math.round(day.maxTemp)}°{'  '}
                      <Text style={{ color: colors.inkSecondary }}>{Math.round(day.minTemp)}°</Text>
                    </Text>
                  </View>
                ))}
              </CardContent>
            </Card>
          </StaggerEntrance>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  errorCard: {
    borderWidth: 1,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  errorContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 16,
  },
  errorTitle: {
    fontSize: 16,
    marginBottom: 4,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 18,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  statusText: {
    fontSize: 14,
  },
  weatherContainer: {
    gap: 16,
  },
  locationTitle: {
    fontSize: 20,
  },
  currentBody: {
    gap: 16,
  },
  currentTempRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tempText: {
    fontSize: 48,
    lineHeight: 52,
  },
  weatherDesc: {
    fontSize: 16,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 16,
  },
  gridItem: {
    flex: 1,
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  gridVal: {
    fontSize: 14,
    marginTop: 1,
  },
  forecastItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  forecastCopy: {
    flex: 1,
  },
  forecastTemps: {
    fontVariant: ['tabular-nums'],
  },
});
