/**
 * 타임존(DST 포함)이 바뀌어도 resolveNight가 깨지지 않는지 검증.
 * scripts/run-tests.js가 이 파일을 TZ별로 따로 실행한다.
 * 2027-03-14는 일요일, 미국 동부 DST 시작일.
 */
import type { Preset } from '@/store/types';

import { resolveNight, type NightInput } from '../night';

const P: Preset = {
  id: 'p',
  name: '평일 출근',
  defaultDepartTime: '07:30',
  bufferMin: 0,
  items: [],
  sortOrder: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
};
const input: NightInput = { presets: [P], weekSchedule: [null, 'p', 'p', 'p', 'p', 'p', null] };
const at = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi);

describe('resolveNight DST 전후', () => {
  it('토 23:00 → 일요일 쉬는 날', () => {
    expect(resolveNight(at(2027, 3, 13, 23, 0), input)).toMatchObject({ kind: 'rest', date: '2027-03-14' });
  });

  it('일 12:00 → 월 07:30 출근', () => {
    const r = resolveNight(at(2027, 3, 14, 12, 0), input);
    expect(r).toMatchObject({ kind: 'work', date: '2027-03-15', departTime: '07:30' });
    expect(r.kind === 'work' && r.departAt.getHours()).toBe(7);
    expect(r.kind === 'work' && r.departAt.getMinutes()).toBe(30);
  });
});
