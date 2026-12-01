let counter = 0;

/** 기기 안에서만 쓰는 짧은 고유 ID */
export function createId(): string {
  counter = (counter + 1) % 1_000_000;
  return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
