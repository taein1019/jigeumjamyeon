import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ToastProvider } from '@/components';
import { installForegroundHandler } from '@/features/reminder/scheduler';
import { useBedtimeTap } from '@/features/reminder/useBedtimeTap';
import { useBedtimeReminderSync } from '@/features/reminder/useBedtimeReminder';
import { useAppStore, useStoreHydrated } from '@/store/useAppStore';
import { fontAssets } from '@/theme/fonts';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { initWidgets } from '@/widgets';
import { useWidgetSync } from '@/widgets/useWidgetSync';

initWidgets();

installForegroundHandler();

/** 프리셋 목록 시트 높이 (화면 비율) — 항목이 많으면 끝까지 끌어올린다 */
const PRESETS_DETENTS = [0.6, 0.92];

/** 화면 없이 오늘 밤 취침 알림만 맞춰두는 자리 */
function BedtimeReminderSync() {
  useBedtimeReminderSync();
  return null;
}

function ThemedStack() {
  const t = useTheme();
  // 시트·키보드가 열릴 때 비치는 앱 바깥 배경도 테마를 따라간다
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(t.color.bg).catch(() => {});
  }, [t.color.bg]);
  const sheet = {
    presentation: 'formSheet' as const,
    sheetGrabberVisible: true,
    sheetCornerRadius: t.radius.card,
    contentStyle: { backgroundColor: t.color.surface },
  };
  return (
    <ToastProvider>
      <StatusBar style={t.name === 'dark' ? 'light' : 'dark'} />
      <BedtimeReminderSync />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.color.bg },
        }}
      >
        <Stack.Screen name="depart-time" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
        <Stack.Screen name="presets" options={{ ...sheet, sheetAllowedDetents: PRESETS_DETENTS }} />
        <Stack.Screen name="night-routine" options={{ ...sheet, sheetAllowedDetents: PRESETS_DETENTS }} />
        <Stack.Screen name="target-sleep" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
        <Stack.Screen name="sleep-log" options={{ ...sheet, sheetAllowedDetents: PRESETS_DETENTS }} />
        <Stack.Screen name="sleep-log-edit" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
        <Stack.Screen name="choose" options={{ ...sheet, sheetAllowedDetents: PRESETS_DETENTS }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        {/* 잠들기 모드 — 어두운 전체 화면이 페이드로 열리고, 그만하기·뒤로 가기로만 닫는다 */}
        <Stack.Screen name="sleep" options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }} />
        {/* 일반 화면은 카드로 명시 (아래에 시트가 있어도 모달로 바뀌지 않게) */}
        <Stack.Screen name="routine" options={{ presentation: 'card' }} />
        <Stack.Screen name="settings" options={{ presentation: 'card' }} />
        <Stack.Screen name="dev/components" options={{ presentation: 'card' }} />
      </Stack>
    </ToastProvider>
  );
}

export default function RootLayout() {
  useBedtimeTap();
  useWidgetSync();
  const [fontsLoaded] = useFonts(fontAssets);
  const hydrated = useStoreHydrated();
  const themeMode = useAppStore((s) => s.settings.themeMode);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider mode={themeMode}>
        {fontsLoaded && hydrated ? <ThemedStack /> : <LoadingGate />}
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

/** 폰트·저장값을 불러오는 동안 배경만 보여준다 (기본값이 깜빡이지 않게). */
function LoadingGate() {
  const { color } = useTheme();
  return <View style={{ flex: 1, backgroundColor: color.bg }} />;
}
