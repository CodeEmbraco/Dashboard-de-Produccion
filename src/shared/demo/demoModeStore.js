const DEMO_MODE_STORAGE_KEY = 'nidec_demo_mode';

const listeners = new Set();

const readStoredDemoMode = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(DEMO_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

let currentDemoMode = readStoredDemoMode();

const notifyListeners = () => {
  listeners.forEach((listener) => {
    try {
      listener(currentDemoMode);
    } catch (err) {
      console.error('Error notifying demo mode listener:', err);
    }
  });
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === DEMO_MODE_STORAGE_KEY) {
      const nextValue = event.newValue === 'true';
      if (nextValue !== currentDemoMode) {
        currentDemoMode = nextValue;
        notifyListeners();
      }
    }
  });
}

export const DEMO_REFRESH_INTERVAL_MS = 30000;

export const isDemoModeEnabled = () => currentDemoMode;

export const setDemoModeEnabled = (enabled) => {
  const nextValue = Boolean(enabled);
  currentDemoMode = nextValue;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(DEMO_MODE_STORAGE_KEY, String(nextValue));
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
  notifyListeners();
  return currentDemoMode;
};

export const toggleDemoMode = () => setDemoModeEnabled(!currentDemoMode);

export const subscribeDemoMode = (listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
