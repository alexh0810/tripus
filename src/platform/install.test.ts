import { shouldShowInstallBanner } from './install';

const stub = (ua: string, standalone: boolean) => {
  vi.stubGlobal('navigator', { userAgent: ua, standalone, maxTouchPoints: 5 });
  vi.stubGlobal('matchMedia', () => ({ matches: standalone }));
};
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1';

afterEach(() => vi.unstubAllGlobals());

test('shown on iPhone Safari before install', () => {
  stub(IPHONE, false);
  expect(shouldShowInstallBanner(false)).toBe(true);
});

test('hidden once installed or dismissed', () => {
  stub(IPHONE, true);
  expect(shouldShowInstallBanner(false)).toBe(false);
  stub(IPHONE, false);
  expect(shouldShowInstallBanner(true)).toBe(false);
});

test('hidden on desktop', () => {
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0)', maxTouchPoints: 0 });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  expect(shouldShowInstallBanner(false)).toBe(false);
});
