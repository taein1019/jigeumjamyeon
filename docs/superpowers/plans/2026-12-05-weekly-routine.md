# 요일별 루틴 + 쉬는 날 + 잠자리 알림 → 잠들기 모드 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 다음 아침의 요일로 루틴·나가는 시간을 저절로 정하고, 루틴이 없는 요일은 "쉬는 날"(알림·알람 없음)로 다루며, 잠자리 알림을 누르면 잠들기 모드가 열리게 한다.

**Architecture:** 설정에 7칸 요일표(`weekSchedule`)와 날짜 붙은 그 밤 예외(`lastInput.nightOverride`)를 두고, 순수 함수 `resolveNight(now, …)`가 "다음 아침 = 무슨 날·어느 루틴·쉬는 날인가"를 정한다. `useSleepResult`가 이 결과로 계산하고(쉬는 날이면 `result: null`), 메인·잠자리 알림·잠들기 모드가 모두 이 훅을 거친다. 저장 형식은 v3 → v4.

**Tech Stack:** Expo SDK 58, Expo Router, zustand + AsyncStorage, date-fns, expo-notifications, Jest(logic: node / ui: jest-expo).

**Spec:** `docs/superpowers/specs/2026-12-05-weekly-routine-design.md` (★ 결정과 "검토에서 나온 질문에 대한 결정" 1~8 포함 — 둘 다 읽을 것)

## Global Constraints
- 새 라이브러리 설치 금지. 알림은 이미 있는 `expo-notifications`, 날짜는 `date-fns`.
- 테스트는 `node scripts/run-tests.js [path]`로만 실행 (TZ=Asia/Seoul 고정 + 다른 타임존 재검증). `npx jest` 직접 실행 금지.
- 작업 끝: `npx tsc --noEmit`, `npx expo lint` 0 경고, 관련 테스트 통과. `npx prettier` 실행 금지.
- 커밋하지 않는다 (사용자가 요청할 때만). 브랜치 master 그대로.
- Expo API를 쓰기 전에 `https://docs.expo.dev/versions/v58.0.0/` 해당 문서를 확인한다 (기억으로 쓰지 말 것).
- 요일 인덱스는 `Date.getDay()`와 같다: 0=일 … 6=토. 화면 표시는 월요일부터 `[1,2,3,4,5,6,0]`, 글자 `월 화 수 목 금 토 일`.
- 날짜 키는 로컬 시각 기준 `'yyyy-MM-dd'` (date-fns `format(d, 'yyyy-MM-dd')`).
- 쉬는 날 정오 기준: `REST_DAY_CUTOFF_HOUR = 12`.
- 화면 문구(정확히): `내일은 쉬는 날이에요` / `오늘은 쉬는 날이에요`, `알람 없이 푹 자요`, `내일은 나가요` / `오늘은 나가요`, `내일은 쉬어요` / `오늘은 쉬어요`, `원래대로 나가요`, `오늘 밤만 바뀌어요`, `루틴 시간으로 돌리기`, `쉬는 날 밤엔 알림이 없어요. 다음 나가는 날부터 알려 드려요`, `요일 없음`.
- 다크 기본·큰 글씨·스크린 리더 유지. 새 버튼·칩은 접근성 이름/상태를 가진다. 기존 컴포넌트(`Button`, `ListRow`, `AppText`, `StatusPill`) 안에서 만든다.

## Review Focus
1. 업데이트 직후 기존 사용자: 메인에서 쓰던 나가는 시간(루틴 기본값과 다름)·직접 정한 기상 시각이 v4 이전 후에도 같은 계산을 낸다 (루틴이 여러 개일 때 활성 루틴만 바뀜) → Task 2 테스트.
2. 새벽(00:00~05:00) 경계: 토요일 밤 01:00은 "오늘은 쉬는 날", 금요일 06:00(출발 07:30 전)은 금요일 계산, 일요일 12:00부터 월요일 → Task 1 테스트.
3. 루틴 삭제: 그 루틴의 요일이 남은 첫 루틴으로 옮겨지고, 그 루틴을 가리키는 그 밤 예외가 지워진다 → Task 2 테스트.
4. 쉬는 날로 바꾼 밤에 이미 맞춰 둔 알람이 남아 있으면 안내가 보인다 (Android는 끄기 버튼 없이 안내만) → Task 3 테스트.
5. 1.0이 예약한 알림(`data` 없음)·다음 날 아침에 누른 알림은 잠들기 모드를 열지 않는다 → Task 4 테스트.

---

### Task 1: 요일표 타입과 `resolveNight`

**Files:**
- Modify: `src/store/types.ts`, `src/store/defaults.ts`
- Create: `src/lib/night.ts`
- Test: `src/lib/__tests__/night.test.ts`, `src/lib/__tests__/night.tz.test.ts`, `scripts/run-tests.js` (타임존 재검증 목록에 `night.tz.test.ts` 추가)
- Test(수정): 기본 상태를 검사하는 기존 테스트(`src/store/__tests__/*.test.ts`)

**Interfaces:**
- Produces (types.ts, 이 Task에서는 **추가만** — `lastInput.departTime/wakeTime`, `schemaVersion: 3`은 Task 2에서 바꾼다):
  ```ts
  export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** 길이 7, 인덱스 = Date.getDay(). 값 = 루틴 id 또는 null(쉬는 날) */
  export type WeekSchedule = (string | null)[];
  export type NightOverride =
    | { date: string; kind: 'work'; presetId: string; departTime?: HHmm; wakeTime?: HHmm }
    | { date: string; kind: 'rest' };
  // Settings에 weekSchedule: WeekSchedule
  // LastInput에 nightOverride?: NightOverride
  ```
- Produces (`src/lib/night.ts`):
  ```ts
  export const REST_DAY_CUTOFF_HOUR = 12;
  export interface NightInput { presets: Preset[]; weekSchedule: WeekSchedule; nightOverride?: NightOverride }
  export type DayPlan =
    | { kind: 'work'; presetId: string; departTime: HHmm; wakeTime?: HHmm; source: 'schedule' | 'override' }
    | { kind: 'rest'; source: 'schedule' | 'override' };
  export type NightPlan =
    | ({ kind: 'work'; date: string; departAt: Date } & Omit<Extract<DayPlan, { kind: 'work' }>, 'kind'>)
    | { kind: 'rest'; date: string; source: 'schedule' | 'override' };
  export function toDateKey(d: Date): string;
  export function dayPlan(day: Date, input: NightInput): DayPlan;
  export function resolveNight(now: Date, input: NightInput): NightPlan;
  ```
  - `dayPlan`: 그 날짜 키의 `nightOverride`가 있으면 그것(`source:'override'`; `work`의 `departTime` 없으면 루틴 기본값), 없으면 `weekSchedule[day.getDay()]`. 가리키는 루틴이 `presets`에 없으면 `{kind:'rest'}`.
  - `resolveNight`: 스펙 "다음 아침 정하기" 1~4 그대로 — 오늘이 work이고 오늘 출발 시각 > now(분 단위, `resolveDepartAt`와 같은 기준) → 오늘; 오늘이 rest이고 now < 오늘 12:00 → 오늘; 아니면 내일의 `dayPlan`.
- defaults.ts: `createDefaultState`의 `settings.weekSchedule = Array(7).fill(preset.id)`.

- [ ] **Step 1: 실패하는 테스트 작성** — `night.test.ts`. 고정 데이터: 루틴 `P`(id `'p'`, 출발 `'07:30'`), `weekSchedule = [null,'p','p','p','p','p',null]`. 2026-12-03은 목요일.
  ```ts
  const at = (s: string) => new Date(s); // 로컬 시각
  it('목 23:00 → 금 출근', () => expect(resolveNight(at('2026-12-03T23:00'), base)).toMatchObject({ kind: 'work', date: '2026-12-04', presetId: 'p', departTime: '07:30', source: 'schedule' }));
  it('금 06:00 → 오늘(금) 출근', () => expect(resolveNight(at('2026-12-04T06:00'), base)).toMatchObject({ kind: 'work', date: '2026-12-04' }));
  it('금 07:30 정각 → 토 쉬는 날', () => expect(resolveNight(at('2026-12-04T07:30'), base)).toMatchObject({ kind: 'rest', date: '2026-12-05' }));
  it('토 01:00 → 오늘(토) 쉬는 날, 월요일 아님', () => expect(resolveNight(at('2026-12-05T01:00'), base)).toMatchObject({ kind: 'rest', date: '2026-12-05' }));
  it('토 12:00 → 일 쉬는 날', () => expect(resolveNight(at('2026-12-05T12:00'), base)).toMatchObject({ kind: 'rest', date: '2026-12-06' }));
  it('일 11:59 → 일 / 일 12:00 → 월 출근', ...);
  it('그 밤 rest 예외: 목 23:00 + {date:금, rest} → 금 쉬는 날 source override', ...);
  it('그 밤 work 예외: 금 20:00 + {date:토, work, p, departTime:10:00} → 토 10:00 출근 source override, departAt 2026-12-05T10:00', ...);
  it('지난 예외(date 수)는 목요일에 무시', ...);
  it('요일표가 지워진 루틴을 가리키면 쉬는 날', ...);
  it('요일표가 모두 null이면 매일 쉬는 날', ...);
  it('work 예외의 wakeTime이 결과에 실린다', ...);
  ```
  `night.tz.test.ts`: `America/New_York` 2027-03-14(DST 시작, 일요일) 전후 — 토 23:00에 일요일 쉬는 날, 일 12:00에 월 07:30 출근이고 `departAt.getHours() === 7`. `Australia/Lord_Howe`(30분 DST)에서도 같은 단언이 통과해야 한다(run-tests가 다른 타임존으로 재실행).
- [ ] **Step 2: 실패 확인** — `node scripts/run-tests.js src/lib/__tests__/night.test.ts` → FAIL(모듈 없음).
- [ ] **Step 3: 타입·defaults·`night.ts` 구현**, `run-tests.js`의 타임존 재검증 대상에 `src/lib/__tests__/night.tz.test.ts` 추가 (기존 `TZ_TEST`와 같이 돌게).
- [ ] **Step 4: 통과 확인** — `node scripts/run-tests.js src/lib/__tests__/night.test.ts`, `node scripts/run-tests.js src/store` → PASS. `npx tsc --noEmit` 통과.

---

### Task 2: 저장 v4, 그 밤 예외 동작, 계산 연결, 쉬는 날 기본 화면

**Files:**
- Modify: `src/store/types.ts`, `src/store/migrate.ts`, `src/store/defaults.ts`, `src/store/actions.ts`, `src/store/routineActions.ts`, `src/store/useAppStore.ts`
- Modify: `src/hooks/useSleepResult.ts`, `src/hooks/useMainScreen.ts`, `src/features/alarm/useWakeAlarm.ts`, `src/features/reminder/useBedtimeReminder.ts`
- Modify: `src/app/index.tsx`, `src/app/sleep.tsx`, `src/app/depart-time.tsx`, `src/features/onboarding/Steps.tsx`
- Test: `src/store/__tests__/migrate.test.ts`, `actions.test.ts`, `routineActions.test.ts`, `src/features/main/__tests__/MainScreen.test.tsx`, `src/features/sleep/__tests__/SleepScreen.test.tsx`, 그 밖에 `lastInput.departTime`을 쓰던 테스트 fixture 전부

**Interfaces:**
- Consumes: Task 1의 `resolveNight`, `dayPlan`, `toDateKey`, `NightPlan`, `NightOverride`, `WeekSchedule`, `Weekday`.
- Produces (types): `LastInput = { targetSleepMin: number; nightOverride?: NightOverride }` (`departTime`·`wakeTime` 삭제), `PersistedState.schemaVersion: 4`.
- Produces (migrate): `STORE_VERSION = 4`; `migrateState(persisted: any, fromVersion: number, now: Date = new Date()): PersistedState`; `useAppStore`의 persist `migrate`는 `migrateState(p, v, new Date())`.
- Produces (actions.ts, 순수):
  ```ts
  setNightDepart(state, now: Date, departTime: HHmm): PersistedState
  setNightWake(state, now: Date, wakeTime: HHmm | null): PersistedState
  setNightRest(state, now: Date): PersistedState
  setNightWork(state, now: Date, presetId: string): PersistedState
  clearNightOverride(state): PersistedState
  setWeekday(state, weekday: Weekday, presetId: string | null): PersistedState
  selectPreset(state, presetId): PersistedState   // 이제 settings.activePresetId만 바꾼다 (편집 대상)
  ```
  - `setNightDepart`: 예외 날짜 = `toDateKey(resolveDepartAt(now, departTime).departAt)` (고른 시각이 지금보다 이르면 내일 — 기존 피커 의미 유지). `presetId` = 그 날짜 `dayPlan`이 work면 그 루틴, 아니면 지금 `resolveNight`가 work일 때 그 루틴, 둘 다 아니면 `activePresetId`. 같은 날짜의 기존 work 예외의 `wakeTime`은 유지.
  - 정리 규칙(모든 set* 공통): 결과 예외가 요일표와 똑같아지면(`kind:'work'`, `presetId` = 요일표 루틴, `departTime` 없음 또는 루틴 기본값과 같음, `wakeTime` 없음) 예외를 지운다.
  - `setNightWake`: 지금 `resolveNight`가 rest면 그대로 반환. 아니면 그 날짜의 work 예외(없으면 `{date, kind:'work', presetId}`)에 `wakeTime` 설정/삭제.
  - `setNightRest`: 지금 결과가 work일 때만 `{date: 결과 날짜, kind:'rest'}`.
  - `setNightWork`: 지금 결과가 rest일 때만 `{date: 결과 날짜, kind:'work', presetId}` (정리 규칙으로 요일표와 같으면 예외 삭제 = 되돌리기).
- Produces (routineActions): `deletePreset`은 지운 루틴의 요일을 남은 첫 루틴(`renumber` 뒤 `presets[0]`)으로 옮기고, `nightOverride`가 그 루틴을 가리키면 지우며, `lastInput.departTime`을 더 이상 쓰지 않는다. `createPreset`/`duplicatePreset`은 요일표를 건드리지 않는다.
- Produces (store API, `useAppStore`): `setNightDepart(departTime)`, `setNightWake(wakeTime | null)`, `setNightRest()`, `setNightWork(presetId)`, `clearNightOverride()`, `setWeekday(weekday, presetId | null)` — 래퍼가 `new Date()`를 넘긴다. 기존 `setDepartTime`·`setWakeTime`은 삭제.
- Produces (hook): `useSleepResult(): { now; night: NightPlan; result: CalcResult | null; preset: Preset | null; settings; lastInput }` — work면 `night.presetId`의 루틴, `night.departAt`, `night.wakeTime`(→ `resolveWakeAt`, 범위 밖이면 자동)으로 `computeSleep`. rest면 `result`·`preset`은 `null`. `useMainScreen`은 `vm: MainViewModel | null`.
- Produces: `useWakeAlarm(result: CalcResult | null, now, prepTotalMin: number, opts?)` — `null`이면 `kind:'none'`이고 `set`은 아무것도 안 함. `useBedtimePlan`은 `result`가 `null`이면 `null`.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `migrate.test.ts` (v3 → v4):
    - 루틴 A(기본 `'09:00'`, 활성)·B(기본 `'10:00'`), `lastInput.departTime:'08:30'` → A 기본 `'08:30'`, B `'10:00'` 그대로, `weekSchedule`이 `['a'×7]`, `lastInput`에 `departTime`·`wakeTime` 키 없음, `schemaVersion` 4.
    - `lastInput.departTime`이 A 기본과 같으면 A 그대로.
    - `wakeTime:'07:00'`, now = 목 22:00, A 출발 `'08:30'` → `nightOverride = {date:'2026-12-04', kind:'work', presetId:'a', wakeTime:'07:00'}`.
    - `wakeTime:'09:00'`(출발 뒤라 무효) → `nightOverride` 없음.
    - 이전 결과로 `resolveNight`·`computeSleep` 한 값(일어날 시각)이 이전 전 v3 방식 계산과 같다 (Review Focus 1).
  - `actions.test.ts`: 위 각 동작 + 정리 규칙. 예: 목 23:00 `setNightRest` → 금 rest 예외; 이어서(토 rest가 아닌 금 결과가 rest인 상태에서) `setNightWork(now,'p')` → 예외 삭제. 목 23:00 `setNightDepart('06:30')` → `{date:'2026-12-04', work, presetId:'p', departTime:'06:30'}`; 다시 `setNightDepart('07:30')`(루틴 기본값) → 예외 삭제. 금 02:00 `setNightDepart('01:00')` → date `'2026-12-05'`. 쉬는 날 결과에서 `setNightWake` → 상태 그대로. `setWeekday(6,'p')`, `setWeekday(1,null)`. `selectPreset`이 `weekSchedule`·`nightOverride`를 바꾸지 않음.
  - `routineActions.test.ts`: B(토·일 소유) 삭제 → 토·일이 남은 첫 루틴 id, B를 가리키던 `nightOverride` 삭제 (Review Focus 3). 새 루틴·복제본은 요일 없음.
  - `MainScreen.test.tsx`: 토 10:00, 토·일 쉬는 날 → `오늘은 쉬는 날이에요`, `알람 없이 푹 자요`, `잘게요`가 보이고 `testID` `depart`, `hero`, `alarm`, `wake-row`가 없음. 토 13:00 → `내일은 쉬는 날이에요`. 잠자리 알림 스위치 줄은 그대로 보임. 출근 날 출발 줄을 바꾸면 `setNightDepart`가 불림(기존 테스트를 새 API로).
  - `SleepScreen.test.tsx`: 쉬는 날 결과에서 기상 시각/알람 줄이 없고 소리 상한(`alarmAt`)이 `null`.
- [ ] **Step 2: 실패 확인** — `node scripts/run-tests.js src/store` 및 두 화면 테스트 → FAIL.
- [ ] **Step 3: 구현**
  - 메인 쉬는 날 화면: 헤더, `Dino mood="awake"`, 제목(`오늘은`/`내일은` = `night.date === toDateKey(now)`), 부제 `알람 없이 푹 자요`, 잠자리 알림 스위치 카드, 하단 `잘게요`만. 그 밤 예외 버튼·알람 안내는 Task 3.
  - `index.tsx`의 출발 피커는 `night.departTime`으로 열고 `setNightDepart`, 기상 피커·`자동으로`는 `setNightWake`.
  - `depart-time.tsx`: `presetId` 없으면 초기값 `night.kind==='work' ? night.departTime : activePreset.defaultDepartTime`, 저장은 `setNightDepart`; 기상 모드 저장은 `setNightWake`; 기상 모드인데 `result`가 `null`이면 마운트 때 `router.back()`.
  - `Steps.tsx`(온보딩 1장): 값은 활성 루틴 `defaultDepartTime`, 저장은 `setPresetDepartTime(activePresetId, v)`.
  - `sleep.tsx`: `result`가 `null`이면 기상/알람 줄을 그리지 않고 `alarmAt: null`.
- [ ] **Step 4: 통과 확인** — `node scripts/run-tests.js` 전체 PASS, `npx tsc --noEmit`, `npx expo lint` 통과.

---

### Task 3: 메인 그 밤 바꾸기 버튼과 쉬는 날 알람 안내

**Files:**
- Modify: `src/app/index.tsx`, `src/app/_layout.tsx`, `src/lib/alarmState.ts`, `src/store/actions.ts`, `src/store/useAppStore.ts`
- Create: `src/app/night-routine.tsx` (그 밤 루틴 고르기 시트)
- Test: `src/lib/__tests__/alarmState.test.ts`, `src/store/__tests__/actions.test.ts`, `src/features/main/__tests__/MainScreen.test.tsx`

**Interfaces:**
- Consumes: Task 2의 `useSleepResult().night`, store `setNightRest/setNightWork/clearNightOverride`, `toDateKey`, `canCancelAlarm(method)`, `cancelWakeAlarm(log)`, store `cancelAlarmLog(id)`.
- Produces: `resetNightDepart(state, now): PersistedState` (그 밤 예외에서 `departTime`만 지우고 정리 규칙 적용) + store `resetNightDepart()`.
- Produces: `restAlarmLog(logs: AlarmLogInput[], now: Date, restDate: string): AlarmLogInput | null` — `createdAt` 최신 기록이 `cancelledAt` 없고 `now < wakeAt < restDate 12:00`이면 그 기록 (스펙 결정 8, `getAlarmState` 쓰지 않음).

- [ ] **Step 1: 실패하는 테스트 작성**
  - `alarmState.test.ts`: `restAlarmLog` — 토 07:00 알람(목에 맞춤, 취소 안 됨), now 금 23:00, restDate `'2026-12-05'` → 그 기록; 취소됨 → null; 토 13:00 알람 → null; 최신이 아닌 기록만 해당 → null.
  - `actions.test.ts`: `resetNightDepart` — `{work, p, departTime:'06:30'}` → 예외 삭제; `{work, p, departTime:'06:30', wakeTime:'05:30'}` → `wakeTime`만 남음.
  - `MainScreen.test.tsx`:
    - 출근 날 밤(목 23:00): `내일은 쉬어요`(testID `night-rest`) 누르면 `내일은 쉬는 날이에요`로 바뀌고 `원래대로 나가요`(testID `night-undo`)가 보임 → 누르면 출근 화면으로.
    - 새벽(금 02:00): 버튼 글자가 `오늘은 쉬어요`.
    - 쉬는 날(토 13:00), 루틴 1개: `내일은 나가요`(testID `night-work`) → 바로 출근 화면(그 루틴). 루틴 2개: `router.push('/night-routine')`가 불림.
    - 출발 시간을 그 밤만 바꾼 상태: `오늘 밤만 바뀌어요`와 `루틴 시간으로 돌리기`(testID `night-depart-reset`)가 보이고, 누르면 사라짐.
    - 쉬는 날 + 남은 알람(iOS AlarmKit 기록): `맞춰 둔 오전 7:00 알람이 있어요`와 `알람 끄기`; Android 시계 기록: `시계 앱에 오전 7:00 알람이 남아 있어요. 쉬는 날이면 시계 앱에서 꺼 주세요.`이고 끄기 버튼 없음 (Review Focus 4).
- [ ] **Step 2: 실패 확인** — 세 테스트 파일 FAIL.
- [ ] **Step 3: 구현**
  - 출근 날 하단: `잘게요` 아래 글자 버튼 `내일은 쉬어요`/`오늘은 쉬어요` (`late`여도 보임).
  - 쉬는 날 화면: `내일은 나가요`/`오늘은 나가요`(주 버튼) — 루틴 1개면 `setNightWork(id)`, 여럿이면 `/night-routine`. `night.source==='override'`면 `원래대로 나가요` → `clearNightOverride()`.
  - 그 밤 예외로 출근인 밤(`night.source==='override'` + work + 요일표가 쉬는 날)에는 출발 줄 아래 캡션 `오늘 밤만 '{루틴 이름}' 루틴으로 계산해요` + `원래대로 쉬기` → `clearNightOverride()`.
  - 예외에 `departTime`이 있으면 출발 줄 아래 `오늘 밤만 바뀌어요` + `루틴 시간으로 돌리기` → `resetNightDepart()`.
  - `night-routine.tsx`: `presets` 시트와 같은 표시 방식(`_layout.tsx`에 `{ ...sheet, sheetAllowedDetents: PRESETS_DETENTS }`로 등록), 제목 `어떤 루틴으로 나가요?`, 줄마다 이름 + `{시각} 출발`, 누르면 `setNightWork(id)` 후 `router.back()`. 복제·삭제 없음.
  - 쉬는 날 알람 안내: `restAlarmLog(...)`가 있으면 표시, `canCancelAlarm(log.method)`면 `알람 끄기` → `cancelWakeAlarm(log)` 성공 시 `cancelAlarmLog(log.id)` (`useWakeAlarm.cancel`과 같은 순서).
- [ ] **Step 4: 통과 확인** — `node scripts/run-tests.js` 전체, tsc, lint.

---

### Task 4: 잠자리 알림 — 쉬는 날 안내와 누르면 잠들기 모드

**Files:**
- Modify: `src/lib/reminderPlan.ts`, `src/features/reminder/scheduler.ts`, `src/features/reminder/useReminderSwitch.ts`, `src/app/_layout.tsx`, `jest/expo-notifications.js`(필요한 함수 목 추가)
- Create: `src/features/reminder/bedtimeTap.ts`, `src/features/reminder/useBedtimeTap.ts`
- Test: `src/lib/__tests__/reminderPlan.test.ts`, `src/features/reminder/__tests__/scheduler.test.tsx`, `src/features/reminder/__tests__/bedtimeTap.test.ts`, 메인 스위치 테스트(`MainScreen.test.tsx`)

**Interfaces:**
- Consumes: Task 2의 `useSleepResult().night`, `BEDTIME_ID`, `useStoreHydrated`.
- Produces: `ReminderPlan`에 `wakeAt: Date` 추가. `syncBedtimeReminder`는 `content.data = { url: '/sleep', wakeAt: plan.wakeAt.toISOString() }`.
- Produces: `bedtimeTapTarget(input: { identifier: string; actionIdentifier: string; data: unknown; now: Date; onboardingDone: boolean; pathname: string }): '/sleep' | null` — `identifier === BEDTIME_ID`, `actionIdentifier === DEFAULT_ACTION_IDENTIFIER`, `data.url === '/sleep'`, `data.wakeAt`이 유효한 ISO이고 `now < wakeAt`, `onboardingDone`, `pathname !== '/sleep'`일 때만 `'/sleep'`.
- Produces: `useBedtimeTap(): void` — `_layout.tsx` 최상단에서 한 번. 실행 중 탭은 `addNotificationResponseReceivedListener`, 꺼진 상태에서 연 경우는 저장소 불러오기(`useStoreHydrated`)가 끝난 뒤 마지막 응답 조회 1회 — v58 문서에서 권하는 함수(`getLastNotificationResponseAsync` / `clearLastNotificationResponseAsync`, 동기판은 deprecated 표시)를 문서로 확인해 쓴다. 이동은 `router.push('/sleep')`, 처리 뒤 마지막 응답을 지운다.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `bedtimeTap.test.ts`: 정상(기상 전) → `'/sleep'`; `now >= wakeAt`(다음 날 아침) → null; `data` 없음(1.0 알림) → null; 다른 identifier → null; 액션 버튼 → null; `onboardingDone:false` → null; `pathname:'/sleep'` → null (Review Focus 5).
  - `reminderPlan.test.ts`: 계획에 `wakeAt`이 결과의 기상 시각과 같음.
  - `scheduler.test.tsx`: 예약 `content.data`가 `{ url: '/sleep', wakeAt: <ISO> }`.
  - `MainScreen.test.tsx`: 쉬는 날 밤 스위치를 켜면 토스트 `쉬는 날 밤엔 알림이 없어요. 다음 나가는 날부터 알려 드려요`; 출근 날 밤에 지난 경우는 기존 문구 그대로.
- [ ] **Step 2: 실패 확인**.
- [ ] **Step 3: 구현** — `useReminderSwitch`는 `useSleepResult().night.kind === 'rest'`면 위 쉬는 날 문구. 쉬는 날에는 계획이 `null`이라 기존 동기화가 예약을 지운다(추가 코드 없음).
- [ ] **Step 4: 통과 확인** — `node scripts/run-tests.js` 전체, tsc, lint.

---

### Task 5: 루틴 화면 요일 칩과 루틴 바꾸기 시트

**Files:**
- Create: `src/features/routine/WeekdayChips.tsx`, `src/lib/weekdays.ts`
- Modify: `src/app/routine.tsx`, `src/app/presets.tsx`
- Test: `src/lib/__tests__/weekdays.test.ts`, `src/features/routine/__tests__/RoutineScreen.test.tsx`, `src/features/presets/__tests__/PresetsSheet.test.tsx`

**Interfaces:**
- Consumes: store `weekSchedule`, `setWeekday`, `selectPreset`(편집 대상만), `presets`.
- Produces (`src/lib/weekdays.ts`):
  ```ts
  export const WEEKDAY_ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
  export const WEEKDAY_LABEL: Record<Weekday, string>; // 0:'일' … 6:'토'
  export function weekdaySummary(schedule: WeekSchedule, presetId: string): string;
  export function deleteMoveNote(state: Pick<PersistedState, 'presets' | 'settings'>, presetId: string): string | null;
  ```
  - `weekdaySummary`: 월요일 기준 순서에서 7개 → `매일`; 0개 → `요일 없음`; 3개 이상 연속 구간은 `월~금`; 나머지는 `·`로 잇기 (예: `토·일`, `월·수·금`, `월~수·토`).
  - `deleteMoveNote`: 지울 루틴에 요일이 있으면 `` `${summary}은 '${남은 첫 루틴 이름}' 루틴으로 옮겨져요` ``, 없으면 null.
- Produces: `WeekdayChips({ schedule, presetId, presets, onToggle(weekday: Weekday, on: boolean) })` — 7칩, 켜짐 = `schedule[d] === presetId`. 각 칩 `accessibilityRole="checkbox"`, `accessibilityState={{ checked }}`, 이름 `월요일` 등; 다른 루틴 소유면 힌트 `지금은 '{이름}' 루틴이에요. 누르면 이 루틴으로 옮겨요`.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `weekdays.test.ts`: `[null,'p','p','p','p','p',null]` → `월~금`; `['q',null,…,null,'q']` → `토·일`; 월·수·금 → `월·수·금`; 7개 → `매일`; 0개 → `요일 없음`; 월·화·수·토 → `월~수·토`. `deleteMoveNote` 문구.
  - `RoutineScreen.test.tsx`: 요일 줄이 보이고 월~금 칩 checked; 토 칩을 누르면 `setWeekday(6, presetId)`; 켜진 월 칩을 누르면 `setWeekday(1, null)`; 다른 루틴 소유 칩의 접근성 힌트.
  - `PresetsSheet.test.tsx`: 줄 요약이 `월~금 · 준비 1시간 5분 · 오전 8:30 출발` 형태; 줄을 누르면 `activePresetId`만 바뀌고 `weekSchedule` 그대로; 삭제 확인 메시지에 `deleteMoveNote` 문구 포함.
- [ ] **Step 2: 실패 확인**.
- [ ] **Step 3: 구현** — 루틴 화면 "평소 나가는 시간" 위에 `요일` 줄 + 칩. 같은 줄의 접근성 힌트를 `이 루틴의 요일에 이 시간으로 계산해요`로. 시트 삭제 확인 두 번째 인자(메시지)에 `deleteMoveNote` 결과를 기존 `지운 루틴은 되돌릴 수 없어요.` 앞에 붙인다.
- [ ] **Step 4: 통과 확인** — `node scripts/run-tests.js` 전체, tsc, lint.

---

### Task 6: 스토어 문구와 1.1 출시 노트

**Files:**
- Modify: `docs/google-play/listing.md`, `docs/app-store/listing.md`

- [ ] **Step 1:** 두 파일의 "자세한 설명/설명"의 `■ 나만의 아침 준비 루틴` 문단에 한 문장 추가: `루틴마다 요일을 정해 두면 그날에 맞는 루틴으로 저절로 계산하고, 루틴이 없는 요일은 쉬는 날로 알림 없이 푹 자게 해 드려요.` `■ 잠자리 알림` 문단에 `알림을 누르면 바로 잠들기 모드가 열려요.` 추가.
- [ ] **Step 2:** 두 파일의 "1.1.0 업데이트" 절 출시 노트(Play `<ko-KR>` 블록, App Store "이 버전의 새로운 기능")에 두 줄 추가: `- 루틴마다 요일을 정할 수 있어요. 루틴이 없는 요일은 쉬는 날이라 잠자리 알림이 오지 않아요. "내일은 쉬어요"로 공휴일도 챙겨요.`, `- 잠자리 알림을 누르면 바로 잠들기 모드가 열려요.` Play 출시 노트는 500자 이내인지 센다.
- [ ] **Step 3:** App Store 설명 4000자, Play 자세한 설명 4000자 이내인지 확인.
