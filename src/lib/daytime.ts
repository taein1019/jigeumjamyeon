import type { CalcResult } from './sleepCalc';

/** 누울 시각까지 이만큼(분)보다 많이 남으면 "낮"으로 본다 */
export const DAYTIME_BEFORE_BED_MIN = 180;
/** 낮에는 큰 숫자 자리에 "지금 자면 N시간" 대신 누울 시각을 보여 준다 (앱·위젯 같은 라벨) */
export const DAYTIME_LABEL = '누울 시간';

/** 낮인가: 아침에 일어나 다음 밤으로 넘어갔거나 저녁 이른 때라 "지금 자면 20시간"이 뜻이 없는 시간 */
export function isDaytime(r: Pick<CalcResult, 'status' | 'untilBedMin'>): boolean {
  return r.status !== 'wakePassed' && r.untilBedMin > DAYTIME_BEFORE_BED_MIN;
}
