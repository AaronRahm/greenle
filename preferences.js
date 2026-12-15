// Write only the setting that changed. Another tab can update a different
// preference without overwriting this one or touching daily and course saves.
const prefix = 'greenle:preferences:v1:';
const switches = ['muted', 'contours', 'grainOverlay', 'motion'];

export function loadPreferences(reducedMotion, storage) {
  const settings = {
    scheme: 'keyboard', muted: false, contours: false, grainOverlay: false,
    motion: !reducedMotion
  };
  try {
    storage ??= globalThis.localStorage;
    if (storage.getItem(prefix + 'scheme') === 'mouse') settings.scheme = 'mouse';
    for (const name of switches) {
      const value = storage.getItem(prefix + name);
      if (value === 'true' || value === 'false') settings[name] = value === 'true';
    }
  } catch { /* Use the defaults if this browser blocks storage. */ }
  return settings;
}

export function savePreference(name, value, storage) {
  const valid = name === 'scheme'
    ? value === 'keyboard' || value === 'mouse'
    : switches.includes(name) && typeof value === 'boolean';
  if (!valid) return false;
  try {
    storage ??= globalThis.localStorage;
    storage.setItem(prefix + name, String(value));
    return true;
  } catch {
    return false;
  }
}
