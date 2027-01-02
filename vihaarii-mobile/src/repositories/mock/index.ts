import Constants from 'expo-constants';
import {
  ALL_PLACES,
  createDemoFlights,
  createDemoHotels,
  DEMO_ACCOUNT,
  DEMO_VERIFICATION_CODE,
  DESTINATIONS,
} from '@/fixtures/data';
import type {
  DemoScenario,
  Destination,
  FlightOption,
  HotelOption,
  Place,
  Trip,
  TripRequirements,
  UserAccount,
} from '@/models';
import { computeSuggestedAllocation } from '@/utils/currency';
import { addDaysToCalendarDate, calendarDaysBetween } from '@/utils/dates';
import { createLocalId } from '@/utils/id';

export const IS_DEMO_MODE_ENABLED: boolean =
  Constants.expoConfig?.extra?.demoModeEnabled !== false;

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        reject(new Error('Operation canceled'));
        return;
      }
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new Error('Operation canceled'));
        },
        { once: true }
      );
    }
  });
}

function assertDemoAllowed(): void {
  if (!IS_DEMO_MODE_ENABLED) {
    throw new Error('This feature requires a connected service in production builds.');
  }
}

function getDelay(scenario: DemoScenario): number {
  return scenario === 'slow' ? 1800 : 280;
}

export class MockAuthRepository {
  async login(
    email: string,
    _password: string,
    scenario: DemoScenario
  ): Promise<{ status: 'verified'; user: UserAccount } | { status: 'pending'; email: string }> {
    assertDemoAllowed();
    await wait(getDelay(scenario));
    if (scenario === 'failure') {
      throw new Error('Simulated login error. Check your details and try again.');
    }
    const normalized = email.trim().toLowerCase();
    if (normalized.includes('pending')) {
      return { status: 'pending', email: normalized };
    }
    if (normalized.includes('invalid')) {
      throw new Error('Invalid email or password (demo simulation).');
    }
    return {
      status: 'verified',
      user: {
        ...DEMO_ACCOUNT,
        email: normalized || DEMO_ACCOUNT.email,
      },
    };
  }

  async register(name: string, email: string, scenario: DemoScenario): Promise<{ email: string }> {
    assertDemoAllowed();
    await wait(getDelay(scenario));
    if (scenario === 'failure') {
      throw new Error('Unable to create account right now (simulated failure).');
    }
    const normalized = email.trim().toLowerCase();
    if (normalized === 'taken@vihaarii.example') {
      throw new Error('An account with this demo email already exists.');
    }
    return { email: normalized };
  }

  async verifyEmail(email: string, code: string, scenario: DemoScenario): Promise<UserAccount> {
    assertDemoAllowed();
    await wait(getDelay(scenario));
    if (scenario === 'failure') {
      throw new Error('Verification service unavailable (simulated).');
    }
    if (code.trim() === '000000') {
      throw new Error('This verification code has expired. Request a new code.');
    }
    if (code.trim() !== DEMO_VERIFICATION_CODE) {
      throw new Error(`Invalid demo code. Use ${DEMO_VERIFICATION_CODE} in development.`);
    }
    return {
      ...DEMO_ACCOUNT,
      email: email.trim().toLowerCase(),
      emailVerified: true,
    };
  }

  async requestPasswordReset(_email: string, scenario: DemoScenario): Promise<void> {
    assertDemoAllowed();
    await wait(getDelay(scenario));
    if (scenario === 'failure') {
      throw new Error('Simulated error while requesting reset link.');
    }
  }
}

export class MockExploreRepository {
  async listDestinations(
    query: string,
    interest: string | null,
    scenario: DemoScenario
  ): Promise<Destination[]> {
    assertDemoAllowed();
    await wait(getDelay(scenario));
    if (scenario === 'failure') {
      throw new Error('Unable to load destinations (simulated failure).');
    }
    if (scenario === 'empty') {
      return [];
    }
    const q = query.trim().toLowerCase();
    return DESTINATIONS.filter((d) => {
      const matchesInterest = !interest || d.interests.includes(interest as Destination['interests'][number]);
      const matchesQuery =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.country.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q) ||
        d.tagline.toLowerCase().includes(q);
      return matchesInterest && matchesQuery;
    });
  }

  async getDestination(id: string, scenario: DemoScenario): Promise<Destination | null> {
    assertDemoAllowed();
    await wait(scenario === 'slow' ? 1200 : 120);
    if (scenario === 'failure') {
      throw new Error('Failed to load destination details (simulated).');
    }
    return DESTINATIONS.find((d) => d.id === id) ?? null;
  }

  async getPlace(id: string): Promise<Place | null> {
    assertDemoAllowed();
    await wait(80);
    return ALL_PLACES.find((p) => p.id === id) ?? null;
  }
}

export class MockPlannerRepository {
  async sendPrompt(
    prompt: string,
    scenario: DemoScenario,
    signal?: AbortSignal
  ): Promise<{ reply: string; requirementPreview?: Partial<TripRequirements> }> {
    assertDemoAllowed();
    await wait(getDelay(scenario), signal);
    if (scenario === 'failure') {
      throw new Error('Planner assistant timed out (simulated). Your message is saved — tap retry.');
    }
    const lower = prompt.toLowerCase();
    if (lower.includes('munnar') || lower.includes('kerala')) {
      return {
        reply:
          'Great choice! A relaxed Kerala escape fits well with tea estates and backwaters. I drafted Munnar & Alleppey below — please confirm dates and budget before I build options.',
        requirementPreview: {
          destination: 'Munnar & Alleppey',
          destinationId: 'dest-munnar',
          totalBudgetMinor: 3800000,
          timezone: 'Asia/Kolkata',
          tripType: 'leisure',
        },
      };
    }
    if (lower.includes('jaipur')) {
      return {
        reply:
          'I drafted a heritage-focused Jaipur trip. Let’s double-check your traveler count, travel dates, and budget split next.',
        requirementPreview: {
          destination: 'Jaipur',
          destinationId: 'dest-jaipur',
          adults: 1,
          totalBudgetMinor: 2500000,
          timezone: 'Asia/Kolkata',
          tripType: 'solo',
        },
      };
    }
    if (lower.includes('flexible')) {
      return {
        reply:
          'I’d love to help narrow that down! Could you share your preferred destination, rough travel dates, number of travelers, and an approximate budget?',
      };
    }
    return {
      reply:
        'Awesome — I prepared a starter requirement card for Kyoto & Tokyo with food and culture highlights. Review dates, travelers, and budget next.',
      requirementPreview: {
        destination: 'Kyoto & Tokyo',
        destinationId: 'dest-japan',
        totalBudgetMinor: 18000000,
        timezone: 'Asia/Tokyo',
        preferences: ['culture', 'food', 'nature'],
      },
    };
  }

  async generatePlan(
    requirements: TripRequirements,
    scenario: DemoScenario,
    onStage: (stageIndex: number) => void,
    signal?: AbortSignal
  ): Promise<{ trip: Trip; flights: FlightOption[]; hotels: HotelOption[] }> {
    assertDemoAllowed();
    const stepDelay = scenario === 'slow' ? 1100 : 450;

    onStage(0);
    await wait(stepDelay, signal);
    onStage(1);
    await wait(stepDelay, signal);

    if (scenario === 'failure') {
      throw new Error('Simulated generation failure while comparing options. Please retry.');
    }

    onStage(2);
    await wait(stepDelay, signal);

    const nights = Math.max(1, calendarDaysBetween(requirements.startDate, requirements.endDate));
    const flights = scenario === 'empty' ? [] : createDemoFlights(requirements.startDate);
    const hotels =
      scenario === 'empty' || scenario === 'partial'
        ? []
        : createDemoHotels(requirements.startDate, nights);

    const destMatch = DESTINATIONS.find(
      (d) =>
        d.id === requirements.destinationId ||
        d.name.toLowerCase() === requirements.destination.toLowerCase()
    );

    const totalDays = Math.min(14, Math.max(1, nights + 1));
    const samplePlaces = destMatch?.samplePlaces ?? [];

    const days = Array.from({ length: totalDays }, (_, i) => {
      const dateLocal = addDaysToCalendarDate(requirements.startDate, i);
      const place = samplePlaces[i % Math.max(1, samplePlaces.length)];
      return {
        id: createLocalId(`day-${i + 1}`),
        dayNumber: i + 1,
        dateLocal,
        title:
          i === 0
            ? `Arrival in ${requirements.destination}`
            : i === totalDays - 1
            ? 'Relaxed Departure & Souvenirs'
            : place
            ? `Explore ${place.neighborhood}`
            : `Discover ${requirements.destination}`,
        summary: 'Generated demo itinerary — edit times and order freely.',
        activities:
          place && scenario !== 'empty'
            ? [
                {
                  id: createLocalId('act'),
                  title: place.name,
                  category: place.category,
                  startTime: '09:30',
                  endTime: '11:30',
                  durationMinutes: place.durationMinutes,
                  locationName: place.neighborhood,
                  address: place.address,
                  description: place.description,
                  estimatedCostMinor: place.estimatedCostMinor,
                  currency: requirements.currency,
                  completed: false,
                  coordinates: place.coordinates,
                  placeId: place.id,
                },
                {
                  id: createLocalId('act'),
                  title: 'Neighborhood Lunch Stop',
                  category: 'dining' as const,
                  startTime: '12:30',
                  endTime: '13:45',
                  durationMinutes: 75,
                  locationName: place.neighborhood,
                  estimatedCostMinor: 160000,
                  currency: requirements.currency,
                  completed: false,
                },
              ]
            : [],
      };
    });

    const missingSections: ('flight' | 'hotel' | 'activities')[] = [];
    if (flights.length === 0) missingSections.push('flight');
    if (hotels.length === 0) missingSections.push('hotel');
    if (days.every((d) => d.activities.length === 0)) missingSections.push('activities');

    const trip: Trip = {
      id: createLocalId('trip'),
      title: `${requirements.destination} Plan`,
      destination: requirements.destination,
      destinationId: destMatch?.id,
      country: destMatch?.country ?? 'Demo',
      timezone: destMatch?.timezone ?? requirements.timezone,
      coverImageUrl: destMatch?.imageUrl,
      startDate: requirements.startDate,
      endDate: requirements.endDate,
      adults: requirements.adults,
      children: requirements.children,
      currency: requirements.currency,
      totalBudgetMinor: requirements.totalBudgetMinor,
      budgetAllocation: computeSuggestedAllocation(requirements.totalBudgetMinor),
      status: 'upcoming',
      revision: 1,
      isPartial: missingSections.length > 0,
      missingSections,
      isDemo: true,
      savedAt: Date.now(),
      selectedFlight: flights[0],
      selectedHotel: hotels[0],
      days,
    };

    return { trip, flights, hotels };
  }
}

export const authRepository = new MockAuthRepository();
export const exploreRepository = new MockExploreRepository();
export const plannerRepository = new MockPlannerRepository();
