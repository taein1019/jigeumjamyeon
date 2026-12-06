import { SLEEP_OPEN_KEEP } from '@/lib/sleepLog';

import { createDefaultState } from '../defaults';
import { deleteSleepLog, recordSleepModeOpen, saveSleepLog, skipSleepLog } from '../sleepLogActions';
import type { PersistedState } from '../types';

const NOW = new Date(2026, 11, 6, 8, 0);

function fresh(): PersistedState {
  return createDefaultState(NOW, 'ios');
}

describe('recordSleepModeOpen', () => {
  it('7번 기록해도 5개만 남고 최신이 앞이다', () => {
    let s = fresh();
    for (let i = 0; i < 7; i++) s = recordSleepModeOpen(s, new Date(2026, 11, 1, 22, i));
    expect(s.sleepModeOpens).toHaveLength(SLEEP_OPEN_KEEP);
    expect(s.sleepModeOpens[0]).toBe(new Date(2026, 11, 1, 22, 6).toISOString());
    expect(s.sleepModeOpens[4]).toBe(new Date(2026, 11, 1, 22, 2).toISOString());
  });
});

describe('saveSleepLog', () => {
  const slept = new Date(2026, 11, 5, 23, 0);
  const woke = new Date(2026, 11, 6, 7, 0);

  it('ISO 문자열로 저장한다', () => {
    const s = saveSleepLog(fresh(), '2026-12-06', slept, woke, 'confirmed', NOW);
    expect(s.sleepLogs).toEqual([
      { date: '2026-12-06', sleptAt: slept.toISOString(), wokeAt: woke.toISOString(), source: 'confirmed' },
    ]);
  });

  it('같은 날짜를 두 번 저장하면 하나만 남고 나중 값이다', () => {
    let s = saveSleepLog(fresh(), '2026-12-06', slept, woke, 'confirmed', NOW);
    const later = new Date(2026, 11, 6, 7, 30);
    s = saveSleepLog(s, '2026-12-06', slept, later, 'edited', NOW);
    expect(s.sleepLogs).toHaveLength(1);
    expect(s.sleepLogs[0]).toMatchObject({ wokeAt: later.toISOString(), source: 'edited' });
  });
});

describe('skipSleepLog', () => {
  it('건너뛰기 표시를 남긴다', () => {
    expect(skipSleepLog(fresh(), '2026-12-06', NOW).sleepLogs).toEqual([{ date: '2026-12-06', skipped: true }]);
  });
});

describe('deleteSleepLog', () => {
  it('그 날짜 기록만 지운다', () => {
    let s = skipSleepLog(fresh(), '2026-12-05', NOW);
    s = skipSleepLog(s, '2026-12-06', NOW);
    expect(deleteSleepLog(s, '2026-12-06').sleepLogs).toEqual([{ date: '2026-12-05', skipped: true }]);
  });
});
