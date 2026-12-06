# 1.2 수면 기록 + 위젯 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 아침 확인 카드로 쌓는 주간 수면 기록과, "지금 자면" 숫자를 보여 주는 iOS·Android 위젯을 더한다.

**Architecture:**
- 수면 기록은 순수 함수 `src/lib/sleepLog.ts`(후보·검사·주 요약)와 저장소 v5(`sleepLogs`, `sleepModeOpens`)로 만든다.
- 화면은 메인 맨 위 카드, 메인 기록 줄, `/sleep-log`(주간) · `/sleep-log-edit`(하루 고치기) 시트로 나눈다.
- 위젯은 `expo-widgets`를 `src/widgets/` 한 곳에 감싸서 쓴다. 앱이 순수 함수 `src/lib/widgetTimeline.ts`로 문구까지 다 만든 값을 넘기면 위젯은 그리기만 한다.

**Tech Stack:** Expo SDK 58, expo-router, zustand persist(AsyncStorage), date-fns, `@react-native-community/datetimepicker`, Jest(logic/ui 두 프로젝트). 2부에서 `expo-widgets`, `@expo/ui`를 새로 쓴다.

**Spec:** `docs/superpowers/specs/2026-12-06-sleep-log-and-widgets-design.md`

## Global Constraints

**작업 규칙**
- 테스트는 `node scripts/run-tests.js [경로]`로만 돌린다. TZ=Asia/Seoul 고정이고, `TZ_TESTS`는 다른 시간대에서 다시 돈다.
- 끝내기 전에 `npx tsc --noEmit`과 `npx expo lint`가 통과해야 한다.
- prettier 등 포매터를 돌리지 않는다. 커밋하지 않는다.
- 새 라이브러리는 Task 5의 `expo-widgets`, `@expo/ui`만 허용한다. 반드시 `npx expo install`로 설치한다.
- `ios/`, `android/` 폴더를 손으로 만들거나 고치지 않는다(CNG). 네이티브 설정은 `app.json`의 설정 플러그인으로만 한다.

**기록 규칙**
- 기록 날짜 키는 깬 날짜의 로컬 `yyyy-MM-dd`다(`toDateKey`). 저장할 때 한 번 정하고 다시 계산하지 않는다.
- 잠든 시각 후보: 잠들기 모드가 열린 시각들 중 키 D의 **D 전날 18:00 ≤ t < D 06:00** 범위에서 마지막 것. `sleepModeOpens`는 최근 5개만 남긴다.
- 깬 시각 후보: `alarmLogs` 중 `wakeAt`의 로컬 날짜가 D이고, `cancelledAt`이 없고, `wakeAt ≤ now`인 것. 그중 `createdAt`이 가장 늦은 것의 `wakeAt`.
- 검사
  - 깬 시각 > 잠든 시각
  - 잔 시간 60~960분(1~16시간)
  - 잠든 시각은 D 전날 12:00 ≤ t < D 12:00
  - 깬 시각은 D 날짜 안
- 기록은 최근 56일만 남긴다(D ≥ 오늘 − 55일).
- 아침 카드 조건: 04:00 ≤ 지금 < 12:00이고, 오늘 키의 기록(건너뛰기 포함)이 없을 때.
- 주는 월요일~일요일이다. 평균은 건너뛰기를 뺀 기록만으로 내고, 목표는 `settings.targetSleepMin`이다.
- 목표 비교: |평균 − 목표| ≤ 10분이면 "목표만큼".

**문구** (그대로 쓴다. `{clock}` = `formatClock(d, { use24h })`, `{dur}` = `formatDuration(min)`)

| 쓰는 곳 | 문구 |
|---|---|
| 카드 · 후보 둘 다 | 윗줄 `어젯밤`, 본문 `{clock} → {clock}`, `{dur} 잤어요`, 버튼 `맞아요` · `고치기` · `건너뛰기` |
| 카드 · 후보 모자람 | `어젯밤 몇 시에 자고 일어났어요?`, 버튼 `적기` · `건너뛰기` |
| 저장 토스트 | `기록했어요` |
| 고치기 시트 | 제목 `{M}월 {D}일 아침까지 잔 시간`, 줄 `잠든 시각` · `깬 시각`, 요약 `{dur} 잤어요`, 버튼 `저장하기`, 기록 있을 때 `기록 지우기` |
| 고치기 시트 오류 | `깬 시각이 잠든 시각보다 늦어야 해요` / `1시간에서 16시간 사이로 정해 주세요` |
| 메인 줄 | 기록 있음: 라벨 `이번 주 평균`, 값 `{dur}` / 기록 없음: 라벨 `이번 주 수면 기록` |
| 주간 시트 제목 | 이번 주: `이번 주 ({M}월 {d}일~{d}일)` / 다른 주: `{M}월 {d}일~{d}일`. 달이 바뀌면 `11월 30일~12월 6일` |
| 주간 시트 평균 | `평균 {dur} · 목표보다 {dur} 짧아요` / `평균 {dur} · 목표만큼 잤어요` / `평균 {dur} · 목표보다 {dur} 더 잤어요` / 기록 없음: `이 주에는 기록이 없어요` |
| 주간 시트 요일 줄 | 값 `{dur}` 또는 `기록 없음` |
| 주간 시트 이동 | `‹ 지난주`, `다음 주 ›` |
| 주간 시트 접근성 | `월요일, 7시간 40분 잤어요` / `목요일, 기록 없음` |
| 위젯 iOS 홈 | `지금 자면` / `{dur}` / `{clock} 기상` |
| 위젯 iOS 잠금 직사각형 | `지금 자면 {dur}` / `{clock} 기상` |
| 위젯 iOS 잠금 한 줄 | `지금 자면 {h}:{mm}` (예: `지금 자면 7:10`) |
| 위젯 Android | `{clock}까지 누워요` / `{clock} 기상` |
| 위젯 쉬는 날 | `내일은 쉬는 날이에요` / `푹 자요`, 한 줄 위젯 `내일은 쉬는 날` |
| 위젯 데이터 없음 | `앱을 열어 나가는 시간을 정해요` |
| 위젯 Android 지난 값 | `앱을 열어 오늘 밤을 확인해요` |

## Review Focus

1. **자정 넘어 잠든 밤**: 00:30에 잠들기 모드를 열고 07:55에 깬 경우, 키는 깬 날짜 하나이고 잠든 시각 후보로 잡혀야 한다. (Task 1)
2. **같은 날 알람을 여러 번 고친 경우**: 다시 맞춘 알람, 취소한 알람, 아직 안 지난 알람이 섞여 있으면 마지막으로 맞춘 유효 알람만 후보다. (Task 1)
3. **카드 경계 시각**: 03:59와 12:00에는 카드가 없고, 04:00과 11:59에는 있다. 건너뛰기를 저장하면 그날 다시 뜨지 않는다. (Task 3)
4. **주 경계와 시간대**: 일요일 기록은 그 주에, 월요일 기록은 다음 주에 들어간다. DST가 있는 시간대에서도 키와 요일이 맞는다. (Task 1 tz 테스트)
5. **위젯 숫자 = 앱 숫자**: 누울 시각이 지난 시각, 쉬는 날 정오 전후, 그 밤 예외가 있는 밤에도 시간표의 값이 그 시각의 `calcNightResult`와 같다. (Task 7)

---

## 1부: 수면 기록

### Task 1: 수면 기록 순수 함수

**Files:**
- Create: `src/lib/sleepLog.ts`
- Test: `src/lib/__tests__/sleepLog.test.ts`, `src/lib/__tests__/sleepLog.tz.test.ts`
- Modify: `scripts/run-tests.js` (`TZ_TESTS`에 `src/lib/__tests__/sleepLog.tz.test.ts` 추가)
- Modify: `src/store/types.ts` (타입만)

**Interfaces:**
- Produces (types.ts)
  ```ts
  export type SleepLogSource = 'confirmed' | 'edited' | 'manual';
  export type SleepLogEntry =
    | { date: string; sleptAt: string; wokeAt: string; source: SleepLogSource }
    | { date: string; skipped: true };
  ```
- Produces (sleepLog.ts)
  - `SLEEP_LOG_KEEP_DAYS = 56`, `SLEEP_OPEN_KEEP = 5`, `MIN_SLEEP_MIN = 60`, `MAX_SLEEP_MIN = 960`, `CARD_FROM_HOUR = 4`, `CARD_UNTIL_HOUR = 12`, `GOAL_TOLERANCE_MIN = 10`
  - `sleepCandidate(opens: string[], dateKey: string): Date | null`
  - `wakeCandidate(alarmLogs: AlarmLog[], dateKey: string, now: Date): Date | null`
  - `type EntryProblem = 'order' | 'range'`
  - `checkEntry(dateKey: string, sleptAt: Date, wokeAt: Date): EntryProblem | null`
    - 순서·시간 범위 문제는 `'order'`, 1~16시간 밖은 `'range'`
    - 잠든 시각·깬 시각이 날짜 범위를 벗어나면 `'order'`
  - `sleptMinutes(e: SleepLogEntry): number | null` (건너뛰기는 null)
  - `type MorningCard = { kind: 'confirm'; dateKey: string; sleptAt: Date; wokeAt: Date } | { kind: 'ask'; dateKey: string; sleptAt: Date | null; wokeAt: Date | null }`
  - `morningCard(now: Date, logs: SleepLogEntry[], opens: string[], alarmLogs: AlarmLog[]): MorningCard | null`
    - 후보 둘 다 있고 `checkEntry`를 통과하면 `confirm`, 아니면 `ask`
  - `weekStartKey(d: Date): string` (그 주 월요일 키)
  - `addWeeks(weekStart: string, n: number): string`
  - `type WeekDay = { dateKey: string; weekday: 0|1|2|3|4|5|6; minutes: number | null; future: boolean }`
  - `type WeekSummary = { weekStart: string; days: WeekDay[]; avgMin: number | null; goal: 'short' | 'met' | 'over' | null; diffMin: number }`
    - `days`는 월→일 7개
    - `diffMin`은 |평균 − 목표|
  - `weekSummary(logs: SleepLogEntry[], weekStart: string, targetMin: number, now: Date): WeekSummary`
  - `pruneLogs(logs: SleepLogEntry[], now: Date): SleepLogEntry[]`
  - `upsertLog(logs: SleepLogEntry[], entry: SleepLogEntry, now: Date): SleepLogEntry[]` (같은 date 교체 + prune, 날짜 내림차순)
  - `weekTitle(weekStart: string, now: Date): string`
  - `goalText(s: WeekSummary): string` (Global Constraints의 주간 시트 평균 문구)

- [ ] **Step 1: 실패하는 테스트 쓰기** — `sleepLog.test.ts`. 2026-11-30은 월요일, 12/4는 금요일, 12/6은 일요일이다.
  ```ts
  const d = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m); // 12월
  const n = (day: number, h: number, m = 0) => new Date(2026, 10, day, h, m); // 11월
  const iso = (x: Date) => x.toISOString();

  it('잠든 시각 후보: 전날 18:00 ~ 당일 06:00의 마지막 열림', () => {
    const opens = [iso(d(6, 0, 30)), iso(d(5, 23, 40)), iso(d(5, 17, 59)), iso(d(6, 10, 0))];
    expect(sleepCandidate(opens, '2026-12-06')).toEqual(d(6, 0, 30));
    expect(sleepCandidate([iso(d(5, 17, 59)), iso(d(6, 6, 0))], '2026-12-06')).toBeNull();
  });
  it('깬 시각 후보: 그날 지난 유효 알람 중 마지막으로 맞춘 것', () => {
    const logs = [
      { id: 'a', wakeAt: iso(d(6, 7, 30)), method: 'localNotification', createdAt: iso(d(5, 22, 0)) },
      { id: 'b', wakeAt: iso(d(6, 7, 55)), method: 'localNotification', createdAt: iso(d(5, 23, 0)) },
      { id: 'c', wakeAt: iso(d(6, 6, 0)), method: 'localNotification', createdAt: iso(d(5, 23, 30)), cancelledAt: iso(d(5, 23, 31)) },
    ] as AlarmLog[];
    expect(wakeCandidate(logs, '2026-12-06', d(6, 9, 0))).toEqual(d(6, 7, 55));
    expect(wakeCandidate(logs, '2026-12-06', d(6, 7, 40))).toEqual(d(6, 7, 30)); // 7:55는 아직 안 지남
    expect(wakeCandidate(logs, '2026-12-07', d(7, 9, 0))).toBeNull();
  });
  it('checkEntry', () => {
    expect(checkEntry('2026-12-06', d(5, 23, 40), d(6, 7, 55))).toBeNull();
    expect(checkEntry('2026-12-06', d(6, 7, 55), d(6, 7, 0))).toBe('order');
    expect(checkEntry('2026-12-06', d(6, 7, 0), d(6, 7, 30))).toBe('range');
    expect(checkEntry('2026-12-06', d(5, 11, 0), d(6, 7, 0))).toBe('order'); // 전날 12:00 이전
  });
  it('morningCard: 04:00~12:00, 기록 없을 때만', () => {
    const opens = [iso(d(5, 23, 40))];
    const alarms = [{ id: 'b', wakeAt: iso(d(6, 7, 55)), method: 'localNotification', createdAt: iso(d(5, 23, 0)) }] as AlarmLog[];
    expect(morningCard(d(6, 3, 59), [], opens, alarms)).toBeNull();
    expect(morningCard(d(6, 4, 0), [], opens, alarms)).toMatchObject({ kind: 'ask', sleptAt: d(5, 23, 40), wokeAt: null });
    expect(morningCard(d(6, 8, 0), [], opens, alarms)).toEqual({ kind: 'confirm', dateKey: '2026-12-06', sleptAt: d(5, 23, 40), wokeAt: d(6, 7, 55) });
    expect(morningCard(d(6, 12, 0), [], opens, alarms)).toBeNull();
    expect(morningCard(d(6, 8, 0), [{ date: '2026-12-06', skipped: true }], opens, alarms)).toBeNull();
  });
  it('weekSummary: 월~일, 건너뛰기 제외 평균, 목표 비교', () => {
    const logs: SleepLogEntry[] = [
      { date: '2026-11-30', sleptAt: iso(n(29, 23, 0)), wokeAt: iso(n(30, 6, 40)), source: 'confirmed' }, // 월 460
      { date: '2026-12-02', sleptAt: iso(d(1, 23, 50)), wokeAt: iso(d(2, 6, 0)), source: 'edited' },     // 수 370
      { date: '2026-12-03', skipped: true },
      { date: '2026-12-07', sleptAt: iso(d(6, 23, 0)), wokeAt: iso(d(7, 7, 0)), source: 'manual' },      // 다음 주 월
    ];
    const s = weekSummary(logs, weekStartKey(d(6, 9, 0)), 450, d(4, 9, 0));
    expect(s.weekStart).toBe('2026-11-30');
    expect(s.days.map((x) => x.minutes)).toEqual([460, null, 370, null, null, null, null]);
    expect(s.days.map((x) => x.future)).toEqual([false, false, false, false, false, true, true]); // 오늘(금)은 미래 아님
    expect(s.avgMin).toBe(415);
    expect(goalText(s)).toBe('평균 6시간 55분 · 목표보다 35분 짧아요');
    expect(weekTitle('2026-11-30', d(4, 9, 0))).toBe('이번 주 (11월 30일~12월 6일)');
    expect(weekTitle('2026-11-23', d(4, 9, 0))).toBe('11월 23일~29일');
  });
  it('목표만큼(±10분), 기록 없음', () => { /* 455분 → '평균 7시간 35분 · 목표만큼 잤어요', 빈 주 → '이 주에는 기록이 없어요' */ });
  it('pruneLogs/upsertLog: 56일, 같은 날짜 교체, 내림차순', () => { /* d(6) 기준 '2026-10-12'(55일 전)은 남고 '2026-10-11'은 지워짐 */ });
  ```
  - `sleepLog.tz.test.ts`: 위 키·주 경계 케이스 중 셋(자정 넘김 후보, 일요일/월요일 경계, `weekStartKey`)을 `new Date(y, m, d, h)` 로컬 생성으로 다시 쓴다. DST 시간대에서도 통과해야 한다.
- [ ] **Step 2:** `node scripts/run-tests.js src/lib/__tests__/sleepLog` → FAIL(모듈 없음)
- [ ] **Step 3: 구현** — `date-fns`의 `startOfWeek(d, { weekStartsOn: 1 })`, `addDays`, `differenceInMinutes`를 쓴다. 키→Date는 `new Date(y, m-1, d)` 로컬 생성이다.
- [ ] **Step 4:** `node scripts/run-tests.js` 전체 PASS (tz 재검증 포함), `npx tsc --noEmit`

### Task 2: 저장소 v5와 잠들기 모드 열림 기록

**Files:**
- Modify: `src/store/types.ts`, `src/store/defaults.ts`, `src/store/migrate.ts`, `src/store/actions.ts`, `src/store/useAppStore.ts`, `src/app/sleep.tsx`
- Create: `src/store/sleepLogActions.ts`
- Test: `src/store/__tests__/migrate.test.ts`, `src/store/__tests__/sleepLogActions.test.ts`, `src/features/sleep/__tests__/SleepScreen.test.tsx`

**Interfaces:**
- Consumes: Task 1의 `SleepLogEntry`, `upsertLog`, `SLEEP_OPEN_KEEP`
- Produces
  - `PersistedState`: `schemaVersion: 5`, `sleepLogs: SleepLogEntry[]`, `sleepModeOpens: string[]` (최근 것이 앞)
  - `STORE_VERSION = 5`
  - 스토어 액션: `recordSleepModeOpen(): void`, `saveSleepLog(date: string, sleptAt: Date, wokeAt: Date, source: SleepLogSource): void`, `skipSleepLog(date: string): void`, `deleteSleepLog(date: string): void`
  - `partialize`에 두 필드 추가

- [ ] **Step 1: 실패하는 테스트**
  - `migrate.test.ts`: v4 상태 → `migrateState(v4, 4)` 결과가 `sleepLogs: []`, `sleepModeOpens: []`, `schemaVersion: 5`이고, 나머지 필드는 그대로(`toEqual`로 비교). v1→v5 체인도 한 줄 추가한다.
  - `sleepLogActions.test.ts`
    - `recordSleepModeOpen`을 7번 하면 5개만 남고 최신이 앞이다.
    - `saveSleepLog` 같은 날짜 두 번 → 하나, 나중 값.
    - `skipSleepLog` → `{date, skipped: true}`.
    - `deleteSleepLog` → 사라짐.
  - `SleepScreen.test.tsx`: 화면을 그리면 `sleepModeOpens[0]`이 지금 시각 ISO다. 다시 그리지 않은 같은 마운트에서는 한 번만 기록한다.
- [ ] **Step 2:** 해당 테스트 FAIL 확인
- [ ] **Step 3: 구현**
  - 순수 함수는 `sleepLogActions.ts`(`(state, ...) => state` 형태, 기존 `routineActions.ts`와 같은 모양)에 둔다. 스토어에서는 `new Date()`를 넣어 부른다.
  - `sleep.tsx`는 마운트할 때 `useEffect(..., [])`로 `recordSleepModeOpen()`을 한 번 부른다.
- [ ] **Step 4:** 전체 테스트·tsc·lint PASS

### Task 3: 아침 확인 카드와 하루 고치기 시트

**Files:**
- Create: `src/features/sleepLog/MorningCard.tsx`, `src/app/sleep-log-edit.tsx`
- Modify: `src/features/main/WorkDayMain.tsx`, `src/features/main/RestDayMain.tsx` (각각 `MainHeader` 바로 아래, 나가는 시간 줄 위에 `<MorningCard />`), `src/app/_layout.tsx` (`sleep-log-edit`를 sheet `fitToContents`로 등록)
- Test: `src/features/sleepLog/__tests__/MorningCard.test.tsx`, `src/features/sleepLog/__tests__/SleepLogEdit.test.tsx`

**Interfaces:**
- Consumes: Task 1 `morningCard`, `checkEntry`, `sleptMinutes`; Task 2 액션들; `useNow`, `useToast`, `formatClock`, `formatDuration`
- Produces
  - 라우트 `/sleep-log-edit?date=yyyy-MM-dd&slept=ISO&woke=ISO&source=edited|manual`. `slept`·`woke`는 미리 채울 값이고 없어도 된다.
  - 테스트 ID: `morning-card`, `morning-confirm`, `morning-edit`, `morning-skip`, `log-edit-slept`, `log-edit-woke`, `log-edit-save`, `log-edit-delete`

- [ ] **Step 1: 실패하는 테스트**
  - `MorningCard.test.tsx` (메인 화면을 그려서 확인)
    - 12/6 08:00, 후보 둘 다 → `오후 11:40 → 오전 7:55`, `8시간 15분 잤어요`가 보인다.
    - `맞아요`를 누르면 `source: 'confirmed'`로 저장되고, 토스트 `기록했어요`가 뜨고, 카드가 사라진다.
    - `고치기` → `router.push`가 `{ pathname: '/sleep-log-edit', params: { date: '2026-12-06', slept, woke, source: 'edited' } }`로 불린다.
    - `건너뛰기` → 건너뛰기가 저장되고 카드가 사라진다.
    - 후보가 없으면 `어젯밤 몇 시에 자고 일어났어요?`가 보이고, `적기` → `source: 'manual'`로 push된다.
    - 03:59 / 12:00에는 카드가 없다.
    - 쉬는 날 화면(토요일 쉼, 12/5 08:00)에도 카드가 보인다.
  - `SleepLogEdit.test.tsx`
    - 제목 `12월 6일 아침까지 잔 시간`이 보인다.
    - 미리 채운 값이면 `8시간 15분 잤어요`가 보인다.
    - 깬 시각을 잠든 시각보다 앞으로 바꾸면 `깬 시각이 잠든 시각보다 늦어야 해요`가 뜨고 `저장하기`가 막힌다(disabled).
    - 30분짜리면 `1시간에서 16시간 사이로 정해 주세요`가 뜬다.
    - `저장하기` → 저장, `router.back`, 토스트 `기록했어요`.
    - 이미 기록이 있는 날짜면 `기록 지우기`가 보이고, 누르면 지워진다.
- [ ] **Step 2:** FAIL 확인
- [ ] **Step 3: 구현**
  - 카드는 기존 `useCardStyle`과 `Button` 컴포넌트를 쓴다.
  - 시트의 시각 고르기는 `depart-time.tsx`와 `openDepartPicker.ts`의 플랫폼 처리를 따른다. iOS는 시트 안 휠, Android는 `DateTimePickerAndroid.open`. 분 단위는 `MINUTE_STEP`이다.
  - 고른 시:분은 날짜 키 기준으로 날짜를 붙인다.
    - 잠든 시각: 12:00 이후 시각이면 전날, 아니면 당일
    - 깬 시각: 당일
- [ ] **Step 4:** 전체 테스트·tsc·lint PASS

### Task 4: 메인 기록 줄과 주간 시트

**Files:**
- Create: `src/features/sleepLog/WeekRow.tsx`, `src/app/sleep-log.tsx`
- Modify: `WorkDayMain.tsx` / `RestDayMain.tsx` (`<ReminderCard>` 바로 위에 `<WeekRow />`), `_layout.tsx` (`sleep-log`를 `PRESETS_DETENTS` 시트로 등록)
- Test: `src/features/sleepLog/__tests__/WeekRow.test.tsx`, `src/features/sleepLog/__tests__/SleepLogSheet.test.tsx`

**Interfaces:**
- Consumes: Task 1 `weekSummary`, `weekStartKey`, `addWeeks`, `weekTitle`, `goalText`, `SLEEP_LOG_KEEP_DAYS`; Task 3 라우트 `/sleep-log-edit`
- Produces: 테스트 ID `week-row`, `week-prev`, `week-next`, `week-day-{0..6}`(월=0 순서)

- [ ] **Step 1: 실패하는 테스트**
  - `WeekRow.test.tsx`
    - 기록 없음 → 라벨 `이번 주 수면 기록`
    - 기록 460·370 → `이번 주 평균`, 값 `6시간 55분`
    - 누르면 `router.push('/sleep-log')`
  - `SleepLogSheet.test.tsx` (지금 12/4 금 09:00, 기록은 Task 1 weekSummary 테스트와 같은 것)
    - 제목 `이번 주 (11월 30일~12월 6일)`, 평균 문구 `평균 6시간 55분 · 목표보다 35분 짧아요`
    - `week-day-0` 접근성 라벨 `월요일, 7시간 40분 잤어요`, `week-day-1` `화요일, 기록 없음`
    - 미래 줄(`week-day-5`~`6`)은 눌러도 아무것도 안 열린다(disabled).
    - 과거 줄을 누르면 `/sleep-log-edit`가 그날 `date`로 열린다. 기록이 있으면 `slept`·`woke`·`source: 'edited'`, 없으면 `source: 'manual'`.
    - 이번 주에는 `week-next`가 없거나 disabled다.
    - `week-prev`를 8번 누르면 9번째는 disabled다(8주 전까지만).
    - 빈 주는 `이 주에는 기록이 없어요`.
- [ ] **Step 2:** FAIL 확인
- [ ] **Step 3: 구현**
  - 막대는 `View` 너비 비율로 그린다. 기준은 960분(16시간)이 아니라 `max(목표 + 120, 최대 기록)`이다.
  - 목표 위치에 점선 세로줄을 둔다(`borderStyle: 'dashed'`).
  - 색은 `getSleepTone(min, target, false)` → `toneColor`. 기록 없는 날은 막대 없이 `기록 없음`.
  - `WeekRow`는 `ListRow`(`label`, `value`, `onPress`)로 만든다.
- [ ] **Step 4:** 전체 테스트·tsc·lint PASS

## 2부: 위젯

### Task 5: 위젯 시험 (스파이크)

**Files:**
- Modify: `package.json`, `package-lock.json` (`npx expo install expo-widgets @expo/ui`), `app.json` (`expo-widgets` 플러그인)
- Create: `src/widgets/SleepNowWidget.tsx` (고정 문구 `지금 자면` 하나), `src/widgets/index.ts`, `jest/expo-widgets.js` (목), `jest.config.js` moduleNameMapper

**Interfaces:**
- Produces: `src/widgets/index.ts`가 라이브러리를 감싼 두 함수
  - `pushTimeline(entries: { date: Date; props: WidgetProps }[]): void` — iOS만, 다른 플랫폼은 아무것도 안 함
  - `pushSnapshot(props: WidgetProps): void` — Android만
  - `WidgetProps`는 문자열 필드만 있는 평면 객체다(Task 7에서 정의, 여기서는 `{ line1: string }`로 시작).
  - 웹과 Jest에서는 라이브러리를 부르지 않는다.

- [ ] **Step 1:** https://docs.expo.dev/versions/v58.0.0/sdk/widgets/ 를 읽고, 다음 네 가지의 정확한 이름과 시그니처를 report에 적는다.
  - `createWidget`
  - timeline / snapshot 갱신 함수
  - `'widget'` 지시어 규칙
  - 설정 플러그인 키
- [ ] **Step 2:** `npx expo install expo-widgets @expo/ui`
- [ ] **Step 3:** `app.json` plugins에 `expo-widgets`를 추가한다.
  - `enableAndroid: true`
  - widgets `[{ name: 'SleepNow', displayName: '지금 자면', description: '지금 자면 몇 시간 잘 수 있는지 보여 줘요', ios: { supportedFamilies: ['systemSmall', 'accessoryRectangular', 'accessoryInline'] } }]`
  - Android 설정 키는 문서대로 한다.
- [ ] **Step 4:** `npx expo prebuild --clean --no-install`이 iOS·Android 둘 다 오류 없이 끝나는지 확인한다. 그다음 생성된 `ios/`, `android/`를 지운다(git에서 무시되는 폴더).
- [ ] **Step 5:** `npx expo-doctor`, 전체 테스트, tsc, lint PASS
- [ ] **Step 6 (컨트롤러):** 사용자에게 EAS 개발 빌드(`npx eas-cli@latest build --profile development --platform all`)를 돌려도 되는지 묻고, 실기기에서 고정 문구 위젯이 뜨는지 확인한다.
  - 안 되면 스펙의 "출시 묶음" 규칙대로 2부 범위를 사용자와 다시 정하고, Task 6~7을 멈춘다.

### Task 6: 위젯 시간표 순수 함수

**Files:**
- Create: `src/lib/widgetTimeline.ts`
- Test: `src/lib/__tests__/widgetTimeline.test.ts`

**Interfaces:**
- Consumes: `resolveNight`, `toDateKey`, `calcNightResult`. 이 함수는 지금 `src/hooks/useSleepResult.ts`에 있는데, `src/lib/nightResult.ts`로 옮겨 hook과 위젯이 같이 쓴다. hook 파일은 그 함수를 다시 내보낸다, `getSleepTone`, `toneColor`, `formatClock`, `formatDuration`
- Produces
  ```ts
  export type WidgetTone = 'good' | 'warn' | 'danger' | 'rest' | 'none';
  export interface WidgetProps { kind: 'work' | 'rest' | 'none'; tone: WidgetTone; title: string; big: string; sub: string; rect1: string; rect2: string; inline: string; bed: string; wake: string; nightDate: string }
  export const WIDGET_STEP_MIN = 5;
  export function widgetPropsAt(at: Date, state: Pick<PersistedState, 'presets' | 'settings' | 'lastInput'>): WidgetProps;
  export function buildWidgetTimeline(now: Date, state: …): { date: Date; props: WidgetProps }[];
  export function androidSnapshot(now: Date, state: …): WidgetProps;
  ```
  - work일 때 필드
    - `title` `지금 자면`, `big` `{dur}`, `sub` `{clock} 기상`
    - `rect1` `지금 자면 {dur}`, `rect2` `{clock} 기상`
    - `inline` `지금 자면 {h}:{mm}`
    - `bed` `{clock}까지 누워요`, `wake` `{clock} 기상`
  - rest일 때 필드
    - `big` `내일은 쉬는 날이에요`, `sub` `푹 자요`, `inline` `내일은 쉬는 날`
    - `bed`·`wake`에도 같은 두 문장
  - 온보딩 전(`settings.onboardingDone === false`)이면 모든 문자열 필드가 `앱을 열어 나가는 시간을 정해요`, `kind: 'none'`.

- [ ] **Step 1: 실패하는 테스트**
  - 12/3 목 22:00, 출발 09:00, 준비 65분, 목표 450, 잠드는 데 15분인 기본 상태
    - `widgetPropsAt` 결과의 `big`이 그 시각 `calcNightResult(...).sleepNowMin`의 `formatDuration`과 같다.
    - `inline` `지금 자면 9:40`, `wake` `오전 7:55 기상`, `bed` `밤 12:10까지 누워요`
  - `buildWidgetTimeline(now)`
    - 첫 칸은 `now`를 5분 단위로 올린 시각이다.
    - 칸 간격은 5분이다.
    - 마지막 칸은 둘째 밤의 끝(work면 그 밤 `wakeAt`, rest면 그 날짜 12:00)을 넘지 않는다.
    - 금요일 밤 토요일 쉼: 토 12:00 이후 칸은 일요일 밤 기준이다.
  - Review Focus 5
    - 누울 시각이 지난 01:20 칸
    - 쉬는 날 11:55와 12:00 칸
    - 그 밤 예외(`nightOverride` 출발 08:00)가 있는 밤
    - 각각 `widgetPropsAt`이 같은 시각의 `calcNightResult`와 일치해야 한다.
  - `androidSnapshot`은 `nightDate`, `bed`, `wake`를 담는다.
  - 온보딩 전이면 `kind: 'none'`.
- [ ] **Step 2:** FAIL 확인
- [ ] **Step 3:** 구현. `calcNightResult`를 옮긴 뒤 기존 hook 테스트가 그대로 통과해야 한다.
- [ ] **Step 4:** 전체 테스트·tsc·lint PASS

### Task 7: 위젯 화면과 갱신

**Files:**
- Modify: `src/widgets/SleepNowWidget.tsx` (Task 5 고정 문구 → 실제 레이아웃), `src/widgets/index.ts` (`WidgetProps`를 Task 6 타입으로)
- Create: `src/widgets/useWidgetSync.ts`
- Modify: `src/app/_layout.tsx` (`useWidgetSync()` 호출)
- Test: `src/widgets/__tests__/useWidgetSync.test.tsx`

**Interfaces:**
- Consumes: Task 5 `pushTimeline`/`pushSnapshot`, Task 6 `buildWidgetTimeline`/`androidSnapshot`
- Produces: `useWidgetSync(): void`

- [ ] **Step 1: 실패하는 테스트** (`Platform.OS`를 바꿔 가며)
  - iOS
    - 하이드레이션 뒤 한 번 `pushTimeline`이 불린다.
    - 앱이 `active`로 돌아오면(AppState 이벤트) 다시 불린다.
    - `presets`·`settings.weekSchedule`·`lastInput.nightOverride`·`targetSleepMin`·`fallAsleepMin`·`use24h`가 바뀌면 1초 디바운스 뒤 한 번 불린다.
    - 관계없는 값(`sleepLogs`)이 바뀌면 불리지 않는다.
  - Android
    - 같은 조건에서 `pushSnapshot`이 불린다.
  - web
    - 아무것도 안 불린다.
- [ ] **Step 2:** FAIL 확인
- [ ] **Step 3: 구현**
  - 위젯 레이아웃은 Task 5 report의 API 메모와 `'widget'` 지시어 규칙(hook·import·바깥 상수 금지)을 따른다. `props`의 문자열만 그린다.
  - 모양
    - iOS `systemSmall`: `title` / `big`(굵게, tone 색) / `sub`
    - `accessoryRectangular`: `rect1` / `rect2`
    - `accessoryInline`: `inline`
    - Android: `bed` / `wake`. 다만 `nightDate`가 지금 기준 지난 밤이면 `앱을 열어 오늘 밤을 확인해요`를 보여 준다. 위젯 런타임에서 지금 날짜를 못 읽으면 그대로 두고 report에 적는다.
  - tone 색은 위젯 안 리터럴: good `#7FD1AE`, warn `#F2A65A`, danger `#EF6F6C`, rest·none `#9AA1BC` (`src/theme/tokens.ts` 어두운 테마 값)
  - 위젯을 누르면 앱이 열린다(라이브러리 기본 동작이면 그대로).
- [ ] **Step 4:** 전체 테스트·tsc·lint·`npx expo prebuild --clean --no-install` PASS(끝나면 생성 폴더 삭제)
- [ ] **Step 5 (컨트롤러):** 실기기 확인 목록에 추가
  - iOS 홈·잠금 두 종류가 앱과 같은 숫자인지
  - 5분마다 바뀌는지
  - 쉬는 날 문구
  - Android 누울·기상 시각

## 범위 밖

- 1.2 스토어 문구·출시 노트·스크린샷은 이 계획에 넣지 않는다. 구현이 끝난 뒤 따로 한다.
