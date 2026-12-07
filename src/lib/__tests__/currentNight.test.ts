import { createDefaultState } from '@/store/defaults';
import type { PersistedState } from '@/store/types';

import { currentNight } from '../currentNight';

const at = (s: string) => new Date(s); // 로컬 시각

/** 월~금 출근(09:00 출발, 준비 65분 → 07:55 기상), 토·일 쉼 */
function makeState(patch?: (s: PersistedState) => void): PersistedState {
  const s = createDefaultState(new Date(2026, 11, 1), 'ios');
  s.settings.onboardingDone = true;
  const p = s.presets[0].id;
  s.settings.weekSchedule = [null, p, p, p, p, p, null];
  patch?.(s);
  return s;
}

describe('currentNight', () => {
  it('밤(목 23:00)과 새벽(금 03:00)은 금요일 아침의 밤', () => {
    const s = makeState();
    expect(currentNight(at('2026-12-03T23:00'), s)).toMatchObject({ kind: 'work', date: '2026-12-04' });
    expect(currentNight(at('2026-12-04T03:00'), s)).toMatchObject({ kind: 'work', date: '2026-12-04' });
  });

  it('기상 시각(07:55) 전에는 아직 그 밤', () => {
    expect(currentNight(at('2026-12-03T07:54'), makeState())).toMatchObject({ kind: 'work', date: '2026-12-03' });
  });

  it('기상 시각이 되면 다음 밤으로 넘어간다 (목 07:55 → 금 출근)', () => {
    const s = makeState();
    expect(currentNight(at('2026-12-03T07:55'), s)).toMatchObject({ kind: 'work', date: '2026-12-04' });
    expect(currentNight(at('2026-12-03T08:30'), s)).toMatchObject({ kind: 'work', date: '2026-12-04' });
  });

  it('금 08:30 기상 뒤: 다음 밤은 토요일 쉬는 밤', () => {
    expect(currentNight(at('2026-12-04T08:30'), makeState())).toMatchObject({ kind: 'rest', date: '2026-12-05' });
  });

  it('직접 정한 기상 시각(07:00)이 지나면 자동 기상 시각(07:55) 전이라도 넘어간다', () => {
    const s = makeState((x) => {
      x.lastInput.nightOverride = { date: '2026-12-03', kind: 'work', presetId: x.presets[0].id, wakeTime: '07:00' };
    });
    expect(currentNight(at('2026-12-03T06:59'), s)).toMatchObject({ kind: 'work', date: '2026-12-03' });
    expect(currentNight(at('2026-12-03T07:30'), s)).toMatchObject({ kind: 'work', date: '2026-12-04' });
  });

  it('그날 아침 수면 기록이 있으면 기상 시각 전이라도 다음 밤', () => {
    const s = makeState((x) => {
      x.sleepLogs = [
        { date: '2026-12-03', sleptAt: at('2026-12-02T23:30').toISOString(), wokeAt: at('2026-12-03T07:10').toISOString(), source: 'manual' },
      ];
    });
    expect(currentNight(at('2026-12-03T07:20'), s)).toMatchObject({ kind: 'work', date: '2026-12-04' });
  });

  it('아침 카드를 건너뛴 것도 일어난 것으로 본다', () => {
    const s = makeState((x) => {
      x.sleepLogs = [{ date: '2026-12-03', skipped: true }];
    });
    expect(currentNight(at('2026-12-03T07:20'), s)).toMatchObject({ kind: 'work', date: '2026-12-04' });
  });

  it('다른 날짜의 기록은 상관없다', () => {
    const s = makeState((x) => {
      x.sleepLogs = [{ date: '2026-12-02', skipped: true }];
    });
    expect(currentNight(at('2026-12-03T07:20'), s)).toMatchObject({ kind: 'work', date: '2026-12-03' });
  });

  it('쉬는 날 아침은 그대로 정오까지 그 쉬는 밤 (기록이 있어도)', () => {
    const s = makeState((x) => {
      x.sleepLogs = [{ date: '2026-12-05', skipped: true }];
    });
    expect(currentNight(at('2026-12-05T09:00'), s)).toMatchObject({ kind: 'rest', date: '2026-12-05' });
  });
});
