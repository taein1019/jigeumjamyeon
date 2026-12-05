import { Redirect } from 'expo-router';

import { RestDayMain } from '@/features/main/RestDayMain';
import { useOpenSleep } from '@/features/main/MainParts';
import { WorkDayMain } from '@/features/main/WorkDayMain';
import { useMainScreen } from '@/hooks/useMainScreen';
import { toDateKey } from '@/lib/night';
import { useAppStore } from '@/store/useAppStore';

/** 첫 실행이면 온보딩으로, 아니면 바로 결과 화면 */
export default function MainRoute() {
  const onboardingDone = useAppStore((s) => s.settings.onboardingDone);
  return onboardingDone ? <MainScreen /> : <Redirect href="/onboarding" />;
}

/** 다음 아침이 나가는 날이면 계산 화면, 쉬는 날이면 쉬는 날 화면 */
function MainScreen() {
  const { vm, now, night, result, settings } = useMainScreen();
  const openSleep = useOpenSleep();
  if (night.kind === 'rest' || !vm || !result) {
    // 계산 결과가 없는데 출근이면 (루틴을 못 찾는 경우) 쉬는 날처럼 보여 준다
    const rest = night.kind === 'rest' ? night : ({ kind: 'rest', date: night.date, source: night.source } as const);
    return <RestDayMain night={rest} today={night.date === toDateKey(now)} now={now} openSleep={openSleep} />;
  }
  return <WorkDayMain vm={vm} result={result} now={now} night={night} settings={settings} openSleep={openSleep} />;
}
