/**
 * npm test 진입점.
 * 1) 전체 테스트를 TZ=Asia/Seoul로 실행
 * 2) 인자 없이 실행했다면, 타임존 테스트를 다른 타임존들에서 한 번씩 더 실행
 * Jest 안에서는 process.env.TZ를 바꿔도 반영되지 않아서 프로세스를 따로 띄운다.
 */
const { spawnSync } = require('node:child_process');

const jestBin = require.resolve('jest/bin/jest');
const args = process.argv.slice(2);
const TZ_TESTS = ['src/lib/__tests__/sleepCalc.tz.test.ts', 'src/lib/__tests__/night.tz.test.ts', 'src/lib/__tests__/sleepLog.tz.test.ts'];
const OTHER_ZONES = ['UTC', 'America/New_York', 'Europe/London', 'Australia/Lord_Howe'];

function run(tz, jestArgs) {
  const r = spawnSync(process.execPath, [jestBin, ...jestArgs], {
    stdio: 'inherit',
    env: { ...process.env, TZ: tz },
  });
  return r.status ?? 1;
}

let code = run('Asia/Seoul', args);

if (code === 0 && args.length === 0) {
  for (const tz of OTHER_ZONES) {
    console.log(`\n── 타임존 재검증: ${tz} ──`);
    code = run(tz, TZ_TESTS);
    if (code !== 0) break;
  }
}

process.exit(code);
