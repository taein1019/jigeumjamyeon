# 공룡을 눌러 잠들기 + 위젯 공룡 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 메인 화면의 "잘게요" 버튼을 없애고 공룡(말풍선 안내)을 눌러 잠들기 모드로 들어가게 하며, 홈 화면 위젯에 표정이 바뀌는 공룡을 넣는다(iOS 작은·넓은 위젯, Android 넓은 위젯).

**Architecture:** 공룡 버튼은 기존 `Dino`를 감싼 새 컴포넌트(`DinoButton`)이고, 말풍선 숨김에 쓰는 누른 횟수는 zustand 저장소(v6)에 둔다. 위젯 그림은 표정별로 한 장씩 합친 PNG를 앱에 넣고, 앱이 켜질 때 `widgetsDirectory`로 복사한 뒤 위젯 props에 파일 URI만 넣는다. 시간표 계산(`widgetTimeline.ts`)은 순수 함수로 남고 폴더 URI를 인자로 받는다.

**Tech Stack:** Expo SDK 58, expo-router, zustand persist, react-native-reanimated, expo-widgets ~58.0.31 + @expo/ui ~58.1.0, expo-asset, expo-file-system(SDK 58 `File` API), Jest(`node scripts/run-tests.js`), Python Pillow(그림 합치기 1회용, 이미 설치됨).

**Spec:** `docs/superpowers/specs/2026-12-06-dino-tap-and-widget-dino-design.md`

## Global Constraints

- 사용자에게 보이는 문구는 한국어, 아래 값 그대로:
  - 말풍선: awake·sleepy `잘 때 저를 눌러 주세요!` / tired `졸려요… 저를 눌러 주세요` / angry `얼른 저를 눌러 주세요!`
  - 공룡 버튼 접근성 이름 `잠들기 모드 열기`, 힌트 `공룡과 숨쉬고 잠 소리를 틀어요`
- 말풍선은 공룡을 **3번** 누른 뒤로 숨긴다(`DINO_HINT_TAPS = 3`). 누른 횟수는 저장소에 남는다.
- 저장 스키마 **5 → 6**. v6에서 새 필드 `dinoTaps: number`(이전 데이터는 0). 5를 고쳐 쓰지 않는다.
- 공룡 버튼 testID는 `sleep`(기존 테스트·`useOpenSleep` 중복 방지 그대로). "잘게요" 글자는 앱 어디에도 남지 않는다.
- 늦은 상태(tone `late`)에서도 공룡을 누르면 잠들기 모드가 열린다.
- 새 라이브러리 설치 금지. 예외: `expo-file-system`은 이미 expo의 의존성으로 node_modules에 있다 — `npx expo install expo-file-system`으로 package.json에 올리는 것은 **사용자가 승인한 경우에만**(Task 4 첫 단계 참고).
- expo-widgets는 `src/widgets/` 밖에서 import하지 않는다(기존 규칙). `'widget'` 함수 안에서는 훅·외부 상수·import 값을 쓸 수 없다 — 값은 모두 props 문자열로.
- 위젯 그림 파일 이름: `widget-dino-v1-{awake|sleepy|tired|angry}.png` (그림을 바꾸면 v2로 올려 예전 복사본과 섞이지 않게).
- Android 위젯에는 그림 파일이 실제로 복사된 뒤에만 경로를 넣는다(없는 파일 경로는 Android 위젯 그리기를 실패시킨다). 복사 전·실패 시 `dinoImage`는 `''`.
- Android 위젯의 공룡 표정은 고정: 출근 밤 `sleepy`, 쉬는 날·안내 문구 `awake`. (Android는 밀어 넣은 한 장을 몇 시간 보여 주므로 시각에 따라 바뀌는 표정·색을 쓰지 않는다는 기존 원칙을 따른다.) iOS는 칸마다 `dinoMood(r.untilBedMin, getSleepTone(...))`, 쉬는 날·안내 문구는 `awake`.
- iOS `supportedFamilies`에 `systemMedium` 추가. 잠금 화면(accessory) 위젯은 바꾸지 않는다.
- 커밋하지 않는다(사용자가 1.2와 함께 커밋을 따로 요청한다). 각 작업 끝의 "스냅샷"은 `bash .superpowers/sdd/2026-12-06-dino-tap-and-widget-dino/snap.sh "<메시지>"` — HEAD·인덱스를 건드리지 않는다. `npx prettier` 실행 금지. `ios/`·`android/` 폴더를 손으로 만들지 않는다.
- 작업마다 끝에 `node scripts/run-tests.js`, `npx tsc --noEmit`, `npx expo lint`가 통과해야 한다.
- Expo API를 쓰기 전 `https://docs.expo.dev/versions/v58.0.0/`의 해당 문서를 확인한다(기억에 의존 금지).

## Review Focus

1. **그림 복사 전 Android 위젯** — 앱 첫 실행 직후처럼 그림이 아직 없을 때 `pushSnapshot`에 그림 경로가 들어가면 위젯이 깨진다. 기대: 복사가 끝나기 전에 보내는 값은 `dinoImage: ''`, 복사가 끝나면 한 번 더 보낸다. (Task 4 테스트)
2. **저장소를 다 불러오기 전 말풍선 깜빡임** — 이미 3번 누른 사용자에게 앱을 켤 때마다 기본값(0회) 때문에 말풍선이 잠깐 보였다 사라지면 안 된다. 기대: 저장소를 다 불러오기 전에는 말풍선을 그리지 않는다. (Task 2 테스트)
3. **큰 글씨** — 말풍선이 공룡·히어로 숫자를 가리거나 화면 밖으로 나가면 안 된다. 기대: 말풍선 글은 `AppText`의 글자 확대 상한을 따르고 너비가 고정 상한 안에서 줄바꿈된다. (Task 2 테스트: `maxFontSizeMultiplier`가 걸려 있다)
4. **늦은 상태** — 지금은 늦으면 "잘게요"가 숨는다. 기대: 늦어도 공룡이 버튼이고 누르면 `/sleep`. (Task 2 테스트)
5. **v5 데이터 이전** — TestFlight 1.2 사용자의 sleepLogs·sleepModeOpens가 v6 이전에서 사라지면 안 된다. 기대: 그대로 두고 `dinoTaps: 0`만 더한다. (Task 1 테스트)

---

### Task 1: 저장소 v6 — 공룡 누른 횟수

**Files:**
- Modify: `src/store/types.ts`(PersistedState), `src/store/defaults.ts`(createDefaultState), `src/store/migrate.ts`, `src/store/actions.ts`, `src/store/useAppStore.ts`(액션 + partialize)
- Create: `src/lib/dinoHint.ts`
- Test: `src/store/__tests__/migrate.test.ts`, `src/store/__tests__/actions.test.ts`, `src/lib/__tests__/dinoHint.test.ts`

**Interfaces:**
- Produces:
  - `PersistedState.schemaVersion: 6`, `PersistedState.dinoTaps: number`
  - `STORE_VERSION = 6`
  - `src/lib/dinoHint.ts`: `export const DINO_HINT_TAPS = 3`, `export function dinoBubbleText(mood: DinoMood): string`, `export function showDinoBubble(taps: number): boolean` (`taps < DINO_HINT_TAPS`)
  - `actions.recordDinoTap(state: PersistedState): PersistedState` — `dinoTaps`를 1 올리되 `DINO_HINT_TAPS`에서 멈춘다
  - 스토어 액션 `recordDinoTap: () => void`

- [ ] **Step 1: 실패하는 테스트 작성**
  - `migrate.test.ts`: `migrateState(v5State, 5)` → `schemaVersion === 6`, `dinoTaps === 0`, 기존 `sleepLogs`·`sleepModeOpens`가 그대로(`toEqual`). v1 데이터를 끝까지 올려도 `dinoTaps === 0`.
  - `actions.test.ts`: `recordDinoTap` 0→1, 2→3, 3→3(상한).
  - `dinoHint.test.ts`: `dinoBubbleText('awake')`·`('sleepy')` === `'잘 때 저를 눌러 주세요!'`, `('tired')` === `'졸려요… 저를 눌러 주세요'`, `('angry')` === `'얼른 저를 눌러 주세요!'`; `showDinoBubble(0|2) === true`, `showDinoBubble(3|4) === false`.
  - 기본 상태: `createDefaultState(...)`의 `schemaVersion === 6`, `dinoTaps === 0`.
- [ ] **Step 2: `node scripts/run-tests.js` → 위 테스트가 실패하는지 확인**
- [ ] **Step 3: 구현** — migrate에 `if (fromVersion < 6) s = { ...s, schemaVersion: 6, dinoTaps: 0 };`, 파일 머리 주석에 `v5 → v6: 공룡 누른 횟수(dinoTaps)` 추가. partialize에 `dinoTaps` 포함.
- [ ] **Step 4: 테스트·tsc·lint 통과 확인** (기존 테스트 중 `schemaVersion: 5`를 기대하는 곳은 6으로 고친다)
- [ ] **Step 5: 스냅샷** `snap.sh "Task 1: store v6 dinoTaps"`

### Task 2: 공룡 버튼 + 말풍선, "잘게요" 없애기

**Files:**
- Create: `src/features/main/DinoButton.tsx`
- Modify: `src/features/main/WorkDayMain.tsx`(공룡 View → DinoButton, 아래 영역에서 `SleepButton` 제거), `src/features/main/RestDayMain.tsx`(같음), `src/features/main/MainParts.tsx`(`SleepButton` 삭제), `src/components/dino/Dino.tsx`(주석만: "VoiceOver에서 숨김 — 버튼 이름은 감싼 쪽이 준다")
- Test: `src/features/main/__tests__/MainScreen.test.tsx`, Create `src/features/main/__tests__/DinoButton.test.tsx`

**Interfaces:**
- Consumes: Task 1의 `dinoBubbleText`, `showDinoBubble`, 스토어 `dinoTaps`·`recordDinoTap`; 기존 `Dino({ mood, height })`, `DinoMood`, `useStoreHydrated()`
- Produces: `export function DinoButton(props: { mood: DinoMood; height: number; onPress: () => void }): JSX.Element`
  - `Pressable` testID `sleep`, `accessibilityRole="button"`, 이름·힌트는 Global Constraints 값
  - 말풍선 testID `dino-bubble`, 접근성에서 숨김, `AppText`로 그린다(글자 확대 상한이 자동으로 걸림)
  - 말풍선은 `useStoreHydrated() && showDinoBubble(dinoTaps)`일 때만
  - 누르면 `recordDinoTap()` 후 `onPress()`. 누르는 동안 살짝 작아졌다(약 0.94) 놓으면 돌아온다(reanimated, "동작 줄이기"면 생략)
  - 말풍선 위치: 공룡의 왼쪽 위, 꼬리가 공룡 쪽(오른쪽)을 가리킨다. 레이아웃 높이를 늘리지 않게 절대 위치. 색은 테마 토큰으로 뒤집어(배경 `text`, 글자 `bg`) 라이트·다크 둘 다 읽힌다. 최대 너비는 공룡 너비 정도.
- 쉬는 날 화면의 mood는 `'awake'`, 일하는 날은 기존 `dinoMood(result.untilBedMin, vm.tone)`.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `MainScreen.test.tsx`의 `describe('잘게요')`를 `describe('공룡을 눌러 잠들기')`로:
    - 기존 두 테스트(누르면 `/sleep`, 빠르게 두 번 눌러도 한 번)는 testID `sleep` 그대로 유지
    - `'늦음(late) 상태에서는 잘게요가 없다'` → `'늦음(late) 상태에서도 공룡을 누르면 /sleep으로 간다'`: `jest.setSystemTime(at(8, 20, 2))` 후 `press(getByTestId('sleep'))` → `router.push`가 `'/sleep'`로 불림
    - 일하는 날·쉬는 날 모두 `queryByText('잘게요')`가 null
    - 쉬는 날 화면에서 `getByTestId('sleep')`을 누르면 `/sleep`
  - `DinoButton.test.tsx`:
    - `dinoTaps: 0`이면 `dino-bubble`이 보이고 문구가 `dinoBubbleText(mood)`
    - 세 번 누르면(`fireEvent.press` ×3, 매번 onPress 호출) `dino-bubble`이 사라지고 `useAppStore.getState().dinoTaps === 3`
    - `dinoTaps: 3`으로 시작하면 처음부터 없다
    - 저장소를 다 불러오기 전(`useStoreHydrated`를 false로 목)에는 `dinoTaps: 0`이어도 없다
    - 버튼 `accessibilityLabel === '잠들기 모드 열기'`, 말풍선 글 요소에 `maxFontSizeMultiplier`가 정의돼 있다
- [ ] **Step 2: 테스트 실패 확인**
- [ ] **Step 3: `DinoButton` 구현, 두 메인 화면 연결, `SleepButton` 삭제**
- [ ] **Step 4: 테스트·tsc·lint 통과 확인.** `.claude/launch.json`의 `web-preview`(포트 8099)로 다크·라이트, 늦은 상태에서 말풍선이 공룡·히어로를 가리지 않는지 스크린샷 확인
- [ ] **Step 5: 스냅샷** `snap.sh "Task 2: dino button + bubble"`

### Task 3: 위젯 공룡 그림 + 시간표의 그림 경로

**Files:**
- Create: `scripts/make-widget-dino.py`(1회용, Pillow), `assets/widget/widget-dino-v1-{awake,sleepy,tired,angry}.png`, `src/lib/widgetDino.ts`
- Modify: `src/lib/widgetTimeline.ts`
- Test: `src/lib/__tests__/widgetTimeline.test.ts`, Create `src/lib/__tests__/widgetDino.test.ts`

**Interfaces:**
- Consumes: `dinoMood`, `getSleepTone`, `DinoMood`
- Produces:
  - `src/lib/widgetDino.ts`: `export const WIDGET_DINO_MOODS: readonly DinoMood[]`(4개), `export function widgetDinoFileName(mood: DinoMood): string` → `widget-dino-v1-${mood}.png`, `export function widgetDinoUri(dir: string, mood: DinoMood): string` → `dir`가 `''`면 `''`, 아니면 `dir`과 파일 이름을 슬래시 하나로 잇는다(`dir` 끝 `/` 유무 상관없이)
  - `WidgetProps.dinoImage: string` (파일 URI 또는 `''`)
  - `widgetPropsAt(at, state, dinoDir = '')`, `buildWidgetTimeline(now, state, dinoDir = '')`, `androidSnapshot(now, state, dinoDir = '')` — 셋 다 세 번째 인자 추가, 기본값 `''`
  - `WIDGET_NONE_PROPS.dinoImage === ''`, `WIDGET_STALE_PROPS.dinoImage === ''`(얼린 상수는 그대로 두고, 폴더가 있으면 복사본에 awake URI를 넣는다)

- [ ] **Step 1: 그림 만들기** — `scripts/make-widget-dino.py`: `assets/dino/<mood>/`의 레이어를 `src/components/dino/rig.ts`와 같은 순서(under → tail → base → head → arm → lines → front, 있는 것만)로 합친 뒤 투명 여백을 잘라내고(`getbbox`) 높이 300px로 줄여 `assets/widget/widget-dino-v1-<mood>.png`로 저장. 실행: `python scripts/make-widget-dino.py`. 결과 네 장을 열어 앱 공룡과 같은 모양인지 눈으로 확인.
- [ ] **Step 2: 실패하는 테스트 작성**
  - `widgetDino.test.ts`: `widgetDinoUri('file:///a/ExpoWidgets/', 'sleepy') === 'file:///a/ExpoWidgets/widget-dino-v1-sleepy.png'`, 끝 슬래시 없는 `'file:///a/ExpoWidgets'`도 같은 결과, `widgetDinoUri('', 'sleepy') === ''`
  - `widgetTimeline.test.ts` (`const DIR = 'file:///w/'`):
    - 폴더 인자 없이 부르면 모든 칸 `dinoImage === ''` (기존 호출 그대로 통과)
    - 출근 밤, 누울 시각 60분 전 칸 → `…-awake.png`; 10분 전 → `…-sleepy.png`; 30분 지남 → `…-tired.png`; late/danger 칸 → `…-angry.png` (앱 `dinoMood`와 같은 경계)
    - 쉬는 날 칸 → `…-awake.png`; 마지막 안내 칸·온보딩 전 칸 → `…-awake.png`, 그래도 `WIDGET_STALE_PROPS.dinoImage`·`WIDGET_NONE_PROPS.dinoImage`는 `''`(상수가 바뀌지 않음)
    - `androidSnapshot(now, state, DIR)`: 출근 밤이면 시각과 관계없이 `…-sleepy.png`(late 시각이어도), 쉬는 날 `…-awake.png`
- [ ] **Step 3: 테스트 실패 확인**
- [ ] **Step 4: 구현** — `widgetPropsAt`에서 출근 밤은 `dinoMood(r.untilBedMin, getSleepTone(r.sleepNowMin, target, late))`(지금 `tone` 계산에 쓰는 같은 `getSleepTone` 결과를 재사용)
- [ ] **Step 5: 테스트·tsc·lint 통과 확인**
- [ ] **Step 6: 스냅샷** `snap.sh "Task 3: widget dino images + props"`

### Task 4: 그림을 위젯 폴더로 복사하고 위젯에 보내기

**Files:**
- Modify: `package.json`/`package-lock.json`(승인 시에만 — Step 0), `src/widgets/index.ts`, `src/widgets/useWidgetSync.ts`, `jest/expo-widgets.js`(필요하면)
- Create: `src/widgets/dinoImages.ts`
- Test: `src/widgets/__tests__/useWidgetSync.test.tsx`, Create `src/widgets/__tests__/dinoImages.test.ts`

**Interfaces:**
- Consumes: Task 3의 `WIDGET_DINO_MOODS`, `widgetDinoFileName`, 세 번째 인자 `dinoDir`
- Produces:
  - `src/widgets/index.ts`: `export function getWidgetsDirectory(): string` — `expo-widgets`의 `widgetsDirectory`(없거나 웹·Jest면 `''`)
  - `src/widgets/dinoImages.ts`: `export async function ensureWidgetDinoImages(): Promise<string>` — 네 장이 모두 위젯 폴더에 있으면(이미 있었거나 방금 복사) 폴더 URI, 아니면 `''`. 절대 던지지 않는다(오류는 `reportWidgetError`). 이미 같은 이름 파일이 있으면 복사를 건너뛴다. 원본은 `require('../../assets/widget/widget-dino-v1-<mood>.png')`를 `expo-asset`으로 받아 로컬 파일로 만든 뒤 `expo-file-system`의 `File`로 복사.

- [ ] **Step 0: 사용자 승인 확인** — 컨트롤러가 이미 받은 승인이 있으면 `npx expo install expo-file-system` 실행(이미 node_modules에 있는 SDK 모듈을 package.json에 올리는 것뿐). 승인이 없으면 멈추고 묻는다.
- [ ] **Step 1: 실패하는 테스트 작성**
  - `dinoImages.test.ts`: Jest(위젯 폴더 `''`)에서 `ensureWidgetDinoImages()`가 `''`로 끝나고 던지지 않는다. `expo-file-system`·`expo-asset`을 목으로 바꿔 (a) 네 장 모두 이미 있으면 복사 0번 + 폴더 URI 반환, (b) 하나가 없으면 그것만 복사, (c) 복사가 던지면 `''` 반환 + 경고 한 번.
  - `useWidgetSync.test.tsx`: `ensureWidgetDinoImages`를 목으로 — 처음 보내는 값(첫 `pushNow`)은 `dinoImage === ''`; 목이 `'file:///w/'`로 끝나면 한 번 더 보내고 그 값의 `dinoImage`가 `'file:///w/widget-dino-v1-…png'`. 목이 `''`로 끝나면 추가로 보내지 않는다.
- [ ] **Step 2: 테스트 실패 확인**
- [ ] **Step 3: 구현** — `useWidgetSync`는 모듈 안 변수(`dinoDir`, 처음 `''`)를 `pushNow`의 세 번째 인자로 넘기고, 저장소를 다 불러온 뒤 `ensureWidgetDinoImages()`가 폴더를 돌려주면 변수를 채우고 `pushNow()`를 한 번 더 부른다. 웹에서는 아무것도 안 한다.
- [ ] **Step 4: 테스트·tsc·lint 통과 확인**
- [ ] **Step 5: 스냅샷** `snap.sh "Task 4: copy widget dino images"`

### Task 5: 위젯 레이아웃 (iOS 작은·넓은, Android 넓은)

**Files:**
- Modify: `src/widgets/SleepNowWidget.tsx`, `src/widgets/SleepNowWidget.android.tsx`, `app.json`(supportedFamilies에 `"systemMedium"`)

**Interfaces:**
- Consumes: `WidgetProps.dinoImage`(Task 3)

- [ ] **Step 1: iOS** — `environment.widgetFamily`로 나눈다.
  - `systemSmall`: 지금 글자 배치 그대로 + `dinoImage`가 있고 `kind !== 'none'`이면 오른쪽 아래 구석에 공룡(높이 약 80pt, 살짝 바깥으로 걸침). 큰 숫자(`big`)·`sub`는 공룡과 겹치지 않게 왼쪽 정렬·줄 수 유지. `kind === 'none'`이면 공룡 없이 지금처럼.
  - `systemMedium`: `HStack` — 왼쪽 `VStack`(title 13 / big 32 bold tone색 / sub 14), 오른쪽 공룡(높이 약 120pt). `kind === 'none'`이면 왼쪽에 안내 문구 + 오른쪽 awake 공룡(`dinoImage`가 있을 때).
  - 그림은 `Image`의 `uiImage={props.dinoImage}`, `resizable` + `aspectRatio`(fit) + `frame`. `dinoImage === ''`이면 그림 요소를 아예 그리지 않는다.
  - accessory 계열은 손대지 않는다.
- [ ] **Step 2: Android** — `Row`: 왼쪽 `Column`(지금 문구 `bed`/`wake`, `weight(1)`), 오른쪽 공룡 `Image`(`source={{ uri: props.dinoImage }}`, `contentScale="fit"`, `fillMaxHeight()`). `dinoImage === ''`이면 그림 없이 지금 모양. 오래된 값·none 안내도 같은 Row(공룡은 `dinoImage`가 있을 때만).
- [ ] **Step 3: `app.json`** — `supportedFamilies`: `["systemSmall", "systemMedium", "accessoryRectangular", "accessoryInline"]`
- [ ] **Step 4: 확인** — `node scripts/run-tests.js`, `npx tsc --noEmit`, `npx expo lint`, `npx expo prebuild --platform android --no-install`이 성공하는지 확인한 뒤 생긴 `android/`를 지운다(작업 트리에 `android/`·`ios/`를 남기지 않는다; iOS prebuild는 Windows라 건너뛰고 EAS 빌드에서 확인), `npx expo-doctor`
- [ ] **Step 5: 스냅샷** `snap.sh "Task 5: widget layouts with dino"`

---

## 끝난 뒤 (컨트롤러)

- 전체 리뷰 후 사용자에게 실기기 확인 목록 전달: iOS 작은·넓은 위젯(다크·라이트 홈 화면), 공룡 표정이 시간에 따라 바뀌는지, Android 위젯 크기 조절, 앱 첫 실행 직후 위젯, 말풍선 3번 뒤 숨김, 큰 글씨에서 말풍선.
- 새 빌드(EAS)는 사용자가 요청할 때만.
