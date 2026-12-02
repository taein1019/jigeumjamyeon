import { router, type Href } from 'expo-router';

/**
 * 시트(formSheet)에서 다른 화면으로 갈 때 쓴다.
 * 시트가 열린 채로 push하면 새 화면이 시트 위에 모달처럼 겹쳐 뜨므로,
 * 갈 곳을 기억해 두고 시트를 닫은 뒤 메인 화면이 다시 보일 때 이동한다.
 */
let pending: Href | null = null;

export function navigateAfterSheet(href: Href): void {
  pending = href;
  router.back();
}

/** 메인 화면이 다시 보일 때 호출. 기억해 둔 곳이 있으면 한 번만 돌려준다. */
export function takePendingNavigation(): Href | null {
  const next = pending;
  pending = null;
  return next;
}
