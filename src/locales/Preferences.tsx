import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import en from './en.json';
import ta from './ta.json';

export type Language = 'ta' | 'en' | 'dual';
export type DisplaySize = 'normal' | 'large' | 'extra-large';

interface Preferences {
  schemaVersion: 1;
  language: Language;
  displaySize: DisplaySize;
  iconSize: DisplaySize;
  highContrast: boolean;
  reducedMotion: boolean;
}

const key = 'mobile-store-pos-preferences-v1';
const defaults: Preferences = { schemaVersion: 1, language: 'en', displaySize: 'large', iconSize: 'large', highContrast: false, reducedMotion: false };
const english: Record<string, string> = en;
const tamil: Record<string, string> = ta;
const scales: Record<DisplaySize, number> = { normal: 1, large: 1.15, 'extra-large': 1.3 };

function loadPreferences(): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (value?.schemaVersion !== 1) return defaults;
    return {
      schemaVersion: 1,
      language: value.language === 'ta' || value.language === 'en' || value.language === 'dual' ? value.language : defaults.language,
      displaySize: value.displaySize === 'normal' || value.displaySize === 'large' || value.displaySize === 'extra-large' ? value.displaySize : defaults.displaySize,
      iconSize: value.iconSize === 'normal' || value.iconSize === 'large' || value.iconSize === 'extra-large' ? value.iconSize : defaults.iconSize,
      highContrast: value.highContrast === true,
      reducedMotion: value.reducedMotion === true,
    };
  } catch {
    return defaults;
  }
}

type MessageValues = Record<string, string | number>;

function format(copy: string, values: MessageValues = {}) {
  return copy.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}

function messageId(copy: string) {
  return copy.trim().toLowerCase().replace(/[:：]$/, '');
}

const Context = createContext<{
  preferences: Preferences;
  update: (patch: Partial<Omit<Preferences, 'schemaVersion'>>) => void;
  t: (copy: string, values?: MessageValues) => string;
  label: (copy: string, values?: MessageValues) => string;
} | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(loadPreferences);
  const { language, displaySize, iconSize, highContrast, reducedMotion } = preferences;

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = language === 'en' ? 'en-LK' : 'ta-LK';
    root.style.setProperty('--ui-scale', String(scales[displaySize]));
    root.style.setProperty('--icon-ratio', String(scales[iconSize] / scales[displaySize]));
    root.dataset.contrast = highContrast ? 'high' : 'normal';
    root.dataset.motion = reducedMotion ? 'reduce' : 'system';
  }, [language, displaySize, iconSize, highContrast, reducedMotion]);

  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(preferences)); } catch { /* Preferences still work in memory. */ }
  }, [preferences]);

  function t(copy: string, values?: MessageValues) {
    const id = messageId(copy);
    const translated = (language === 'en' ? english[id] : tamil[id]) ?? english[id] ?? copy.trim();
    const punctuation = copy.trim().endsWith(':') && !translated.endsWith(':') ? ':' : '';
    return format(translated + punctuation, values);
  }

  function label(copy: string, values?: MessageValues) {
    const primary = t(copy, values);
    const secondary = format(english[messageId(copy)] ?? copy, values);
    return language === 'dual' && primary !== secondary ? `${primary} · ${secondary}` : primary;
  }

  return <Context.Provider value={{ preferences, update: (patch) => setPreferences((current) => ({ ...current, ...patch })), t, label }}>{children}</Context.Provider>;
}

export function usePreferences() {
  const context = useContext(Context);
  if (!context) throw new Error('PreferencesProvider is required.');
  return context;
}

export function LocalizedLabel({ copy }: { copy: string }) {
  const { preferences: { language }, t } = usePreferences();
  const primary = t(copy);
  const secondary = english[messageId(copy)] ?? copy;
  return <span className="localized-label">{primary}{language === 'dual' && primary !== secondary && <small lang="en-LK">{secondary}</small>}</span>;
}
