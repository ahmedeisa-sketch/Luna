export type LunaLanguage = 'ar-EG' | 'en-US' | 'auto';
export type LunaTheme = 'light' | 'midnight';

export interface LunaSettings {
  userName: string;
  language: LunaLanguage;
  temperature: number;
  concise: boolean;
  witty: boolean;
  voiceEnabled: boolean;
  autoRead: boolean;
  voiceRate: number;
  voicePitch: number;
  theme: LunaTheme;
  saveHistory: boolean;
}

export const defaultLunaSettings: LunaSettings = {
  userName: '',
  language: 'ar-EG',
  temperature: 0.9,
  concise: true,
  witty: true,
  voiceEnabled: true,
  autoRead: false,
  voiceRate: 0.95,
  voicePitch: 1.2,
  theme: 'light',
  saveHistory: true,
};

export const LUNA_SETTINGS_KEY = 'lunaSettings';

export function loadLunaSettings(): LunaSettings {
  if (typeof window === 'undefined') return defaultLunaSettings;

  try {
    const stored = localStorage.getItem(LUNA_SETTINGS_KEY);
    if (!stored) return defaultLunaSettings;
    return { ...defaultLunaSettings, ...JSON.parse(stored) };
  } catch {
    return defaultLunaSettings;
  }
}

export function saveLunaSettings(settings: LunaSettings) {
  localStorage.setItem(LUNA_SETTINGS_KEY, JSON.stringify(settings));
  localStorage.setItem('lunaUserName', settings.userName);
  document.documentElement.dataset.lunaTheme = settings.theme;
}

export function applyLunaTheme(theme: LunaTheme) {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.lunaTheme = theme;
  }
}
