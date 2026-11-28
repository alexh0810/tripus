import { describe, expect, it } from 'vitest';
import { STYLE } from './style';

const layer = (id: string) => STYLE.layers.find(l => l.id === id) as { paint: Record<string, unknown> };

describe('storybook map style', () => {
  it('uses the spec map colours', () => {
    expect(layer('land').paint['background-color']).toBe('#FFF8D6');
    expect(layer('water').paint['fill-color']).toBe('#CBD9E6');
    expect(layer('park').paint['fill-color']).toBe('#EEEDC0');
    expect(layer('roads').paint['line-color']).toBe('#FFFFFF');
  });

  it('reads OpenFreeMap tiles', () => {
    expect(STYLE.sources.omt).toMatchObject({ type: 'vector', url: 'https://tiles.openfreemap.org/planet' });
  });
});
