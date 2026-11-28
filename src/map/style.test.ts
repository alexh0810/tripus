import { describe, expect, it } from 'vitest';
import { STYLE } from './style';

const layer = (id: string) => STYLE.layers.find(l => l.id === id) as { paint: Record<string, unknown> };

describe('storybook map style', () => {
  it('uses the spec map colours', () => {
    expect(layer('land').paint['background-color']).toBe('#EFEFD0');
    expect(layer('water').paint['fill-color']).toBe('#BFD7EA');
    expect(layer('park').paint['fill-color']).toBe('#E3E6BE');
    expect(layer('roads').paint['line-color']).toBe('#FFFFFF');
  });

  it('reads OpenFreeMap tiles', () => {
    expect(STYLE.sources.omt).toMatchObject({ type: 'vector', url: 'https://tiles.openfreemap.org/planet' });
  });
});
