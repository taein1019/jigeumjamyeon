import { useToast } from '@/components';
import { useSleepResult } from '@/hooks/useSleepResult';
import { toDateKey } from '@/lib/night';
import { resolveDepartAt } from '@/lib/sleepCalc';
import { formatClock } from '@/lib/timeFormat';
import { WEEKDAY_LABEL } from '@/lib/weekdays';
import { useAppStore } from '@/store/useAppStore';

/**
 * 나가는 시간을 그 밤만 바꾸는 저장 함수.
 * 고른 시각이 지금보다 이르면 예외가 내일 아침 날짜에 붙는다 → 지금 보이는 밤과 날짜가 다르면 요일을 알려 준다.
 */
export function useSetNightDepart(): (departTime: string) => void {
  const { now, night } = useSleepResult();
  const setNightDepart = useAppStore((s) => s.setNightDepart);
  const use24h = useAppStore((s) => s.settings.use24h);
  const showToast = useToast();

  return (departTime) => {
    const { departAt } = resolveDepartAt(now, departTime);
    setNightDepart(departTime);
    if (toDateKey(departAt) !== night.date) {
      showToast(`${WEEKDAY_LABEL[departAt.getDay() as 0]}요일 ${formatClock(departAt, { use24h })} 출발로 맞췄어요`);
    }
  };
}
