import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../../theme';

const backgrounds = [
  require('../../../assets/images/photos/hero-wheat-sunset.jpg'),
  require('../../../assets/images/photos/field-aerial-green.jpg'),
  require('../../../assets/images/photos/onboarding-drone-dark.jpg'),
  require('../../../assets/images/photos/farm-scene-1.jpg'),
  require('../../../assets/images/photos/farm-scene-2.jpg'),
  require('../../../assets/images/photos/farm-scene-3.jpg'),
  require('../../../assets/images/photos/farm-scene-4.jpg'),
  require('../../../assets/images/photos/farm-scene-5.jpg'),
];

export function FarmBackdrop() {
  const { colors, isDark, reducedMotion } = useTheme();
  const focused = useIsFocused();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!focused || reducedMotion) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % backgrounds.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [focused, reducedMotion]);

  return (
    <View pointerEvents="none" style={styles.image}>
      <Image source={backgrounds[(index + backgrounds.length - 1) % backgrounds.length]} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={2} />
      <Animated.Image
        key={index}
        source={backgrounds[index]}
        entering={reducedMotion ? undefined : FadeIn.duration(1100)}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        blurRadius={2}
      />
      <LinearGradient
        colors={
          isDark
            ? ['rgba(17,27,22,0.25)', 'rgba(17,27,22,0.15)', 'rgba(17,27,22,0.46)', colors.background]
            : ['rgba(245,245,238,0.26)', 'rgba(245,245,238,0.18)', 'rgba(245,245,238,0.50)', colors.background]
        }
        locations={[0, 0.34, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 460,
    overflow: 'hidden',
  },
});
