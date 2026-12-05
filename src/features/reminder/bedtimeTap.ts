import { DEFAULT_ACTION_IDENTIFIER } from 'expo-notifications';

import { BEDTIME_ID } from './scheduler';

interface TapInput {
  identifier: string;
  actionIdentifier: string;
  data: unknown;
  now: Date;
  onboardingDone: boolean;
  pathname: string;
}

/**
 * 잠자리 알림을 눌렀을 때 잠들기 모드로 갈지 정한다.
 * 알림 본문을 그냥 누른 경우에만, 아직 기상 시각 전이고 온보딩을 마쳤을 때만 연다.
 * (data가 없는 1.0 알림이나 다음 날 아침에 늦게 누른 알림은 그냥 앱만 연다)
 */
export function bedtimeTapTarget({
  identifier,
  actionIdentifier,
  data,
  now,
  onboardingDone,
  pathname,
}: TapInput): '/sleep' | null {
  if (identifier !== BEDTIME_ID || actionIdentifier !== DEFAULT_ACTION_IDENTIFIER) return null;
  if (!onboardingDone || pathname === '/sleep') return null;
  if (typeof data !== 'object' || data === null) return null;
  const { url, wakeAt } = data as { url?: unknown; wakeAt?: unknown };
  if (url !== '/sleep' || typeof wakeAt !== 'string') return null;
  const wake = new Date(wakeAt).getTime();
  if (Number.isNaN(wake) || now.getTime() >= wake) return null;
  return '/sleep';
}
