import { buildMainViewModel, cycleWakeHint } from '../mainViewModel';
import { computeSleep, resolveDepartAt } from '../sleepCalc';

const at = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi);

/** 출발 09:00, 준비 65분, 잠들기 15분 → 기상 07:55 */
function vm(
  now: Date,
  opts: { target?: number; use24h?: boolean; cycleMode?: boolean; depart?: string; wakeAt?: Date } = {},
) {
  const target = opts.target ?? 450;
  const result = computeSleep({
    now,
    departAt: resolveDepartAt(now, opts.depart ?? '09:00').departAt,
    prepItems: [{ id: 'a', name: '준비', minutes: 65, enabled: true }],
    bufferMin: 0,
    fallAsleepMin: 15,
    targetSleepMin: target,
    cycleMode: false,
    wakeAt: opts.wakeAt,
  });
  return buildMainViewModel(result, {
    now,
    targetSleepMin: target,
    fallAsleepMin: 15,
    use24h: opts.use24h ?? false,
    cycleMode: opts.cycleMode ?? false,
  });
}

describe('낮 — 누울 시각(밤 12:10)까지 3시간 넘게 남으면 큰 시간 대신 누울 시각', () => {
  it('14:00: 히어로는 누울 시각, 자려면 줄은 겹치므로 목표 수면 줄로 (목표 수면 시트로 가는 길은 남긴다)', () => {
    const v = vm(at(2026, 12, 1, 14, 0), { cycleMode: true });
    expect(v.tone).toBe('good');
    expect(v.hero).toEqual({
      label: '늦어도 이때 누워요',
      value: '밤 12:10',
      pill: '7시간 30분 이상 자려면',
      a11y: '7시간 30분 이상 자려면 늦어도 밤 12시 10분에 누워요',
    });
    expect(v.bed).toEqual({ label: '목표 수면', value: '7시간 30분', tone: null, a11y: '목표 수면, 7시간 30분' });
    expect(v.cycleHint).toBeUndefined();
    expect(v.wake?.value).toBe('오전 7:55');
    expect(v.depart.text).toBe('내일 오전 9:00에 나가요');
  });

  it('경계: 21:09(181분 전)은 낮, 21:10(180분 전)부터는 "지금 자면"', () => {
    expect(vm(at(2026, 12, 1, 21, 9)).hero.label).toBe('늦어도 이때 누워요');
    const v = vm(at(2026, 12, 1, 21, 10));
    expect(v.hero.label).toBe('지금 자면');
    expect(v.hero.value).toBe('10시간 30분');
    expect(v.bed?.value).toBe('밤 12:10까지 누워요');
  });

  it('24시간제', () => {
    expect(vm(at(2026, 12, 1, 14, 0), { use24h: true }).hero.value).toBe('00:10');
  });
});

describe('good (22:00, 목표 7시간 30분)', () => {
  const v = vm(at(2026, 12, 1, 22, 0));

  it('출발 줄은 오늘/내일을 문장 안에', () => {
    expect(v.depart.text).toBe('내일 오전 9:00에 나가요');
    expect(v.depart.a11y).toBe('나가는 시간, 내일 오전 9시');
  });

  it('히어로: 숫자·알약·읽기 문장이 같은 신호', () => {
    expect(v.tone).toBe('good');
    expect(v.hero.value).toBe('9시간 40분');
    expect(v.hero.pill).toBe('충분히 잘 수 있어요');
    expect(v.hero.a11y).toBe('지금 자면 9시간 40분 잘 수 있어요. 충분히 잘 수 있어요');
  });

  it('목록 3줄', () => {
    expect(v.wake).toEqual({ label: '일어날 시간', value: '오전 7:55', a11y: '일어날 시간, 오전 7시 55분' });
    expect(v.bed).toEqual({
      label: '7시간 30분 자려면',
      value: '밤 12:10까지 누워요',
      tone: null,
      a11y: '7시간 30분 자려면, 밤 12시 10분까지 누워요',
    });
    expect(v.prep).toEqual({ label: '준비 시간', value: '1시간 5분', a11y: '준비 시간, 1시간 5분' });
  });

  it('버튼용 기상 시각', () => {
    expect(v.wakeText).toBe('오전 7:55');
  });
});

describe('warn — 자야 할 시각 지남 (00:40)', () => {
  const v = vm(at(2026, 12, 2, 0, 40));
  it('지난 시각을 미래형으로 보여주지 않는다', () => {
    expect(v.tone).toBe('warn');
    expect(v.depart.text).toBe('오늘 오전 9:00에 나가요');
    expect(v.hero.value).toBe('7시간');
    expect(v.hero.pill).toBe('목표보다 30분 짧아요. 지금 누우면 좋아요');
    expect(v.bed).toMatchObject({ value: '30분 지났어요', tone: 'warn' });
  });
});

describe('danger — 5시간 미만 (03:30)', () => {
  const v = vm(at(2026, 12, 2, 3, 30));
  it('위험 신호', () => {
    expect(v.tone).toBe('danger');
    expect(v.hero.value).toBe('4시간 10분');
    expect(v.hero.pill).toBe('잠이 많이 부족해요. 바로 누워요');
    expect(v.bed).toMatchObject({ value: '3시간 20분 지났어요', tone: 'danger' });
  });
});

describe('late — 이미 늦음 (08:20)', () => {
  const v = vm(at(2026, 12, 2, 8, 20));
  it('히어로 자리에 늦는 시간, 자려면·일어날 줄은 숨김, 출발·준비 줄은 유지', () => {
    expect(v.tone).toBe('late');
    expect(v.hero.value).toBe('25분 늦어요');
    expect(v.hero.pill).toBe('준비 시간이 출발까지 남은 시간보다 길어요');
    expect(v.hero.a11y).toBe('25분 늦어요. 준비 시간이 출발까지 남은 시간보다 길어요');
    expect(v.bed).toBeNull();
    expect(v.wake).toBeNull();
    expect(v.depart.text).toBe('오늘 오전 9:00에 나가요');
    expect(v.prep.value).toBe('1시간 5분');
  });
});

describe('옵션', () => {
  it('24시간제', () => {
    const v = vm(at(2026, 12, 1, 22, 0), { use24h: true });
    expect(v.depart.text).toBe('내일 09:00에 나가요');
    expect(v.wake?.value).toBe('07:55');
    expect(v.bed?.value).toBe('00:10까지 누워요');
    expect(v.wake?.a11y).toBe('일어날 시간, 오전 7시 55분');
  });

  it('목표 8시간이면 라벨이 바뀌고 기준도 바뀐다', () => {
    const v = vm(at(2026, 12, 1, 22, 0), { target: 480 });
    expect(v.bed?.label).toBe('8시간 자려면');
    expect(v.bed?.value).toBe('오후 11:40까지 누워요');
  });

  it('수면 주기 추천은 켰을 때만 한 줄', () => {
    expect(vm(at(2026, 12, 1, 22, 0)).cycleHint).toBeUndefined();
    expect(vm(at(2026, 12, 1, 22, 0), { cycleMode: true }).cycleHint).toBe(
      '수면 주기에 맞추면 오전 7:15에 일어나는 게 개운해요',
    );
  });
});

describe('cycleWakeHint', () => {
  it('지금 잠들면 끝나는 90분 주기 중 기상 시각 이전의 가장 늦은 시각', () => {
    // 22:15 잠듦 → 6주기 = 07:15, 기상 07:55 이전
    expect(cycleWakeHint(at(2026, 12, 1, 22, 0), at(2026, 12, 2, 7, 55), 15)).toEqual(at(2026, 12, 2, 7, 15));
  });
  it('3주기(4시간 30분)도 못 채우면 없음', () => {
    expect(cycleWakeHint(at(2026, 12, 2, 4, 0), at(2026, 12, 2, 7, 55), 15)).toBeNull();
  });
  it('기상 시각과 딱 맞으면 따로 안내하지 않음', () => {
    // 22:40 + 잠들기 15분 = 22:55, 6주기 뒤 = 07:55 (기상 시각과 같음)
    expect(cycleWakeHint(at(2026, 12, 1, 22, 40), at(2026, 12, 2, 7, 55), 15)).toBeNull();
  });
});

describe('일어날 시간을 직접 정했을 때', () => {
  const now = at(2026, 12, 1, 22, 0);

  it('자동이면 안내 없음', () => {
    expect(vm(now).wakeNote).toBeUndefined();
  });

  it('일찍 일어나면 준비하고 남는 시간', () => {
    const v = vm(now, { wakeAt: at(2026, 12, 2, 7, 30) });
    expect(v.wake).toEqual({
      label: '일어날 시간',
      value: '오전 7:30',
      a11y: '일어날 시간, 오전 7시 30분, 직접 정한 시간',
    });
    expect(v.wakeNote).toEqual({ text: '직접 정했어요 · 준비하고 25분 남아요', tone: 'muted' });
  });

  it('늦게 일어나면 모자라는 시간을 경고', () => {
    const v = vm(now, { wakeAt: at(2026, 12, 2, 8, 10) });
    expect(v.wakeNote).toEqual({ text: '직접 정했어요 · 준비 시간이 15분 모자라요', tone: 'warn' });
  });

  it('딱 맞으면', () => {
    const v = vm(now, { wakeAt: at(2026, 12, 2, 7, 55) });
    expect(v.wakeNote).toEqual({ text: '직접 정했어요 · 준비 시간에 딱 맞아요', tone: 'muted' });
  });
});
