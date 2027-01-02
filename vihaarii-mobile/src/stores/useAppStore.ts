import { create } from 'zustand';
import { createDefaultRequirements, createSeedTrips } from '@/fixtures/data';
import type {
  ActivityItem,
  BudgetAllocation,
  DemoScenario,
  DownloadedSnapshot,
  FlightOption,
  GenerationStage,
  HotelOption,
  PlannerDraft,
  PlannerMessage,
  PlannerStatus,
  ReminderItem,
  TravelDNA,
  Trip,
  TripRequirements,
  UserAccount,
} from '@/models';
import { cancelScheduledReminder } from '@/native';
import {
  clearAllOfflineSnapshots,
  listOfflineSnapshots,
  removeOfflineSnapshot,
  saveOfflineSnapshot,
} from '@/storage/offlineDb';
import {
  clearAccountScopedData,
  loadPersistedAppData,
  saveDemoScenario,
  saveDemoSession,
  saveOnboardingDone,
  saveReminders,
  saveThemeMode,
  saveTravelDNA,
} from '@/storage/preferences';
import type { ThemeMode } from '@/theme';
import { computeSuggestedAllocation } from '@/utils/currency';
import { createLocalId } from '@/utils/id';

const INITIAL_STAGES: GenerationStage[] = [
  { id: 'requirements', label: 'Reviewing requirements', detail: 'Checking dates, budget, and traveler count', status: 'pending' },
  { id: 'options', label: 'Comparing sample options', detail: 'Matching flight and stay profiles', status: 'pending' },
  { id: 'itinerary', label: 'Building day-by-day timeline', detail: 'Organizing activities in trip-local time', status: 'pending' },
];

function createEmptyDraft(prefill?: Partial<TripRequirements>): PlannerDraft {
  const requirements: TripRequirements = {
    ...createDefaultRequirements(),
    ...prefill,
  };
  return {
    id: createLocalId('draft'),
    operationId: createLocalId('op'),
    status: 'draft',
    messages: [
      {
        id: 'msg-welcome',
        role: 'assistant',
        text: 'Tell me where you want to go, your dates, traveler count, and approximate budget. I will simulate a tailored plan you can edit step by step.',
        createdAt: Date.now(),
      },
    ],
    requirements,
    budgetAllocation: computeSuggestedAllocation(requirements.totalBudgetMinor),
    stages: INITIAL_STAGES.map((s) => ({ ...s })),
    flightOptions: [],
    hotelOptions: [],
    updatedAt: Date.now(),
  };
}

interface AppState {
  hydrated: boolean;
  themeMode: ThemeMode;
  scenario: DemoScenario;
  session: UserAccount | null;
  pendingVerificationEmail: string | null;
  travelDNA: TravelDNA | null;
  onboardingDone: boolean;
  savedDestinationIds: string[];
  trips: Trip[];
  snapshots: Record<string, DownloadedSnapshot>;
  reminders: ReminderItem[];
  draft: PlannerDraft;
  offlinePreview: boolean;

  hydrate: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setScenario: (scenario: DemoScenario) => Promise<void>;
  setOfflinePreview: (enabled: boolean) => void;

  // Auth & onboarding
  setSession: (user: UserAccount | null) => Promise<void>;
  setPendingVerificationEmail: (email: string | null) => void;
  setTravelDNA: (dna: TravelDNA) => Promise<void>;
  completeOnboarding: (dna?: TravelDNA) => Promise<void>;
  signOutAndResetLocal: () => Promise<void>;

  // Destinations
  toggleSaveDestination: (id: string) => void;

  // Planner
  resetDraft: (prefill?: Partial<TripRequirements>) => void;
  setPlannerStatus: (status: PlannerStatus) => void;
  addPlannerMessage: (msg: PlannerMessage) => void;
  updateRequirements: (patch: Partial<TripRequirements>) => void;
  updateBudgetAllocation: (allocation: BudgetAllocation) => void;
  resetSuggestedBudget: () => void;
  startGeneration: () => string;
  updateGenerationStage: (operationId: string, activeIndex: number) => void;
  completeGeneration: (
    operationId: string,
    payload: { trip: Trip; flights: FlightOption[]; hotels: HotelOption[] }
  ) => void;
  failGeneration: (operationId: string, message: string) => void;
  cancelGeneration: () => void;
  selectFlightForDraft: (flight: FlightOption) => void;
  selectHotelForDraft: (hotel: HotelOption) => void;
  saveDraftTrip: () => Trip | null;

  // Trips & Activities
  updateTrip: (tripId: string, updater: (trip: Trip) => Trip) => void;
  renameTrip: (tripId: string, title: string) => void;
  archiveTrip: (tripId: string) => void;
  deleteTrip: (tripId: string) => Promise<void>;
  toggleActivityComplete: (tripId: string, dayId: string, activityId: string) => void;
  updateActivity: (tripId: string, dayId: string, activity: ActivityItem) => void;
  addActivityToDay: (tripId: string, dayId: string, activity: ActivityItem) => void;
  deleteActivity: (tripId: string, dayId: string, activityId: string) => Promise<void>;
  moveActivity: (tripId: string, dayId: string, activityId: string, direction: 'up' | 'down') => void;

  // Offline snapshots
  downloadTripSnapshot: (tripId: string) => Promise<DownloadedSnapshot>;
  removeTripSnapshot: (tripId: string) => Promise<void>;
  clearAllSnapshots: () => Promise<void>;

  // Reminders
  addReminder: (reminder: ReminderItem) => Promise<void>;
  toggleReminderEnabled: (id: string) => Promise<void>;
  markReminderRead: (id: string) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  themeMode: 'system',
  scenario: 'success',
  session: null,
  pendingVerificationEmail: null,
  travelDNA: null,
  onboardingDone: false,
  savedDestinationIds: ['dest-japan'],
  trips: createSeedTrips(),
  snapshots: {},
  reminders: [],
  draft: createEmptyDraft(),
  offlinePreview: false,

  hydrate: async () => {
    const [persisted, offlineList] = await Promise.all([
      loadPersistedAppData(),
      listOfflineSnapshots().catch(() => [] as DownloadedSnapshot[]),
    ]);
    const snapshots: Record<string, DownloadedSnapshot> = {};
    for (const snap of offlineList) {
      snapshots[snap.tripId] = snap;
    }
    set({
      hydrated: true,
      themeMode: persisted.themeMode,
      scenario: persisted.scenario,
      session: persisted.session,
      travelDNA: persisted.travelDNA,
      onboardingDone: persisted.onboardingDone,
      reminders: persisted.reminders,
      snapshots,
    });
  },

  setThemeMode: async (mode) => {
    set({ themeMode: mode });
    await saveThemeMode(mode);
  },

  setScenario: async (scenario) => {
    set({ scenario });
    await saveDemoScenario(scenario);
  },

  setOfflinePreview: (enabled) => set({ offlinePreview: enabled }),

  setSession: async (user) => {
    set({ session: user });
    await saveDemoSession(user);
  },

  setPendingVerificationEmail: (email) => set({ pendingVerificationEmail: email }),

  setTravelDNA: async (dna) => {
    set({ travelDNA: dna });
    await saveTravelDNA(dna);
  },

  completeOnboarding: async (dna) => {
    if (dna) {
      set({ travelDNA: dna, onboardingDone: true });
      await Promise.all([saveTravelDNA(dna), saveOnboardingDone(true)]);
    } else {
      set({ onboardingDone: true });
      await saveOnboardingDone(true);
    }
  },

  signOutAndResetLocal: async () => {
    const { reminders } = get();
    await Promise.all(reminders.map((r) => cancelScheduledReminder(r.notificationId)));
    await Promise.all([clearAccountScopedData(), clearAllOfflineSnapshots()]);
    set({
      session: null,
      pendingVerificationEmail: null,
      travelDNA: null,
      onboardingDone: false,
      savedDestinationIds: [],
      reminders: [],
      snapshots: {},
      trips: createSeedTrips(),
      draft: createEmptyDraft(),
      offlinePreview: false,
    });
  },

  toggleSaveDestination: (id) =>
    set((state) => {
      const exists = state.savedDestinationIds.includes(id);
      return {
        savedDestinationIds: exists
          ? state.savedDestinationIds.filter((item) => item !== id)
          : [...state.savedDestinationIds, id],
      };
    }),

  resetDraft: (prefill) => set({ draft: createEmptyDraft(prefill) }),

  setPlannerStatus: (status) =>
    set((state) => ({ draft: { ...state.draft, status, updatedAt: Date.now() } })),

  addPlannerMessage: (msg) =>
    set((state) => ({
      draft: {
        ...state.draft,
        messages: [...state.draft.messages, msg],
        updatedAt: Date.now(),
      },
    })),

  updateRequirements: (patch) =>
    set((state) => {
      const nextRequirements = { ...state.draft.requirements, ...patch };
      const budgetChanged =
        patch.totalBudgetMinor !== undefined &&
        patch.totalBudgetMinor !== state.draft.requirements.totalBudgetMinor;
      return {
        draft: {
          ...state.draft,
          requirements: nextRequirements,
          budgetAllocation: budgetChanged
            ? computeSuggestedAllocation(nextRequirements.totalBudgetMinor)
            : state.draft.budgetAllocation,
          updatedAt: Date.now(),
        },
      };
    }),

  updateBudgetAllocation: (allocation) =>
    set((state) => ({
      draft: { ...state.draft, budgetAllocation: allocation, updatedAt: Date.now() },
    })),

  resetSuggestedBudget: () =>
    set((state) => ({
      draft: {
        ...state.draft,
        budgetAllocation: computeSuggestedAllocation(state.draft.requirements.totalBudgetMinor),
        updatedAt: Date.now(),
      },
    })),

  startGeneration: () => {
    const operationId = createLocalId('op');
    set((state) => ({
      draft: {
        ...state.draft,
        operationId,
        status: 'generating',
        errorMessage: undefined,
        stages: INITIAL_STAGES.map((s) => ({ ...s })),
        updatedAt: Date.now(),
      },
    }));
    return operationId;
  },

  updateGenerationStage: (operationId, activeIndex) =>
    set((state) => {
      if (state.draft.operationId !== operationId || state.draft.status !== 'generating') {
        return state;
      }
      return {
        draft: {
          ...state.draft,
          stages: state.draft.stages.map((stage, idx) => ({
            ...stage,
            status: idx < activeIndex ? 'done' : idx === activeIndex ? 'active' : 'pending',
          })),
        },
      };
    }),

  completeGeneration: (operationId, payload) =>
    set((state) => {
      // Ignore stale callbacks from canceled or superseded generation runs.
      if (state.draft.operationId !== operationId || state.draft.status !== 'generating') {
        return state;
      }
      return {
        draft: {
          ...state.draft,
          status: 'results',
          stages: state.draft.stages.map((s) => ({ ...s, status: 'done' })),
          resultTrip: {
            ...payload.trip,
            budgetAllocation: state.draft.budgetAllocation,
          },
          flightOptions: payload.flights,
          hotelOptions: payload.hotels,
          updatedAt: Date.now(),
        },
      };
    }),

  failGeneration: (operationId, message) =>
    set((state) => {
      if (state.draft.operationId !== operationId) return state;
      return {
        draft: {
          ...state.draft,
          status: 'failed',
          errorMessage: message,
          stages: state.draft.stages.map((s) =>
            s.status === 'active' ? { ...s, status: 'failed' } : s
          ),
          updatedAt: Date.now(),
        },
      };
    }),

  cancelGeneration: () =>
    set((state) => ({
      draft: {
        ...state.draft,
        operationId: createLocalId('op-canceled'),
        status: 'canceled',
        updatedAt: Date.now(),
      },
    })),

  selectFlightForDraft: (flight) =>
    set((state) => ({
      draft: {
        ...state.draft,
        resultTrip: state.draft.resultTrip
          ? { ...state.draft.resultTrip, selectedFlight: flight, revision: state.draft.resultTrip.revision + 1 }
          : undefined,
      },
    })),

  selectHotelForDraft: (hotel) =>
    set((state) => ({
      draft: {
        ...state.draft,
        resultTrip: state.draft.resultTrip
          ? { ...state.draft.resultTrip, selectedHotel: hotel, revision: state.draft.resultTrip.revision + 1 }
          : undefined,
      },
    })),

  saveDraftTrip: () => {
    const result = get().draft.resultTrip;
    if (!result) return null;
    const savedTrip: Trip = { ...result, status: 'upcoming', savedAt: Date.now() };
    set((state) => ({
      trips: [savedTrip, ...state.trips.filter((t) => t.id !== savedTrip.id)],
      draft: { ...state.draft, status: 'saved', resultTrip: savedTrip, updatedAt: Date.now() },
    }));
    return savedTrip;
  },

  updateTrip: (tripId, updater) =>
    set((state) => ({
      trips: state.trips.map((t) =>
        t.id === tripId ? { ...updater(t), revision: t.revision + 1, savedAt: Date.now() } : t
      ),
    })),

  renameTrip: (tripId, title) =>
    get().updateTrip(tripId, (t) => ({ ...t, title: title.trim() || t.title })),

  archiveTrip: (tripId) =>
    get().updateTrip(tripId, (t) => ({ ...t, status: 'archived' })),

  deleteTrip: async (tripId) => {
    const related = get().reminders.filter((r) => r.tripId === tripId);
    await Promise.all(related.map((r) => cancelScheduledReminder(r.notificationId)));
    await removeOfflineSnapshot(tripId).catch(() => undefined);
    const nextReminders = get().reminders.filter((r) => r.tripId !== tripId);
    await saveReminders(nextReminders);
    set((state) => {
      const nextSnapshots = { ...state.snapshots };
      delete nextSnapshots[tripId];
      return {
        trips: state.trips.filter((t) => t.id !== tripId),
        snapshots: nextSnapshots,
        reminders: nextReminders,
      };
    });
  },

  toggleActivityComplete: (tripId, dayId, activityId) =>
    get().updateTrip(tripId, (trip) => ({
      ...trip,
      days: trip.days.map((day) =>
        day.id !== dayId
          ? day
          : {
              ...day,
              activities: day.activities.map((a) =>
                a.id === activityId ? { ...a, completed: !a.completed } : a
              ),
            }
      ),
    })),

  updateActivity: (tripId, dayId, updated) =>
    get().updateTrip(tripId, (trip) => ({
      ...trip,
      days: trip.days.map((day) =>
        day.id !== dayId
          ? day
          : {
              ...day,
              activities: day.activities.map((a) => (a.id === updated.id ? updated : a)),
            }
      ),
    })),

  addActivityToDay: (tripId, dayId, activity) =>
    get().updateTrip(tripId, (trip) => ({
      ...trip,
      days: trip.days.map((day) =>
        day.id !== dayId ? day : { ...day, activities: [...day.activities, activity] }
      ),
    })),

  deleteActivity: async (tripId, dayId, activityId) => {
    const matchingReminders = get().reminders.filter(
      (r) => r.tripId === tripId && r.activityId === activityId
    );
    await Promise.all(matchingReminders.map((r) => cancelScheduledReminder(r.notificationId)));
    const nextReminders = get().reminders.filter(
      (r) => !(r.tripId === tripId && r.activityId === activityId)
    );
    await saveReminders(nextReminders);
    set({ reminders: nextReminders });

    get().updateTrip(tripId, (trip) => ({
      ...trip,
      days: trip.days.map((day) =>
        day.id !== dayId
          ? day
          : { ...day, activities: day.activities.filter((a) => a.id !== activityId) }
      ),
    }));
  },

  moveActivity: (tripId, dayId, activityId, direction) =>
    get().updateTrip(tripId, (trip) => ({
      ...trip,
      days: trip.days.map((day) => {
        if (day.id !== dayId) return day;
        const idx = day.activities.findIndex((a) => a.id === activityId);
        if (idx === -1) return day;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= day.activities.length) return day;
        const next = [...day.activities];
        const [item] = next.splice(idx, 1);
        next.splice(targetIdx, 0, item);
        return { ...day, activities: next };
      }),
    })),

  downloadTripSnapshot: async (tripId) => {
    const trip = get().trips.find((t) => t.id === tripId);
    if (!trip) {
      throw new Error('Trip not found locally.');
    }
    const snapshot = await saveOfflineSnapshot(trip);
    set((state) => ({
      snapshots: { ...state.snapshots, [tripId]: snapshot },
    }));
    return snapshot;
  },

  removeTripSnapshot: async (tripId) => {
    await removeOfflineSnapshot(tripId);
    set((state) => {
      const next = { ...state.snapshots };
      delete next[tripId];
      return { snapshots: next };
    });
  },

  clearAllSnapshots: async () => {
    await clearAllOfflineSnapshots();
    set({ snapshots: {} });
  },

  addReminder: async (reminder) => {
    // Prevent duplicate reminders for the same trip+activity by replacing any existing one.
    const existing = get().reminders.find(
      (r) => r.tripId === reminder.tripId && r.activityId === reminder.activityId
    );
    if (existing) {
      await cancelScheduledReminder(existing.notificationId);
    }
    const next = [
      reminder,
      ...get().reminders.filter(
        (r) => !(r.tripId === reminder.tripId && r.activityId === reminder.activityId)
      ),
    ];
    set({ reminders: next });
    await saveReminders(next);
  },

  toggleReminderEnabled: async (id) => {
    const target = get().reminders.find((r) => r.id === id);
    if (target?.enabled) {
      await cancelScheduledReminder(target.notificationId);
    }
    const next = get().reminders.map((r) =>
      r.id === id ? { ...r, enabled: !r.enabled } : r
    );
    set({ reminders: next });
    await saveReminders(next);
  },

  markReminderRead: async (id) => {
    const next = get().reminders.map((r) => (r.id === id ? { ...r, read: true } : r));
    set({ reminders: next });
    await saveReminders(next);
  },

  deleteReminder: async (id) => {
    const target = get().reminders.find((r) => r.id === id);
    if (target) await cancelScheduledReminder(target.notificationId);
    const next = get().reminders.filter((r) => r.id !== id);
    set({ reminders: next });
    await saveReminders(next);
  },
}));
