# 아기 공룡 캐릭터 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 메인 화면 히어로 위에 수면 상태에 따라 표정·움직임이 바뀌는 아기 공룡을 넣는다.

**Architecture:** 순수 함수 `dinoMood`가 `untilBedMin`·`tone`으로 4상태를 고르고, `Dino` 컴포넌트가 투명 PNG + react-native-svg 덧그림(Z, 화난 표시, 폰 불빛)을 Reanimated 반복 애니메이션으로 그린다. 메인 화면은 `result.untilBedMin`·`vm.tone`을 넘겨주기만 한다.

**Tech Stack:** Expo SDK 58, React Native `Image`, Reanimated 4.7.1, react-native-svg 15.16.0, Jest(logic/ui), Pillow(일회성 그림 손질).

**Spec:** [docs/superpowers/specs/2026-12-03-dino-character-design.md](../specs/2026-12-03-dino-character-design.md)

## Global Constraints
- 새 라이브러리 설치 금지 (이미 있는 Reanimated·react-native-svg·RN Image만).
- `src/components`, `src/app`에 hex/rgb 색·숫자 간격 직접 금지 → 색·크기·시간은 `src/theme/tokens.ts` 토큰으로 (noHardcodedStyles 테스트).
- 기준값: `SLEEPY_BEFORE_MIN = 30`, `ANGRY_AFTER_MIN = 60`.
- 공룡 높이: 보통 180pt, `compact`(창 높이 < 740) 110pt.
- "동작 줄이기"(`useReducedMotion`)면 반복 움직임 없음, 덧그림은 멈춘 모습.
- VoiceOver에서 공룡은 숨김 (`accessible={false}`, `importantForAccessibility="no-hide-descendants"`, `accessibilityElementsHidden`).
- 커밋은 사용자가 요청할 때만. master 브랜치, push 금지.
- 테스트는 `node scripts/run-tests.js`(TZ 고정). 끝나기 전 `npx expo lint`, `npx tsc --noEmit`.

## Review Focus
- 화면을 켜둔 채 1분 갱신으로 기준(30분 전 / 60분 지남)을 넘을 때 → 상태가 깜빡이지 않고 한 번만 바뀌며, 이전 상태의 반복 애니메이션이 남지 않는다. (Task 3: mood 변경 시 이전 testID가 사라지는 테스트)
- 낮 시간(누울 시각까지 10시간 이상)·지난 지 수 시간 같은 큰 값 → 각각 awake / angry. (Task 2 테스트)
- 늦음(late) 상태는 bed 줄이 없어도 공룡이 angry로 보인다. (Task 4 테스트)
- 작은 화면·큰 글씨에서 공룡 때문에 "깨워주세요" 버튼이 밀려나지 않는다 → compact 110pt. (Task 4 테스트: compact 높이에서 Dino 높이 prop 확인, Task 5 실제 확인)
- 밝은 화면에서 공룡 테두리·그림자가 지저분하지 않다. (Task 1 눈 확인, Task 5 웹 캡처)

---

### Task 1: 공룡 그림 4장 (투명 PNG)

**Files:**
- Create: `assets/dino/awake.png`, `assets/dino/sleepy.png`, `assets/dino/tired.png`, `assets/dino/angry.png`
- 스크립트: 스크래치패드 `dino/key2.py` (저장소에 넣지 않음)

**Interfaces:**
- Produces: 위 4개 파일. 모두 같은 크기(가로 약 416, 세로 595), 투명 배경, 공룡 발이 아래쪽에 오는 구도.

- [ ] **Step 1:** `key2.py`에 Z(sleepy 오른쪽 위)와 화난 표시(angry 오른쪽 위) 영역을 완전 투명으로 지우는 단계를 추가하고, 위·아래 빈 여백을 4장 공통으로 잘라 낸다 (가장 큰 공룡 기준 + 위쪽 덧그림 자리 약 15% 남김).
- [ ] **Step 2:** 실행해 `assets/dino/`에 저장.
- [ ] **Step 3:** 미리보기를 #0F1220(어두운)·#F4F3EF(밝은) 위에 합성해 눈으로 확인: 눈·입이 비지 않음, 밝은 화면 테두리 남색 테두리가 1px 이하, tired 그림자가 얼룩지지 않음, Z·화난 표시 흔적 없음.

### Task 2: `dinoMood` 순수 함수

**Files:**
- Create: `src/lib/dinoMood.ts`
- Test: `src/lib/__tests__/dinoMood.test.ts`

**Interfaces:**
- Consumes: `SleepTone` from `src/lib/sleepTone.ts`
- Produces: `export type DinoMood = 'awake' | 'sleepy' | 'tired' | 'angry'`, `export const SLEEPY_BEFORE_MIN = 30`, `export const ANGRY_AFTER_MIN = 60`, `export function dinoMood(untilBedMin: number, tone: SleepTone): DinoMood`

- [ ] **Step 1: 실패하는 테스트**

```ts
it.each([
  [600, 'good', 'awake'],
  [31, 'good', 'awake'],
  [30, 'good', 'sleepy'],
  [0, 'warn', 'sleepy'],
  [-1, 'warn', 'tired'],
  [-59, 'warn', 'tired'],
  [-60, 'warn', 'angry'],
  [-300, 'danger', 'angry'],
  [-10, 'danger', 'angry'],
  [120, 'danger', 'angry'],
  [120, 'late', 'angry'],
] as const)('누울 시각까지 %i분, %s → %s', (until, tone, mood) => {
  expect(dinoMood(until, tone)).toBe(mood);
});
```

- [ ] **Step 2:** `node scripts/run-tests.js src/lib/__tests__/dinoMood.test.ts` → FAIL (모듈 없음)
- [ ] **Step 3:** 구현. 순서: `late`·`danger` → angry, `untilBedMin <= -ANGRY_AFTER_MIN` → angry, `< 0` → tired, `<= SLEEPY_BEFORE_MIN` → sleepy, 그 외 awake.
- [ ] **Step 4:** 같은 명령 → PASS

### Task 3: 토큰 + `Dino` 컴포넌트

**Files:**
- Modify: `src/theme/tokens.ts` (dino 색, motion, size 토큰)
- Create: `src/components/Dino.tsx`
- Modify: `src/components/index.ts` (export)
- Test: `src/components/__tests__/Dino.test.tsx`

**Interfaces:**
- Consumes: `DinoMood` (Task 2), 그림 4장 (Task 1)
- Produces: `export function Dino(props: { mood: DinoMood; height: number; testID?: string }): JSX.Element` — 루트 testID는 `dino`, 현재 그림 View testID는 `dino-${mood}`.
- 토큰: `dinoColor = { z: '#C9C3F0', anger: '#E24B4A', glow: '#F5C46B' }`(테마 무관 — 그림 색이므로 light/dark 같음), `motion.dinoBreatheMs: 3000`, `motion.dinoSleepBreatheMs: 4800`, `motion.dinoNodMs: 2400`, `motion.dinoShakeMs: 120`, `motion.dinoZStaggerMs: 1000`, `motion.dinoFadeMs: 300`, `size.dino: 180`, `size.dinoCompact: 110`.

- [ ] **Step 1: 실패하는 테스트**

```tsx
it('상태에 맞는 그림을 보여준다', () => {
  render(<Dino mood="sleepy" height={140} />);
  expect(screen.getByTestId('dino-sleepy')).toBeTruthy();
  expect(screen.queryByTestId('dino-awake')).toBeNull();
});
it('상태가 바뀌면 이전 그림이 사라진다', () => {
  const r = render(<Dino mood="awake" height={140} />);
  r.rerender(<Dino mood="angry" height={140} />);
  expect(screen.getByTestId('dino-angry')).toBeTruthy();
  expect(screen.queryByTestId('dino-awake')).toBeNull();
});
it('sleepy는 Z, angry는 화난 표시를 덧그린다', () => {
  const r = render(<Dino mood="sleepy" height={140} />);
  expect(screen.getAllByTestId('dino-z')).toHaveLength(3);
  r.rerender(<Dino mood="angry" height={140} />);
  expect(screen.getByTestId('dino-anger')).toBeTruthy();
});
it('VoiceOver에서 숨긴다', () => {
  render(<Dino mood="tired" height={140} />);
  const root = screen.getByTestId('dino', { includeHiddenElements: true });
  expect(root.props.accessibilityElementsHidden).toBe(true);
  expect(root.props.importantForAccessibility).toBe('no-hide-descendants');
});
it('높이를 그대로 쓰고 가로는 그림 비율을 따른다', () => {
  render(<Dino mood="awake" height={96} />);
  const img = screen.getByTestId('dino-awake', { includeHiddenElements: true });
  expect(StyleSheet.flatten(img.props.style).height).toBe(96);
});
```

- [ ] **Step 2:** `node scripts/run-tests.js src/components/__tests__/Dino.test.tsx` → FAIL
- [ ] **Step 3:** 구현.
  - 그림: `Animated.Image`(source는 mood별 `require`), 가로 = height × 그림 비율(416/595).
  - 움직임은 mood별 하나의 shared value를 `withRepeat`로 돌리고, mood가 바뀌면 `cancelAnimation` 후 새로 시작. 상태 전환은 새 그림을 `FadeIn.duration(motion.dinoFadeMs)`로.
    - awake: scale 1↔1.03 (`dinoBreatheMs`), sleepy: scale 1↔1.03 (`dinoSleepBreatheMs`), tired: rotate 0↔4deg, `transformOrigin: 'bottom'` (`dinoNodMs`), angry: translateX −2↔2 (`dinoShakeMs`).
  - 덧그림(react-native-svg, 그림 위 절대 위치, 그림 크기 기준 비율 좌표):
    - sleepy: 'Z' 텍스트 3개(`dino-z`), 머리 오른쪽 위에서 위로 떠오르며 투명해짐, `dinoZStaggerMs` 간격.
    - angry: 화난 표시(네 개의 꺾인 선, `dino-anger`), 머리 오른쪽 위, scale 0.85↔1.15.
    - tired: 폰 위치에 `glow` 색 원형 그라데이션(`dino-glow`), opacity 0.25↔0.55.
  - `useReducedMotion()`이면 반복 시작 안 함, 덧그림은 중간 값(Z는 3개 모두 보이게, 화난 표시 scale 1)으로 정지.
- [ ] **Step 4:** 같은 명령 → PASS. `node scripts/run-tests.js src/components/__tests__/noHardcodedStyles.test.ts` → PASS

### Task 4: 메인 화면에 붙이기

**Files:**
- Modify: `src/app/index.tsx` (히어로 `View testID="hero"` 바로 위)
- Test: `src/features/main/__tests__/MainScreen.test.tsx`

**Interfaces:**
- Consumes: `Dino` (Task 3), `dinoMood` (Task 2), `result.untilBedMin`, `vm.tone`, 기존 `compact`
- Produces: 메인 화면에 `<Dino mood={dinoMood(result.untilBedMin, vm.tone)} height={compact ? t.size.dinoCompact : t.size.dino} />`, 가운데 정렬.

- [ ] **Step 1: 실패하는 테스트** (기존 MainScreen 테스트의 시각·저장값 준비 방식 그대로)
  - `'여유 있을 때 손 흔드는 공룡이 보인다'`: 누울 시각까지 30분 넘게 남은 상태 → `getByTestId('dino-awake', { includeHiddenElements: true })`.
  - `'누울 시각이 지나고 한참이면 화난 공룡'`: 60분 넘게 지난 상태 → `dino-angry`.
  - `'늦음 상태에서도 화난 공룡'`: 준비 시간 > 출발까지 남은 시간 → `dino-angry`.
- [ ] **Step 2:** `node scripts/run-tests.js src/features/main/__tests__/MainScreen.test.tsx` → 새 테스트 FAIL
- [ ] **Step 3:** 구현 (위 Produces 한 줄 + 가운데 정렬 View).
- [ ] **Step 4:** 같은 명령 → PASS. 전체 `node scripts/run-tests.js`, `npx expo lint`, `npx tsc --noEmit` → 모두 통과.

### Task 5: 웹에서 4상태 눈으로 확인

- [ ] **Step 1:** `npx expo export -p web`를 스크래치패드 web/에 내보내고 가짜 시각을 넣어 4상태(누울 시각 2시간 전 / 10분 전 / 20분 지남 / 2시간 지남)를 어두운·밝은 화면에서 캡처 (440×956, 기존 Playwright 방식).
- [ ] **Step 2:** 확인: 공룡이 히어로 위 가운데, 덧그림 위치가 머리·폰에 맞음, 밝은 화면 테두리 깨끗, 작은 화면(375×667)에서 "깨워주세요" 버튼이 화면 안.
- [ ] **Step 3:** 어긋나면 Task 1 손질이나 Task 3 좌표를 고치고 다시 확인.

### Task 6: 출시 자료 갱신

**Files:**
- Modify: `docs/app-store/screenshots/*.png` (5장 다시 찍기, 기존 compose.py 그대로)
- Modify: `docs/app-store/listing.md` (설명에 단락 추가, 빌드 번호 7 → 8)

- [ ] **Step 1:** 기존 스크린샷 흐름(22:30 고정 시각, 권한 카드 숨김)으로 다시 캡처·합성. 메인 화면 스크린샷에 공룡이 보이는지 확인.
- [ ] **Step 2:** listing.md 설명의 "■ 지금 자면 몇 시간?" 다음에 넣기:

```
■ 함께 자는 아기 공룡
메인 화면의 아기 공룡이 누울 시간이 다가오면 같이 하품하고, 시간이 지났는데도 폰을 보고 있으면 꾸벅꾸벅 졸다가 결국 화를 내요.
```

- [ ] **Step 3:** 빌드 항목을 `1.0.0 (8)`로. 빌드 8 생성·TestFlight 확인·심사 제출은 사용자와 함께 (커밋 요청 후).
