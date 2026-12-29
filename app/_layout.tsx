import { QueryClientProvider } from '@tanstack/react-query';
import { SchibstedGrotesk_400Regular } from '@expo-google-fonts/schibsted-grotesk/400Regular';
import { SchibstedGrotesk_500Medium } from '@expo-google-fonts/schibsted-grotesk/500Medium';
import { SchibstedGrotesk_700Bold } from '@expo-google-fonts/schibsted-grotesk/700Bold';
import { SchibstedGrotesk_800ExtraBold } from '@expo-google-fonts/schibsted-grotesk/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { ToastHost } from '@/components/toast';
import { Button, Logo, Txt } from '@/components/ui';
import { queryClient, useMe } from '@/lib/api';
import { DayProvider } from '@/lib/day';
import { hero, space, useColors } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return <QueryClientProvider client={queryClient}><DayProvider><Root /></DayProvider></QueryClientProvider>;
}

function Root() {
  const c = useColors();
  const [fonts, fontError] = useFonts({ SG400: SchibstedGrotesk_400Regular, SG500: SchibstedGrotesk_500Medium, SG700: SchibstedGrotesk_700Bold, SG800: SchibstedGrotesk_800ExtraBold });
  const me = useMe();
  const ready = fonts || !!fontError;
  useEffect(() => { if (ready) SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;

  if (me.data === undefined) {
    return (
      <View style={{ flex: 1, backgroundColor: hero.bg, alignItems: 'center', justifyContent: 'center', gap: space.xl, padding: space.xl }}>
        <StatusBar style="light" />
        <Logo size={1.6} />
        {me.isError && <><Txt color={hero.ink} style={{ textAlign: 'center' }}>{me.error.message}</Txt><Button label="Try again" onPress={() => me.refetch()} /></>}
      </View>
    );
  }
  const signedIn = !!me.data;
  const ready2 = signedIn && me.data!.onboarded;
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={ready2}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="add-food" options={{ presentation: 'modal' }} />
          <Stack.Screen name="add-workout" options={{ presentation: 'modal' }} />
          <Stack.Screen name="profile" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !ready2}><Stack.Screen name="onboarding" /></Stack.Protected>
        <Stack.Protected guard={!signedIn}><Stack.Screen name="sign-in" /></Stack.Protected>
      </Stack>
      <ToastHost />
    </>
  );
}
