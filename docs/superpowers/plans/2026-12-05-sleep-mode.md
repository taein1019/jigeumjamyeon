# 잠들기 모드 (공룡 숨쉬기 + 잠 소리) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 메인 화면의 **잘게요**로 들어가는 어두운 잠들기 화면을 만든다. 아기 공룡과 1분 숨쉬기를 하고, 잠 소리는 휴대폰을 잠가도 계속 나오다가 타이머 끝에 서서히 멈춘다.

**Architecture:**
- 숨쉬기 단계와 타이머 음량은 `src/lib/`의 순수 함수로 계산한다.
- 소리는 expo-audio를 감싼 얇은 모듈(`src/features/sleepSound/`)과 훅 하나가 맡는다.
- 화면은 새 경로 `src/app/sleep.tsx`다. 재생기, 타이머, 화면 켜 두기는 모두 이 화면에 묶여서 화면이 닫히면 같이 끝난다.
- 고른 소리와 타이머는 기존 zustand 저장소(`settings`)에 둔다.

**Tech Stack:** Expo SDK 58, Expo Router, React Native, Reanimated 4, zustand, expo-audio ~58.0.12, expo-keep-awake ~58.0.4, Jest(logic/ui 두 프로젝트), Python 3 + numpy(소리 다듬기)

**Spec:** `docs/superpowers/specs/2026-12-05-sleep-mode-design.md`

## Global Constraints
- 모든 화면 문구는 한국어, 기존 말투(해요체)를 따른다.
- 새 앱 라이브러리는 expo-audio, expo-keep-awake 두 개뿐이다. 이미 설치되어 있다. 그 밖의 설치는 사용자에게 먼저 묻는다. 개발 도구(ffmpeg 등)도 마찬가지다.
- 소리 파일 다운로드는 받기 전에 파일, 출처, 크기를 사용자에게 보여 주고 확인을 받는다.
- 정보를 밖으로 보내지 않는다. 네트워크 요청이 없어야 한다.
- 스타일 값은 테마 토큰만 쓴다. 컴포넌트에 hex 색이나 폰트 이름을 직접 쓰지 않는다 (`noHardcodedStyles` 테스트).
- `ios/`, `android/` 폴더는 만들거나 고치지 않는다. 설정은 app.json으로만 한다.
- 숨쉬기: 들이쉬기 4000ms, 내쉬기 6000ms, 6번.
- 타이머 선택지는 15·30·60분, 기본 30분이다. 마지막 60초 동안 음량을 0으로 줄인다. "끄지 않음"은 없다.
- 소리 4개
  - `rain` 빗소리 (기본값)
  - `waves` 파도
  - `crickets` 풀벌레
  - `brown` 잔잔한 소음
  - 끄기(`off`)도 선택지다.
- 각 작업이 끝나면 `npx expo lint`, `npx tsc --noEmit`, `node scripts/run-tests.js`(또는 해당 파일만 `node scripts/run-tests.js <path>`)를 통과해야 한다. `npx jest`를 직접 돌리지 않는다.
- 커밋은 사용자가 요청할 때만 한다. 작업자는 커밋하지 않는다. 각 작업 끝의 "커밋" 단계는 **변경 파일 목록을 보고하는 것**으로 대신한다.
- `npx prettier`를 돌리지 않는다. 프로젝트에 prettier 설정이 없어서 80칸으로 다시 줄바꿈된다. 들여쓰기는 손으로 맞춘다.

## Review Focus
1. **알람 시간에 소리가 아직 나는 경우.** 예를 들어 새벽 6시에 60분 타이머로 누웠다. 알람(iOS AlarmKit, Android 시계 앱)이 묻히지 않아야 한다. 자동 테스트로는 확인할 수 없으니 Task 8의 기기 확인 목록에 넣는다.
2. **휴대폰을 잠근 채 타이머가 끝나는 경우.** JS 타이머가 늦게 돌거나 멈춰도 소리는 끝 시각에 멈춰야 하고, 앱에 돌아왔을 때 끝 시각이 지났으면 바로 멈춰야 한다. 그래서 경과 시간은 늘 실제 시각(`Date.now()`)으로 계산한다. Task 4에 테스트가 있다.
3. **잠금 화면이나 알림에서 일시정지한 경우.** 세션 끝으로 처리한다. 타이머를 지우고, 컨트롤을 내리고, 화면에는 멈춤 상태로 보인다. Task 4에 테스트가 있다.
4. **숨쉬기 도중 앱을 나갔다 돌아오거나 화면을 닫는 경우.** 화면 켜 두기가 반드시 풀려야 한다. Task 6에 테스트가 있다.
5. **기존 사용자의 저장 데이터(v2).** 업데이트 후 새 설정이 비어서 깨지면 안 된다. 기본값(`rain`, 30)이 채워져야 한다. Task 1에 테스트가 있다.

---

### Task 1: 설정 저장 (소리·타이머) + expo-audio 설정 정리

**Files:**
- Modify: `src/store/types.ts`, `src/store/defaults.ts`, `src/store/migrate.ts`, `src/store/settingsActions.ts`, `src/store/useAppStore.ts`, `app.json`
- Test: `src/store/__tests__/migrate.test.ts`, `src/store/__tests__/settingsActions.test.ts`

**Interfaces:**
- Produces:
  - `export type SleepSoundId = 'rain' | 'waves' | 'crickets' | 'brown'`
  - `export type SleepSoundChoice = SleepSoundId | 'off'`
  - `export type SleepTimerMin = 15 | 30 | 60` (모두 types.ts)
  - `Settings.sleepSound: SleepSoundChoice`, `Settings.sleepTimerMin: SleepTimerMin`
  - `PersistedState.schemaVersion: 3`, `STORE_VERSION = 3`
  - `SLEEP_TIMER_OPTIONS: SleepTimerMin[] = [15, 30, 60]` (settingsActions.ts)
  - `setSleepSound(state, choice: SleepSoundChoice): PersistedState`
  - `setSleepTimer(state, minutes: SleepTimerMin): PersistedState` (목록에 없는 값이면 state 그대로)
  - 저장소 액션 `setSleepSound(choice)`, `setSleepTimer(minutes)`

- [ ] **Step 1: 실패하는 테스트 작성**
  - `migrate.test.ts`:
    - `it('v2 → v3: 잠 소리 기본값을 채운다')`: v2 데이터 → `settings.sleepSound === 'rain'`, `settings.sleepTimerMin === 30`, `schemaVersion === 3`. 다른 설정 값은 그대로.
    - v1 데이터도 v3까지 한 번에 올라가는지 확인한다.
  - `settingsActions.test.ts`:
    - `setSleepSound(s, 'off').settings.sleepSound === 'off'`
    - `setSleepTimer(s, 60).settings.sleepTimerMin === 60`
    - `setSleepTimer(s, 45 as any)`는 같은 객체를 돌려준다.
- [ ] **Step 2: 실행해서 실패 확인**: `node scripts/run-tests.js src/store` → 새 테스트 FAIL
- [ ] **Step 3: 구현**
  - `createDefaultState`에 `sleepSound: 'rain'`, `sleepTimerMin: 30`을 넣고 `schemaVersion: 3`으로 올린다.
  - `migrateState`에 `if (fromVersion < 3)` 단계를 더한다. 이미 값이 있으면 덮지 않는다.
  - 저장소에 액션 두 개를 연결한다.
  - app.json의 `"expo-audio"`를 아래로 바꾼다. 마이크 권한과 Android RECORD_AUDIO가 들어가지 않게 하려는 것이다.
    ```json
    ["expo-audio", { "microphonePermission": false, "recordAudioAndroid": false, "enableBackgroundPlayback": true }]
    ```
- [ ] **Step 4: 통과 확인**: `node scripts/run-tests.js src/store` PASS, `npx tsc --noEmit` 오류 없음 (기존 테스트의 `schemaVersion: 2` 리터럴이 깨지면 3으로 고친다)
- [ ] **Step 5: 확인**: `npx expo config --type introspect --json`의 Android 권한에 `RECORD_AUDIO`가 없고, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`이 있는지 본다. iOS `UIBackgroundModes`에 `audio`가 있고, `NSMicrophoneUsageDescription`은 없어야 한다. (오늘처럼 명령이 느리면 백그라운드로 돌린다.) 변경 파일을 보고한다.

### Task 2: 숨쉬기와 타이머 계산 (순수 함수)

**Files:**
- Create: `src/lib/breathing.ts`, `src/lib/sleepTimer.ts`
- Test: `src/lib/__tests__/breathing.test.ts`, `src/lib/__tests__/sleepTimer.test.ts`

**Interfaces:**
- Produces:
  - `BREATH_IN_MS = 4000`, `BREATH_OUT_MS = 6000`, `BREATH_COUNT = 6`, `BREATH_TOTAL_MS = 60000`
  - `type BreathStep = { phase: 'in' | 'out'; progress: number /* 이 단계 안 0~1 */; breathsLeft: number /* 지금 숨 포함 */ } | { phase: 'done' }`
  - `breathStep(elapsedMs: number): BreathStep`
  - `SLEEP_FADE_MS = 60000`
  - `sleepVolume(elapsedMs: number, timerMin: number): number`: 끝 60초 전까지 1, 그 뒤 0까지 선형으로, 끝 이후 0
  - `isSleepTimerDone(elapsedMs: number, timerMin: number): boolean`

- [ ] **Step 1: 실패하는 테스트 작성**
  - `breathStep(0)` → `{ phase: 'in', progress: 0, breathsLeft: 6 }`
  - `breathStep(2000)` → in, progress 0.5
  - `breathStep(4000)` → out, progress 0, breathsLeft 6
  - `breathStep(10000)` → in, breathsLeft 5
  - `breathStep(59999).phase === 'out'`, `breathStep(60000)` → `{ phase: 'done' }`
  - 음수 경과(-5)는 `breathStep(0)`과 같다.
  - `sleepVolume(0, 30) === 1`
  - `sleepVolume(29*60000, 30) === 1`
  - `sleepVolume(29.5*60000, 30) ≈ 0.5`
  - `sleepVolume(30*60000, 30) === 0`
  - `sleepVolume(31*60000, 30) === 0`
  - `isSleepTimerDone(15*60000, 15) === true`, `isSleepTimerDone(15*60000-1, 15) === false`
- [ ] **Step 2: 실패 확인**: `node scripts/run-tests.js src/lib/__tests__/breathing.test.ts src/lib/__tests__/sleepTimer.test.ts` FAIL
- [ ] **Step 3: 구현** (파일 첫머리 주석은 기존 lib 파일처럼 한국어로 "순수 함수"라고 밝힌다)
- [ ] **Step 4: 통과 확인**: 같은 명령 PASS
- [ ] **Step 5:** 변경 파일 보고

### Task 3: 소리 파일 4개 + 목록 모듈  ⚠ 사용자 확인이 필요한 작업 (메인 세션이 직접 한다)

**Files:**
- Create: `scripts/make-brown-noise.py`, `scripts/make-loop.py`, `assets/sounds/{rain,waves,crickets,brown}.m4a`, `assets/sounds/CREDITS.md`, `src/features/sleepSound/catalog.ts`

**Interfaces:**
- Consumes: `SleepSoundId` (Task 1)
- Produces:
  - `SLEEP_SOUNDS: readonly { id: SleepSoundId; label: string; source: number }[]`, 순서는 rain(빗소리), waves(파도), crickets(풀벌레), brown(잔잔한 소음). `source`는 `require('../../../assets/sounds/<id>.m4a')`
  - `sleepSoundLabel(id: SleepSoundId): string`

- [ ] **Step 1: 자연 소리 후보 찾기.**
  - CC0 녹음을 소리마다 1~2개 찾는다 (예: Freesound에서 라이선스 CC0로 거르기).
  - 파일 이름, 페이지 주소, 라이선스, 길이, 크기를 표로 사용자에게 보여 주고 **다운로드 허락을 받는다.**
- [ ] **Step 2: 받기.** 허락받은 파일만 `scratchpad/sounds-src/`(빈 새 폴더)에 받는다. 저장소에는 넣지 않는다.
- [ ] **Step 3: 인코더 준비.**
  - 이 PC에는 ffmpeg가 없다. AAC(.m4a)로 바꾸려면 ffmpeg가 필요하다.
  - 사용자에게 개발 도구 설치를 묻는다: `choco install ffmpeg` 또는 winget.
  - 거절하면 대안을 다시 상의한다.
- [ ] **Step 4: 루프 만들기.**
  - `scripts/make-loop.py <입력> <출력.wav> --seconds 90`: 디코딩된 wav를 numpy로 잘라 끝 2초를 앞에 크로스페이드해서 이음새 없는 루프를 만든다.
  - `scripts/make-brown-noise.py <출력.wav> --seconds 90`: 백색 소음을 누적합하고 고역을 줄인 뒤 정규화한다. 루프 처리는 같은 방식이다.
  - 둘 다 Python 표준 `wave` + numpy만 쓴다.
- [ ] **Step 5: 인코딩.** `ffmpeg -i x.wav -ac 1 -c:a aac -b:a 80k assets/sounds/<id>.m4a`. 결과는 60~120초, 개당 1MB 안쪽인지 확인한다.
- [ ] **Step 6: 기록.**
  - `CREDITS.md`에 소리마다 원본 주소, 작성자, 라이선스(CC0), 가공 내용을 적는다.
  - `catalog.ts`를 작성한다.
- [ ] **Step 7: 확인.** 사용자에게 4개 파일을 보내 들어 보게 한다 (SendUserFile). 반복될 때 이음새가 들리지 않아야 한다. `npx tsc --noEmit`도 통과해야 한다.

### Task 4: 소리 재생 모듈과 훅

**Files:**
- Create:
  - `src/features/sleepSound/player.ts`
  - `src/features/sleepSound/useSleepSound.ts`
  - `jest/expo-audio.js` (목)
- Modify: `jest.config.js` (ui 프로젝트 `moduleNameMapper`에 `'^expo-audio$': '<rootDir>/jest/expo-audio.js'`)
- Test: `src/features/sleepSound/__tests__/useSleepSound.test.tsx`

**Interfaces:**
- Consumes:
  - `SLEEP_SOUNDS`, `sleepSoundLabel` (Task 3)
  - `sleepVolume`, `isSleepTimerDone` (Task 2)
  - `SleepSoundChoice`, `SleepTimerMin` (Task 1)
- Produces:
  - `player.ts`
    - `configureSleepAudio(): Promise<void>`: `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' })`
    - `startSleepSound(id: SleepSoundId): SleepSoundHandle`: `createAudioPlayer`, `loop = true`, `volume = 1`, `setActiveForLockScreen(true, { title: '지금 자면', artist: sleepSoundLabel(id) })`, `play()`
    - `interface SleepSoundHandle { setVolume(v: number): void; stop(): void /* pause + clearLockScreenControls + remove, 두 번 불러도 안전 */; onExternalPause(cb: () => void): () => void /* playbackStatusUpdate에서 우리가 멈추지 않았는데 playing이 false로 바뀌면 cb */ }`
  - `useSleepSound({ choice, timerMin }: { choice: SleepSoundChoice; timerMin: SleepTimerMin }): { playing: boolean; restart(): void; stop(): void }`
    - 화면에 붙으면(mount) `choice !== 'off'`일 때 재생을 시작한다. `choice`나 `timerMin`이 바뀌면 이전 소리를 멈추고 새로 시작한다(타이머도 새로).
    - 시작 시각은 `Date.now()`로 기억한다. 1초 간격 타이머와 `AppState`가 `'active'`가 될 때마다 경과를 계산해 `setVolume(sleepVolume(...))`를 하고, `isSleepTimerDone`이면 `stop()`한다.
    - 외부 일시정지 → `stop()`, `playing=false`.
    - unmount → `stop()`.
    - `restart()`는 같은 소리로 새로 시작한다 (멈춘 뒤 칩을 다시 눌렀을 때).

- [ ] **Step 1: 목 작성.**
  - `jest/expo-audio.js`는 `setAudioModeAsync`(resolved)와 `createAudioPlayer`를 내보낸다.
  - `createAudioPlayer`는 `play`, `pause`, `remove`, `setActiveForLockScreen`, `clearLockScreenControls`, `addListener`가 jest.fn이고, `volume`, `loop` 속성이 있는 객체를 돌려준다.
  - 테스트가 리스너를 호출할 수 있게 마지막 플레이어를 꺼낼 수 있도록 한다.
- [ ] **Step 2: 실패하는 테스트 작성** (`renderHook`, 가짜 타이머)
  - `'rain/30분: 시작하면 재생, 29분 30초엔 음량 0.5 근처, 30분엔 멈춘다'`
  - `'off면 재생하지 않는다'`
  - `'잠금 화면 일시정지 → playing false, remove 호출'`
  - `'unmount하면 stop'`
  - `'백그라운드에서 타이머가 안 돌아도, active로 돌아왔을 때 끝 시각이 지났으면 바로 멈춘다'`: `jest.setSystemTime`으로 시계만 31분 앞으로 보내고 AppState change 이벤트를 보낸다.
  - `'소리를 바꾸면 이전 플레이어 remove 후 새 플레이어'`
- [ ] **Step 3: 실패 확인**: `node scripts/run-tests.js src/features/sleepSound` FAIL
- [ ] **Step 4: 구현.** `configureSleepAudio()`는 시작 직전에 한 번 부른다.
- [ ] **Step 5: 통과 확인**: 같은 명령 PASS, `npx tsc --noEmit`
- [ ] **Step 6:** 변경 파일 보고

### Task 5: 숨쉬는 공룡 / 잠든 공룡 자세

**Files:**
- Modify: `src/components/dino/rig.ts`, `src/components/dino/Dino.tsx`
- Test: `src/components/__tests__/Dino.test.tsx`

**Interfaces:**
- Produces:
  - `export type DinoPose = DinoMood | 'breathing' | 'asleep'` (rig.ts)
  - `RIGS: Record<DinoPose, Rig>`
  - `DinoProps.mood: DinoPose`: 이름은 그대로, 타입만 넓힌다. 메인 화면 코드는 바뀌지 않는다.
- 자세:
  - `breathing`: sleepy 그림. `body`는 `{ ms: 10000, t: [0, 0.4, 1], v: { sx: [0.97, 1.03, 0.97], sy: [0.96, 1.05, 0.96] } }`로, 4초 부풀고 6초 줄어든다. 머리와 꼬리는 거의 움직이지 않는다(±1도). Z 덧그림은 없다.
  - `asleep`: sleepy 그림. 기존 sleepy의 느린 숨, 머리 움직임 없음, Z 덧그림 있음.
  - 덧그림(OVERLAY 등)도 키가 `DinoPose`라면 두 자세를 채운다.

- [ ] **Step 1: 실패하는 테스트**: `render(<Dino mood="breathing" height={180} />)`와 `mood="asleep"`이 오류 없이 그려진다. 동작 줄이기에서도 그려진다 (기존 Dino 테스트 방식을 따른다).
- [ ] **Step 2: 실패 확인**: `node scripts/run-tests.js src/components/__tests__/Dino.test.tsx` → 타입이나 키 없음으로 FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인**: 같은 명령 + `npx tsc --noEmit`
- [ ] **Step 5:** 변경 파일 보고

### Task 6: 잠들기 화면 `src/app/sleep.tsx`

**Files:**
- Create: `src/app/sleep.tsx`
- Modify: `src/app/_layout.tsx`(`<Stack.Screen name="sleep" options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }} />`), `src/theme/tokens.ts`
- Test: `src/features/sleep/__tests__/SleepScreen.test.tsx` (`'^expo-keep-awake$'` 목은 이 파일에서 `jest.mock`)

**Interfaces:**
- Consumes:
  - `useMainScreen()`의 `result`, `now`, `settings` (`src/hooks/useMainScreen`)
  - `useWakeAlarm(result, now, result.prepTotalMin)`의 `kind`, `set`, `busy`
  - `breathStep`, `BREATH_TOTAL_MS` (Task 2)
  - `useSleepSound` (Task 4), `SLEEP_SOUNDS` (Task 3)
  - `Dino` + `DinoPose` (Task 5)
  - 저장소 `sleepSound`, `sleepTimerMin`, `setSleepSound`, `setSleepTimer` (Task 1)
  - `activateKeepAwakeAsync(tag)`, `deactivateKeepAwake(tag)` from `expo-keep-awake` (tag `'sleep-breathing'`)
- Produces: 경로 `/sleep`
- 토큰: `tokens.ts`에 `export const sleepColor = { bg, text, muted, accent }`를 더한다.
  - 테마와 무관하다. bg는 거의 검정(예: `#05060B`), 글자는 어두운 회색 계열이다.
  - "잘 자요" 뒤에는 화면 전체 `opacity`를 낮춘다. 값은 `opacity` 토큰에 `sleepDim`(예: 0.45)으로 추가한다.
  - `useTheme()`가 dinoColor처럼 노출하는 방식을 따른다.
- 문구 (그대로):
  - 알람 줄
    - set: `"{오전 7:55}에 깨워 드려요"`
    - none: `"알람이 아직 없어요"` + 버튼 `"맞추기"`
    - stale: `"알람을 다시 맞춰야 해요"` + 버튼 `"다시 맞추기"`
  - 안내: `"들이쉬어요"`, `"내쉬어요"`, `"{n}번 남았어요"`, 끝나면 `"잘 자요"`
  - 버튼: `"한 번 더"`(끝난 뒤), `"그만하기"`
  - 소리 칩: `끄기 · 빗소리 · 파도 · 풀벌레 · 잔잔한 소음`. 타이머 칩: `15분 · 30분 · 60분`
- 동작:
  - 숨쉬기 시작 시각을 `Date.now()`로 기억하고, 250ms마다 `breathStep`을 다시 계산한다. 공룡은 진행 중 `breathing`, 끝나면 `asleep`이다.
  - 화면 켜 두기: 숨쉬기 진행 중에만 activate한다. 끝, 화면 닫힘(unmount), `AppState`가 active가 아닐 때 deactivate한다. **한 번 더** → 시작 시각을 다시 잡고 activate한다.
  - 소리 칩 → `setSleepSound`. 이미 고른 칩을 멈춘 뒤 다시 누르면 `restart()`. 타이머 칩 → `setSleepTimer`.
  - **그만하기**와 Android 뒤로 가기(`BackHandler`) → `router.back()`. 소리 정지는 unmount가 맡는다.
  - 동작 줄이기(`useReducedMotion`): Dino가 이미 멈춤을 처리한다. 글자 안내는 그대로다.
  - 접근성: 숨쉬기 글자에 live region을 쓰지 않는다. 화면 진입 시 제목 요소(`accessibilityRole="header"`, 라벨 `"잠들기 모드. 공룡과 함께 천천히 숨쉬어요"`)가 먼저 읽히게 한다. 칩은 `accessibilityState={{ selected }}`.

- [ ] **Step 1: 실패하는 화면 테스트** (MainScreen.test.tsx처럼 expo-router, wakeAlarm, useAlarmPermission을 목으로 바꾼다. `useSleepSound`는 jest.mock으로 `{ playing: true, restart, stop }`를 돌려준다)
  - `'들어오면 들이쉬어요·6번 남았어요, 60초 뒤 잘 자요와 한 번 더'`
  - `'숨쉬는 동안만 화면을 켜 둔다'`: 진입 시 activate, 60초 뒤 deactivate, 한 번 더 → 다시 activate
  - `'unmount하면 화면 켜 두기를 푼다'`
  - `'AppState background면 화면 켜 두기를 푼다'`
  - `'알람 없음 → 알람이 아직 없어요 + 맞추기 누르면 setWakeAlarm 호출'`
  - `'stale → 다시 맞추기'`
  - `'파도 칩을 누르면 settings.sleepSound가 waves'`, `'60분 칩 → sleepTimerMin 60'`
  - `'그만하기 → router.back'`
- [ ] **Step 2: 실패 확인**: `node scripts/run-tests.js src/features/sleep` FAIL
- [ ] **Step 3: 구현.** 화면 계산 로직이 커지면 `src/features/sleep/useBreathing.ts`로 뺀다.
- [ ] **Step 4: 통과 확인**: 같은 명령 + `node scripts/run-tests.js src/components/__tests__/noHardcodedStyles.test.ts` + `npx tsc --noEmit` + `npx expo lint`
- [ ] **Step 5:** 변경 파일 보고

### Task 7: 메인 화면 "잘게요" 버튼

**Files:**
- Modify: `src/app/index.tsx` (하단 고정 영역, 알람 버튼과 "알람 끄기" 아래)
- Test: `src/features/main/__tests__/MainScreen.test.tsx`

**Interfaces:**
- Consumes: 경로 `/sleep` (Task 6)

- [ ] **Step 1: 실패하는 테스트**
  - `'잘게요를 누르면 /sleep으로 간다'`: `router.push`가 `'/sleep'`으로 불린다.
  - `'늦음(late) 상태에서는 잘게요가 없다'`
- [ ] **Step 2: 실패 확인**: `node scripts/run-tests.js src/features/main` FAIL
- [ ] **Step 3: 구현.** `<Button testID="sleep" variant="text" label="잘게요" accessibilityHint="공룡과 숨쉬고 잠 소리를 틀어요" onPress={() => router.push('/sleep')} />`를 `!late`일 때만 보인다.
- [ ] **Step 4: 통과 확인**: 같은 명령 PASS
- [ ] **Step 5:** 변경 파일 보고

### Task 8: 스토어 자료와 전체 확인

**Files:**
- Modify: `docs/google-play/listing.md`, `docs/app-store/listing.md`

- [ ] **Step 1: 스토어 설명.** 두 설명의 "■ 잠자리 알림" 다음에 아래 단락을 넣는다.
  ```
  ■ 잠들기 모드
  "잘게요"를 누르면 화면이 어두워지고, 아기 공룡과 함께 1분 동안 천천히 숨쉬어요. 빗소리·파도·풀벌레·잔잔한 소음을 틀어 두면 휴대폰을 잠가도 계속 나오다가, 정한 시간(15·30·60분)이 되면 서서히 작아지며 꺼져요.
  ```
- [ ] **Step 2: Play 신고.** listing.md "2. 앱 콘텐츠"에 **포그라운드 서비스 권한** 항목을 더한다.
  - 유형: 미디어 재생
  - 설명 문구: "사용자가 잠들기 모드에서 고른 잠 소리를 화면이 꺼진 뒤에도 정한 시간 동안 재생합니다"
  - 시연 영상: 사용자가 찍어 YouTube 일부 공개로 올린 링크
  - "참고: 앱이 요청하는 권한"에 `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`을 더한다.
- [ ] **Step 3: App Store 심사 메모.** "How to test"에 5번을 더한다.
  ```
  5. Tap "잘게요" (Sleep) at the bottom of the main screen to open sleep mode: a 1-minute guided breathing with the dinosaur, plus an optional sleep sound (rain, waves, crickets, brown noise) that keeps playing in the background until the selected timer (15/30/60 min) fades it out. This is why the app uses the audio background mode.
  ```
- [ ] **Step 4: 전체 확인**: `npx expo lint`, `npx tsc --noEmit`, `node scripts/run-tests.js` 모두 통과해야 한다. `npx expo-doctor`에 새 경고가 없어야 한다.
- [ ] **Step 5: 기기 확인 목록을 사용자에게 전달.** 새 개발 빌드가 필요하다: `eas build --profile development`. 사용자 기기에서 확인할 항목:
  1. 잠가도 소리가 계속 나오는지
  2. 타이머 끝에 서서히 꺼지는지
  3. 잠금 화면 일시정지 후 다시 소리 칩으로 시작되는지
  4. 숨쉬는 1분 동안 화면이 안 꺼지고 그 뒤엔 꺼지는지
  5. 무음 모드에서도 소리가 나는지
  6. **소리가 나는 중 알람이 울릴 때 알람이 묻히지 않는지**
  7. Android 알림창에 재생 컨트롤이 뜨는지
  8. 마이크 권한을 묻지 않는지
- [ ] **Step 6:** 변경 파일 보고. 커밋은 사용자 요청 시에만 한다.
