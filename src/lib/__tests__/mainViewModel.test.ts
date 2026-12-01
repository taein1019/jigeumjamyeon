import { buildMainViewModel } from '../mainViewModel';
import { computeSleep, resolveDepartAt, type PrepItemInput } from '../sleepCalc';

const at = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi);
const ITEMS: PrepItemInput[] = [{ id: 'a', name: '준비', minutes: 65, enabled: true }];

function vm(now: Date, depart = '09:00', opts: { target?: number; use24h?: boolean; cycleMode?: boolean } = {}) {
  const result = computeSleep({
    now,
    departAt: resolveDepartAt(now, depart).departAt,
    prepItems: ITEMS,
    bufferMin: 0,
    fallAsleepMin: 15,
    targetSleepMin: opts.target ?? 450,
    cycleMode: opts.cycleMode ?? false,
  });
  return buildMainViewModel(result, { targetSleepMin: opts.target ?? 450, use24h: opts.use24h ?? false });
}

describe('buildMainViewModel — 기본 (22:00, 출발 09:00)', () => {
  const v = vm(at(2026, 12, 1, 22, 0));

  it('출발 카드', () => {
    expect(v.depart.question).toBe('내일 몇 시에 나가요?');
    expect(v.depart.time).toBe('오전 9:00');
    expect(v.depart.sub).toBe('내일 출발');
    expect(v.depart.a11y).toBe('나가는 시간, 내일 오전 9시');
  });

  it('지금 자면', () => {
    expect(v.kind).toBe('result');
    if (v.kind !== 'result') return;
    expect(v.sleepNow.value).toBe('9시간 40분');
    expect(v.sleepNow.tone).toBe('good');
    expect(v.sleepNow.caption).toBe('잘 수 있어요');
    expect(v.sleepNow.a11y).toBe('지금 자면 9시간 40분 잘 수 있어요');
  });

  it('일어날 시간', () => {
    if (v.kind !== 'result') throw new Error();
    expect(v.wake.value).toBe('오전 7:55');
    expect(v.wake.caption).toBe('준비 1시간 5분');
    expect(v.wake.a11y).toBe('일어날 시간 오전 7시 55분, 준비 1시간 5분');
  });

  it('목표 수면', () => {
    if (v.kind !== 'result') throw new Error();
    expect(v.bed.label).toBe('7시간 30분 자려면');
    expect(v.bed.value).toBe('새벽 12:10');
    expect(v.bed.suffix).toBe('까지 누워야 해요');
    expect(v.bed.caption).toBe('2시간 10분 남았어요');
    expect(v.bed.captionTone).toBe('muted');
    expect(v.bed.a11y).toBe('7시간 30분 자려면 새벽 12시 10분까지 누워야 해요. 2시간 10분 남았어요');
  });

  it('주 버튼', () => {
    if (v.kind !== 'result') throw new Error();
    expect(v.alarmButton.label).toBe('오전 7:55 알람 맞추기');
  });
});

describe('상태별 문구', () => {
  it('bedPassed: 지난 시간과 목표 대비 부족분', () => {
    const v = vm(at(2026, 12, 2, 0, 30));
    if (v.kind !== 'result') throw new Error();
    expect(v.bed.caption).toBe('20분 지났어요');
    expect(v.bed.captionTone).toBe('warn');
    expect(v.sleepNow.value).toBe('7시간 10분');
    expect(v.sleepNow.caption).toBe('목표보다 20분 적어요 · 지금 바로 누워요');
  });

  it('자야 할 시각 딱 맞으면', () => {
    const v = vm(at(2026, 12, 2, 0, 10));
    if (v.kind !== 'result') throw new Error();
    expect(v.bed.caption).toBe('지금 누우면 딱 맞아요');
  });

  it('tooShort: danger 색과 경고 문구', () => {
    const v = vm(at(2026, 12, 2, 5, 0));
    if (v.kind !== 'result') throw new Error();
    expect(v.sleepNow.value).toBe('2시간 40분');
    expect(v.sleepNow.tone).toBe('danger');
    expect(v.sleepNow.caption).toBe('3시간도 못 자요 · 지금 바로 누워요');
  });

  it('5~7시간은 warn', () => {
    const v = vm(at(2026, 12, 2, 1, 40));
    if (v.kind !== 'result') throw new Error();
    expect(v.sleepNow.value).toBe('6시간');
    expect(v.sleepNow.tone).toBe('warn');
  });

  it('wakePassed: 결과 대신 경고', () => {
    const v = vm(at(2026, 12, 2, 8, 20));
    expect(v.kind).toBe('late');
    if (v.kind !== 'late') return;
    expect(v.message).toBe('지금 준비 시작해도 25분 늦어요');
    expect(v.depart.question).toBe('오늘 몇 시에 나가요?');
    expect(v.depart.sub).toBe('오늘 출발');
  });
});

describe('옵션', () => {
  it('24시간제', () => {
    const v = vm(at(2026, 12, 1, 22, 0), '09:00', { use24h: true });
    if (v.kind !== 'result') throw new Error();
    expect(v.depart.time).toBe('09:00');
    expect(v.wake.value).toBe('07:55');
    expect(v.bed.value).toBe('00:10');
    expect(v.alarmButton.label).toBe('07:55 알람 맞추기');
    // 읽기는 24시간제와 관계없이 같은 형식
    expect(v.wake.a11y).toBe('일어날 시간 오전 7시 55분, 준비 1시간 5분');
  });

  it('목표 8시간이면 라벨이 바뀐다', () => {
    const v = vm(at(2026, 12, 1, 22, 0), '09:00', { target: 480 });
    if (v.kind !== 'result') throw new Error();
    expect(v.bed.label).toBe('8시간 자려면');
    expect(v.bed.value).toBe('오후 11:40');
  });

  it('수면 주기 칩', () => {
    const v = vm(at(2026, 12, 1, 23, 0), '09:00', { cycleMode: true });
    if (v.kind !== 'result') throw new Error();
    expect(v.cycles?.map((c) => c.label)).toEqual([
      '새벽 12:10 · 5주기 7h30m',
      '새벽 1:40 · 4주기 6h',
      '새벽 3:10 · 3주기 4h30m',
    ]);
    expect(v.cycles?.[0].a11y).toBe('새벽 12시 10분에 누우면 5주기, 7시간 30분');
  });

  it('cycleMode 꺼지면 칩 없음', () => {
    const v = vm(at(2026, 12, 1, 22, 0));
    if (v.kind !== 'result') throw new Error();
    expect(v.cycles).toBeUndefined();
  });
});
