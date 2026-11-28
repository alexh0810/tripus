import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { applyTheme, C, CHRISTMAS, setTheme, usePalette, useTheme } from './theme';

afterEach(() => setTheme('classic'));

test('switching saves the choice, tags the page and recolours the browser bar', () => {
  const meta = document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'theme-color' }));
  const { result } = renderHook(() => [useTheme()[0], usePalette()] as const);
  expect(result.current).toEqual(['classic', C]);
  act(() => setTheme('christmas'));
  expect(result.current).toEqual(['christmas', CHRISTMAS]);
  expect(document.documentElement.dataset.theme).toBe('christmas');
  expect(localStorage.getItem('tripus-theme')).toBe('christmas');
  expect(meta.content).toBe('#B3261E');
  meta.remove();
});

test('applyTheme tags the page with the saved theme', () => {
  localStorage.setItem('tripus-theme', 'christmas');
  applyTheme('christmas');
  expect(document.documentElement.dataset.theme).toBe('christmas');
});
