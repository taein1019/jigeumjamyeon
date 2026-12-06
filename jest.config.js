/**
 * TZ는 npm test(scripts/run-tests.js)가 Asia/Seoul로 고정한다. npx jest로 바로 돌리지 말 것.
 *
 * logic: 순수 함수·토큰·정적 검사 — Reanimated를 불러오지 않아 빠르다.
 * ui:    컴포넌트 렌더 테스트 — Reanimated/Worklets 설정이 필요하다.
 */
// babel-preset-expo는 expo 패키지 안에 들어 있어 경로로 찾아 쓴다
const babelPresetExpo = require.resolve('babel-preset-expo', {
  paths: [require.resolve('expo/package.json')],
});

const shared = {
  preset: 'jest-expo',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@modules/(.*)$': '<rootDir>/modules/$1',
    // 실제 패키지는 ESM(.mjs)이고 아이콘 수천 개를 불러와 느리다 → 가벼운 목으로 대체
    '^lucide-react-native$': '<rootDir>/jest/lucide-react-native.js',
  },
};

/** @type {import('jest').Config} */
module.exports = {
  projects: [
    {
      // React Native 목이 필요 없으므로 jest-expo 프리셋 없이 Node 환경에서 바로 돌린다
      displayName: 'logic',
      testEnvironment: 'node',
      transform: { '\\.[jt]sx?$': ['babel-jest', { presets: [babelPresetExpo] }] },
      moduleNameMapper: shared.moduleNameMapper,
      testMatch: [
        '<rootDir>/src/lib/**/__tests__/**/*.test.ts',
        '<rootDir>/src/store/**/__tests__/**/*.test.ts',
        '<rootDir>/src/theme/**/__tests__/**/*.test.ts',
        '<rootDir>/src/components/__tests__/noHardcodedStyles.test.ts',
      ],
    },
    {
      ...shared,
      displayName: 'ui',
      testMatch: ['<rootDir>/src/**/__tests__/**/*.test.tsx'],
      moduleNameMapper: {
        ...shared.moduleNameMapper,
        '^react-native-sortables$': '<rootDir>/jest/react-native-sortables.js',
        '^expo-notifications$': '<rootDir>/jest/expo-notifications.js',
        '^expo-audio$': '<rootDir>/jest/expo-audio.js',
        '^expo-widgets$': '<rootDir>/jest/expo-widgets.js',
        '^@react-native-async-storage/async-storage$':
          '<rootDir>/node_modules/@react-native-async-storage/async-storage/jest/async-storage-mock.js',
      },
      // Reanimated 4 / Worklets는 Jest에서 웹 구현으로 풀어줘야 한다
      resolver: 'react-native-reanimated/jest/resolver',
      setupFiles: ['<rootDir>/jest.setup.js'],
    },
  ],
};
