import { reportWidgetError } from '..';
import { ensureWidgetDinoImages } from '../dinoImages';

let mockDir = '';
jest.mock('..', () => ({
  getWidgetsDirectory: () => mockDir,
  reportWidgetError: jest.fn(),
}));

const mockExisting = new Set<string>();
const mockCopies: { from: string; to: string }[] = [];
let mockCopyThrows = false;
jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    get exists() {
      return mockExisting.has(this.uri);
    }
    async copy(dest: { uri: string }) {
      if (mockCopyThrows) throw new Error('복사 실패');
      mockCopies.push({ from: this.uri, to: dest.uri });
      mockExisting.add(dest.uri);
    }
  },
}));
jest.mock('expo-asset', () => ({
  Asset: {
    fromModule: (m: unknown) => ({
      localUri: null as string | null,
      async downloadAsync() {
        this.localUri = `file:///cache/${String(m)}.png`;
        return this;
      },
    }),
  },
}));

const names = ['awake', 'sleepy', 'tired', 'angry'].map((m) => `file:///w/widget-dino-v1-${m}.png`);

beforeEach(() => {
  mockDir = 'file:///w/';
  mockExisting.clear();
  mockCopies.length = 0;
  mockCopyThrows = false;
  (reportWidgetError as jest.Mock).mockClear();
});

it('위젯 폴더가 없으면(Jest·웹) 아무것도 하지 않고 빈 문자열', async () => {
  mockDir = '';
  await expect(ensureWidgetDinoImages()).resolves.toBe('');
  expect(mockCopies).toHaveLength(0);
});

it('네 장이 이미 있으면 복사하지 않고 폴더 URI를 돌려준다', async () => {
  names.forEach((n) => mockExisting.add(n));
  await expect(ensureWidgetDinoImages()).resolves.toBe('file:///w/');
  expect(mockCopies).toHaveLength(0);
});

it('없는 그림만 복사하고 폴더 URI를 돌려준다', async () => {
  names.slice(1).forEach((n) => mockExisting.add(n));
  await expect(ensureWidgetDinoImages()).resolves.toBe('file:///w/');
  expect(mockCopies).toHaveLength(1);
  expect(mockCopies[0].to).toBe(names[0]);
});

it('복사가 던지면 빈 문자열과 경고 한 번', async () => {
  mockCopyThrows = true;
  await expect(ensureWidgetDinoImages()).resolves.toBe('');
  expect(reportWidgetError).toHaveBeenCalledTimes(1);
});
