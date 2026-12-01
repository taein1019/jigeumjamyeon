/**
 * 화면·접근성용 시각/기간 문구. 순수 함수.
 * 12시간제: 0~4시는 "새벽", 5~11시 "오전", 12~23시 "오후".
 */
import type { DepartDay } from './sleepCalc';

export interface ClockOptions {
  use24h?: boolean;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

function meridiem(hours: number): '새벽' | '오전' | '오후' {
  if (hours < 5) return '새벽';
  if (hours < 12) return '오전';
  return '오후';
}

function hour12(hours: number): number {
  const h = hours % 12;
  return h === 0 ? 12 : h;
}

/** "새벽 12:10", "오전 7:55" / 24시간제 "07:55" */
export function formatClock(date: Date, { use24h = false }: ClockOptions = {}): string {
  const h = date.getHours();
  const m = date.getMinutes();
  if (use24h) return `${pad2(h)}:${pad2(m)}`;
  return `${meridiem(h)} ${hour12(h)}:${pad2(m)}`;
}

/** 스크린리더용 "오전 7시 55분", 정각은 "오전 9시". 24시간제 설정과 무관하게 같은 형식 */
export function formatClockA11y(date: Date, _opts: ClockOptions = {}): string {
  const h = date.getHours();
  const m = date.getMinutes();
  const base = `${meridiem(h)} ${hour12(h)}시`;
  return m === 0 ? base : `${base} ${m}분`;
}

/** "9시간 40분", "1시간", "40분", "0분" (음수는 0분) */
export function formatDuration(totalMin: number): string {
  const min = Math.max(0, Math.round(totalMin));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

/** 칩용 짧은 표기 "7h30m", "9h", "45m" */
export function formatDurationShort(totalMin: number): string {
  const min = Math.max(0, Math.round(totalMin));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h${m}m`;
}

export function departDayLabel(day: DepartDay): string {
  return day === 'today' ? '오늘 출발' : '내일 출발';
}
