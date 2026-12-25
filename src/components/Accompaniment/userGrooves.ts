import type { GroovePatternPreset } from 'musogrooves';

const LOCAL_STORAGE_KEY = 'accompaniment_user_groove_presets_v2';

export function getUserGroovePresets(): GroovePatternPreset[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse user groove presets', e);
    return [];
  }
}

export function saveUserGroovePreset(preset: GroovePatternPreset): GroovePatternPreset[] {
  try {
    const existing = getUserGroovePresets();
    const idx = existing.findIndex(p => p.id === preset.id);
    let updated: GroovePatternPreset[];
    if (idx >= 0) {
      updated = [...existing];
      updated[idx] = { ...preset, isUserPreset: true };
    } else {
      updated = [{ ...preset, isUserPreset: true }, ...existing];
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error('Failed to save user groove preset', e);
    return getUserGroovePresets();
  }
}

export function deleteUserGroovePreset(id: string): GroovePatternPreset[] {
  try {
    const existing = getUserGroovePresets();
    const updated = existing.filter(p => p.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error('Failed to delete user groove preset', e);
    return getUserGroovePresets();
  }
}
