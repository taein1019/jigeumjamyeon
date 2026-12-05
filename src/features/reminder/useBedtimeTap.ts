import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  type NotificationResponse,
} from 'expo-notifications';
import { router, usePathname, useRootNavigationState } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useAppStore, useStoreHydrated } from '@/store/useAppStore';

import { bedtimeTapTarget } from './bedtimeTap';

/** 이미 처리한 응답 (같은 탭이 리스너와 마지막 응답 조회로 두 번 와도 한 번만 이동) */
const handled = new Set<string>();

function open(response: NotificationResponse, pathname: string): void {
  const key = `${response.notification.request.identifier}|${response.notification.date}`;
  if (handled.has(key)) return;
  const target = bedtimeTapTarget({
    identifier: response.notification.request.identifier,
    actionIdentifier: response.actionIdentifier,
    data: response.notification.request.content.data,
    now: new Date(),
    onboardingDone: useAppStore.getState().settings.onboardingDone,
    pathname,
  });
  if (!target) return;
  handled.add(key);
  router.push(target);
}

/**
 * 잠자리 알림을 누르면 잠들기 모드를 연다. 앱 최상단에 한 번만 둔다.
 * 실행 중에 누른 건 리스너로, 꺼진 상태에서 알림으로 연 건 저장값을 불러오고 화면이 뜬 뒤
 * 마지막 응답을 한 번 읽어 처리한다.
 */
export function useBedtimeTap(): void {
  const hydrated = useStoreHydrated();
  const pathname = usePathname();
  // 화면(Stack)이 마운트돼야 이동할 수 있다
  const navReady = Boolean(useRootNavigationState()?.key);
  const ready = hydrated && navReady;

  // 리스너가 항상 최신 값을 보도록 ref에 둔다
  const latest = useRef({ pathname, ready });
  useEffect(() => {
    latest.current = { pathname, ready };
  });

  useEffect(() => {
    const subscription = addNotificationResponseReceivedListener((response) => {
      // 준비 전이면 아래 마지막 응답 조회가 같은 응답을 처리한다
      if (!latest.current.ready) return;
      open(response, latest.current.pathname);
      // 같은 응답이 JS를 다시 불러온 뒤 마지막 응답으로 되살아나지 않게
      clearLastNotificationResponse();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      const response = getLastNotificationResponse();
      if (!response) return;
      open(response, latest.current.pathname);
      clearLastNotificationResponse();
    } catch {
      // 알림 응답을 못 읽어도 앱은 평소대로 열린다
    }
  }, [ready]);
}
