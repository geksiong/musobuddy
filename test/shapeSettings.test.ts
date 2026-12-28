import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadShapeSettings, saveShapeSettings } from '../src/components/ChordExplorer/shapeSettings.ts';

const unset = { noBarres: false, noBigStretches: false, neckPosition: 'any', isSuggestingForSong: false };

describe('shape settings', () => {
  let stored: string | null;
  beforeEach(() => {
    stored = null;
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_: string, value: string) => { stored = value; },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('are off at first', () => {
    expect(loadShapeSettings()).toEqual(unset);
  });

  it('are remembered', () => {
    const settings = { noBarres: true, noBigStretches: true, neckPosition: 'middle', isSuggestingForSong: true } as const;
    saveShapeSettings(settings);
    expect(loadShapeSettings()).toEqual(settings);
  });

  it.each(['{broken', '[]', '"text"', '{"noBarres":"yes","neckPosition":"toString"}'])('ignore %s', text => {
    stored = text;
    expect(loadShapeSettings()).toEqual(unset);
  });

  it('work where storage is blocked', () => {
    const blocked = () => { throw new Error('blocked'); };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    expect(() => saveShapeSettings({ noBarres: true, noBigStretches: false, neckPosition: 'any', isSuggestingForSong: false })).not.toThrow();
    expect(loadShapeSettings()).toEqual(unset);
  });
});
