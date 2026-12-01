import * as Haptics from 'expo-haptics';

/** 햅틱은 보조 피드백이라 실패해도 무시한다 (웹·미지원 기기). */
export function tapHaptic(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function selectionHaptic(): void {
  Haptics.selectionAsync().catch(() => {});
}
