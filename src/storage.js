import { Preferences } from '@capacitor/preferences';

// Bridge window.storage to Capacitor Preferences
// This makes the existing app code work seamlessly
window.storage = {
  async get(key) {
    const result = await Preferences.get({ key });
    return result.value ? { value: result.value } : null;
  },
  async set(key, value) {
    await Preferences.set({ key, value });
  },
  async remove(key) {
    await Preferences.remove({ key });
  },
};
