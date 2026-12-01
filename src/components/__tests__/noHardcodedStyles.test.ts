/// <reference types="node" />
/**
 * 완료 기준: "컴포넌트에 hex·폰트 이름이 직접 없다(토큰만)".
 * src/components 와 src/app 의 소스를 읽어 하드코딩된 스타일 값을 찾는다.
 */
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';

const ROOT = join(__dirname, '..', '..', '..');
const SCAN_DIRS = ['src/components', 'src/app'];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === '__tests__' ? [] : sourceFiles(full);
    return /\.tsx?$/.test(name) ? [full] : [];
  });
}

const RULES: [string, RegExp][] = [
  ['hex 색', /#[0-9a-fA-F]{3,8}\b/],
  ['rgb 색', /\brgba?\(/],
  ['폰트 이름', /NotoSansKR|Pretendard|fontFamily\s*:/],
  ['숫자 크기·간격', /\b(padding|margin|gap|borderRadius|fontSize|lineHeight|minHeight|minWidth)\w*\s*:\s*[1-9]/],
];

const files = SCAN_DIRS.flatMap((d) => sourceFiles(join(ROOT, d)));

it('검사할 파일이 있다', () => {
  expect(files.length).toBeGreaterThan(5);
});

it.each(RULES)('%s을(를) 직접 쓰지 않는다', (_name, pattern) => {
  const hits = files.flatMap((file) =>
    readFileSync(file, 'utf8')
      .split('\n')
      .map((line, i) => ({ line, i }))
      .filter(({ line }) => !line.trim().startsWith('//') && !line.trim().startsWith('*') && pattern.test(line))
      .map(({ line, i }) => `${relative(ROOT, file)}:${i + 1}  ${line.trim()}`),
  );
  expect(hits).toEqual([]);
});
