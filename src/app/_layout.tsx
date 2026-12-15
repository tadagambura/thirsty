import { Baloo2_800ExtraBold, useFonts } from '@expo-google-fonts/baloo-2';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { View } from 'react-native';
import { FirstRun, IntroEmoji } from '@/kit/Intro';
import { prefsStore } from '@/kit/prefs';
import { KitRoot } from '@/kit/Root';
import { useTheme } from '@/kit/theme';
import { tidyPhotos } from '@/components/photos';
import { brand } from '@/brand';

SplashScreen.preventAutoHideAsync().catch(() => {});
tidyPhotos();
const usePrefs = prefsStore('thirsty', 9);

function Shell() {
  const { c } = useTheme();
  const onboarded = usePrefs((s) => s.onboarded);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FirstRun
        show={!onboarded}
        onDone={() => usePrefs.getState().setOnboarded()}
        start="/plant/new"
        title="Never forget a drink"
        body="Give each plant a name and a care schedule. Thirsty tells you who needs water, and it's one tap to log it."
        art={<IntroEmoji>🌿</IntroEmoji>}
        points={[
          { emoji: '🎻', text: "Forget for too long and there's drama. You can always bring your plant back." },
        ]}
        cta="Add my first plant"
      >
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="plant/new" options={{ headerShown: true, title: 'New plant', presentation: 'modal', headerTintColor: c.text, headerStyle: { backgroundColor: c.bg }, headerShadowVisible: false }} />
          <Stack.Screen name="plant/[id]" options={{ headerShown: true, title: '', headerTintColor: c.text, headerStyle: { backgroundColor: c.bg }, headerShadowVisible: false }} />
        </Stack>
      </FirstRun>
    </View>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Baloo2_800ExtraBold });
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <KitRoot brand={brand}>
      <Shell />
    </KitRoot>
  );
}
