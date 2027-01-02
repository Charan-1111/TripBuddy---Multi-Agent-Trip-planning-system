import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DemoScenario, ReminderItem, TravelDNA, UserAccount } from '@/models';
import type { ThemeMode } from '@/theme';

const STORAGE_KEYS = {
  theme: 'vihaarii.theme.v1',
  session: 'vihaarii.demo-session.v1',
  travelDna: 'vihaarii.travel-dna.v1',
  scenario: 'vihaarii.demo-scenario.v1',
  reminders: 'vihaarii.reminders.v1',
  lastSafeRoute: 'vihaarii.last-route.v1',
  onboardingDone: 'vihaarii.onboarding-done.v1',
} as const;

export interface PersistedAppData {
  themeMode: ThemeMode;
  session: UserAccount | null;
  travelDNA: TravelDNA | null;
  scenario: DemoScenario;
  onboardingDone: boolean;
  reminders: ReminderItem[];
  lastSafeRoute: string | null;
}

const DEFAULT_DATA: PersistedAppData = {
  themeMode: 'system',
  session: null,
  travelDNA: null,
  scenario: 'success',
  onboardingDone: false,
  reminders: [],
  lastSafeRoute: null,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function loadPersistedAppData(): Promise<PersistedAppData> {
  try {
    const entries = await AsyncStorage.multiGet(Object.values(STORAGE_KEYS));
    const map = new Map(entries);
    const themeRaw = map.get(STORAGE_KEYS.theme);
    const themeMode: ThemeMode =
      themeRaw === 'light' || themeRaw === 'dark' || themeRaw === 'system'
        ? themeRaw
        : 'system';

    const scenarioRaw = map.get(STORAGE_KEYS.scenario);
    const scenario: DemoScenario =
      scenarioRaw === 'success' ||
      scenarioRaw === 'slow' ||
      scenarioRaw === 'empty' ||
      scenarioRaw === 'partial' ||
      scenarioRaw === 'failure'
        ? scenarioRaw
        : 'success';

    return {
      themeMode,
      session: safeParse<UserAccount | null>(map.get(STORAGE_KEYS.session) ?? null, null),
      travelDNA: safeParse<TravelDNA | null>(map.get(STORAGE_KEYS.travelDna) ?? null, null),
      scenario,
      onboardingDone: map.get(STORAGE_KEYS.onboardingDone) === 'true',
      reminders: safeParse<ReminderItem[]>(map.get(STORAGE_KEYS.reminders) ?? null, []),
      lastSafeRoute: map.get(STORAGE_KEYS.lastSafeRoute) ?? null,
    };
  } catch {
    return DEFAULT_DATA;
  }
}

export async function saveThemeMode(mode: ThemeMode): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.theme, mode);
}

export async function saveDemoSession(user: UserAccount | null): Promise<void> {
  if (!user) {
    await AsyncStorage.removeItem(STORAGE_KEYS.session);
    return;
  }
  await AsyncStorage.setItem(STORAGE_KEYS.session, JSON.stringify(user));
}

export async function saveTravelDNA(dna: TravelDNA | null): Promise<void> {
  if (!dna) {
    await AsyncStorage.removeItem(STORAGE_KEYS.travelDna);
    return;
  }
  await AsyncStorage.setItem(STORAGE_KEYS.travelDna, JSON.stringify(dna));
}

export async function saveOnboardingDone(done: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.onboardingDone, done ? 'true' : 'false');
}

export async function saveDemoScenario(scenario: DemoScenario): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.scenario, scenario);
}

export async function saveReminders(reminders: ReminderItem[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(reminders));
}

export async function clearAccountScopedData(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEYS.session,
    STORAGE_KEYS.travelDna,
    STORAGE_KEYS.onboardingDone,
    STORAGE_KEYS.reminders,
    STORAGE_KEYS.lastSafeRoute,
  ]);
}
