import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { useAppStore, useStoreHydrated } from '@/store/useAppStore';
import { fontAssets } from '@/theme/fonts';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

function ThemedStack() {
  const t = useTheme();
  return (
    <>
      <StatusBar style={t.name === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.color.bg },
        }}
      >
        <Stack.Screen
          name="depart-time"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            sheetCornerRadius: t.radius.card,
            contentStyle: { backgroundColor: t.color.surface },
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts(fontAssets);
  const hydrated = useStoreHydrated();
  const themeMode = useAppStore((s) => s.settings.themeMode);

  return (
    <ThemeProvider mode={themeMode}>
      {fontsLoaded && hydrated ? <ThemedStack /> : <LoadingGate />}
    </ThemeProvider>
  );
}

/** 폰트·저장값을 불러오는 동안 배경만 보여준다 (기본값이 깜빡이지 않게). */
function LoadingGate() {
  const { color } = useTheme();
  return <View style={{ flex: 1, backgroundColor: color.bg }} />;
}
