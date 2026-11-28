import { isStorageNearlyFull } from './storage';

const stubEstimate = (usage: number, quota: number) =>
  vi.stubGlobal('navigator', { storage: { estimate: async () => ({ usage, quota }) } });

afterEach(() => vi.unstubAllGlobals());

test('false below 90% of quota', async () => {
  stubEstimate(80, 100);
  expect(await isStorageNearlyFull()).toBe(false);
});

test('true above 90% of quota', async () => {
  stubEstimate(95, 100);
  expect(await isStorageNearlyFull()).toBe(true);
});

test('false when the browser cannot tell', async () => {
  vi.stubGlobal('navigator', {});
  expect(await isStorageNearlyFull()).toBe(false);
});
