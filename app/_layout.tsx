import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [splashDone, setSplashDone] = useState(false);

  const bar1Width = useRef(new Animated.Value(0)).current;
  const bar2Width = useRef(new Animated.Value(0)).current;
  const bar3Width = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const tagOpacity = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    SplashScreen.hideAsync();
    Animated.sequence([
      Animated.delay(400),
      Animated.timing(bar1Width, { toValue: 140, duration: 450, useNativeDriver: false }),
      Animated.timing(bar2Width, { toValue: 105, duration: 400, useNativeDriver: false }),
      Animated.timing(bar3Width, { toValue: 65,  duration: 350, useNativeDriver: false }),
      Animated.parallel([
        Animated.timing(textOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(tagOpacity,  { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
      Animated.delay(1000),
      Animated.timing(screenOpacity, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start(() => setSplashDone(true));
  }, [bar1Width, bar2Width, bar3Width, screenOpacity, tagOpacity, textOpacity]);

  return (
    <View style={{ flex: 1, backgroundColor: '#13231D' }}>
      {!splashDone && (
        <Animated.View style={[s.splash, { opacity: screenOpacity }]}>
          <View style={s.barsWrap}>
            <Animated.View style={[s.bar, { width: bar1Width, opacity: 1 }]} />
            <Animated.View style={[s.bar, { width: bar2Width, opacity: 0.75 }]} />
            <Animated.View style={[s.bar, { width: bar3Width, opacity: 0.45 }]} />
          </View>

          <Animated.Text style={[s.appName, { opacity: textOpacity }]}>
            HealthStack
          </Animated.Text>

          <Animated.Text style={[s.tagline, { opacity: tagOpacity }]}>
            Track. Improve. Thrive.
          </Animated.Text>
        </Animated.View>
      )}

      {splashDone && <Stack screenOptions={{ headerShown: false }} />}
    </View>
  );
}

const s = StyleSheet.create({
  splash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#13231D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barsWrap: {
    gap: 10,
    marginBottom: 36,
    alignItems: 'flex-start',
  },
  bar: {
    height: 14,
    borderRadius: 4,
    backgroundColor: '#20B486',
  },
  appName: {
    fontSize: 32,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 13,
    color: '#ffffff',
    opacity: 0.4,
    marginTop: 8,
    letterSpacing: 0.5,
  },
});
