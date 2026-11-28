import { fitWithin } from './resize';

test('shrinks the long edge to the max and keeps the ratio', () => {
  expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 });
  expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
});

test('never enlarges a small image', () => {
  expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
});
