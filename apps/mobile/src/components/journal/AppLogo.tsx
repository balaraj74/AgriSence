import React from 'react';
import { Image, StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

interface AppLogoProps {
  size?: number;
  style?: ViewStyle;
}

/**
 * Renders the original AgriSence brand mark inside a soft bordered Field Journal frame.
 */
export function AppLogo({ size = 56, style }: AppLogoProps) {
  const { colors, borderRadius } = useTheme();
  const frameRadius = Math.min(borderRadius.card, Math.round(size * 0.28));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="AgriSence logo"
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: frameRadius,
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <Image
        source={require('../../../assets/images/icon.png')}
        style={{ width: size - 4, height: size - 4, borderRadius: Math.max(4, frameRadius - 2) }}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
