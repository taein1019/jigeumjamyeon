import type { PersistedState, WeekSchedule, Weekday } from '@/store/types';

/** 화면에 보이는 순서: 월요일부터 (값은 Date.getDay()) */
export const WEEKDAY_ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  0: '일',
  1: '월',
  2: '화',
  3: '수',
  4: '목',
  5: '금',
  6: '토',
};

/** 이 루틴을 쓰는 요일을 짧게: 매일 / 월~금 / 월·수·금 / 월~수·토 / 요일 없음 */
export function weekdaySummary(schedule: WeekSchedule, presetId: string): string {
  return summarize(schedule, presetId, (d) => WEEKDAY_LABEL[d], (a, b) => `${a}~${b}`, '·');
}

/** 화면 읽기용: 월요일부터 금요일 / 월요일, 수요일, 금요일 (기호 ~ 대신 말로) */
export function weekdaySummaryA11y(schedule: WeekSchedule, presetId: string): string {
  return summarize(schedule, presetId, (d) => `${WEEKDAY_LABEL[d]}요일`, (a, b) => `${a}부터 ${b}`, ', ');
}

function summarize(
  schedule: WeekSchedule,
  presetId: string,
  name: (d: Weekday) => string,
  run: (from: string, to: string) => string,
  sep: string,
): string {
  const on = WEEKDAY_ORDER.filter((d) => schedule[d] === presetId);
  if (on.length === 0) return '요일 없음';
  if (on.length === 7) return '매일';
  const parts: string[] = [];
  let i = 0;
  while (i < on.length) {
    // 월요일 기준 순서에서 바로 이어지는 칸 (일요일은 맨 끝)
    let j = i;
    while (j + 1 < on.length && WEEKDAY_ORDER.indexOf(on[j + 1]) === WEEKDAY_ORDER.indexOf(on[j]) + 1) j++;
    if (j - i >= 2) {
      parts.push(run(name(on[i]), name(on[j])));
    } else {
      for (let k = i; k <= j; k++) parts.push(name(on[k]));
    }
    i = j + 1;
  }
  return parts.join(sep);
}

/** 루틴을 지우면 그 요일이 어디로 가는지 (store.deletePreset과 같은 규칙: 남은 첫 루틴) */
export function deleteMoveNote(state: Pick<PersistedState, 'presets' | 'settings'>, presetId: string): string | null {
  if (!state.settings.weekSchedule.includes(presetId)) return null;
  const target = state.presets.filter((p) => p.id !== presetId)[0];
  if (!target) return null;
  const summary = weekdaySummary(state.settings.weekSchedule, presetId);
  return `${summary}${topicParticle(summary)} '${target.name}' 루틴으로 옮겨져요`;
}

/** 마지막 글자에 받침이 있으면 은, 없으면 는 */
function topicParticle(text: string): string {
  const code = text.charCodeAt(text.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 === 0 ? '는' : '은';
}
