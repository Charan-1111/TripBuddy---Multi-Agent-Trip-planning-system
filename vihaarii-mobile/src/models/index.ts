// Presentation-only UI models. Not a backend API contract.

export type ViewState<T> =
  | { kind: 'loading' }
  | { kind: 'ready'; value: T; savedAt?: number }
  | { kind: 'empty' }
  | { kind: 'error'; message: string; retryable: boolean };

export type DemoScenario = 'success' | 'slow' | 'empty' | 'partial' | 'failure';

export type CurrencyCode = 'INR' | 'USD' | 'JPY' | 'EUR';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  isDemo: boolean;
  createdAt: string;
}

export type TripPace = 'relaxed' | 'balanced' | 'packed';
export type BudgetStyle = 'shoestring' | 'moderate' | 'comfort' | 'luxury';

export type InterestCategory =
  | 'culture'
  | 'food'
  | 'nature'
  | 'city'
  | 'wellness'
  | 'adventure'
  | 'shopping'
  | 'history';

export interface TravelDNA {
  interests: InterestCategory[];
  pace: TripPace;
  budgetStyle: BudgetStyle;
  dietaryPreferences: string[];
  accessibilityNeeds: string[];
  completedAt?: string;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Place {
  id: string;
  destinationId: string;
  name: string;
  category: InterestCategory;
  neighborhood: string;
  address: string;
  description?: string;
  openingHours?: string; // undefined => unknown (never displayed as open)
  estimatedCostMinor?: number;
  currency: CurrencyCode;
  durationMinutes: number;
  imageUrl?: string;
  coordinates?: Coordinates;
  attribution?: string;
}

export interface Destination {
  id: string;
  name: string;
  country: string;
  region: string;
  tagline: string;
  overview?: string;
  bestSeason?: string;
  dailyBudgetMinor?: number;
  currency: CurrencyCode;
  timezone: string;
  interests: InterestCategory[];
  imageUrl?: string;
  attribution?: string;
  coordinates: Coordinates;
  featured: boolean;
  samplePlaces: Place[];
}

export type TripType = 'leisure' | 'family' | 'solo' | 'couple' | 'workation' | 'adventure';

export interface TripRequirements {
  origin: string;
  destination: string;
  destinationId?: string;
  startDate: string; // YYYY-MM-DD (trip-local calendar date)
  endDate: string; // YYYY-MM-DD (trip-local calendar date)
  isOneWay?: boolean;
  adults: number;
  children: number;
  currency: CurrencyCode;
  totalBudgetMinor: number; // integer minor units (e.g. paise / cents)
  tripType: TripType;
  preferences: string[];
  timezone: string;
}

export interface BudgetAllocation {
  flightsMinor: number;
  staysMinor: number;
  foodMinor: number;
  activitiesMinor: number;
  localTransportMinor: number;
  reserveMinor: number;
}

export type PlannerStatus =
  | 'draft'
  | 'clarification'
  | 'requirementsConfirmed'
  | 'budgetConfirmed'
  | 'generating'
  | 'results'
  | 'failed'
  | 'canceled'
  | 'editing'
  | 'saved';

export interface PlannerMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  createdAt: number;
  error?: boolean;
  retryPayload?: string;
  requirementPreview?: Partial<TripRequirements>;
}

export interface GenerationStage {
  id: string;
  label: string;
  detail: string;
  status: 'pending' | 'active' | 'done' | 'failed';
}

export interface FlightSegment {
  airline: string;
  flightNumber: string;
  fromCode: string;
  toCode: string;
  departureLocal: string;
  arrivalLocal: string;
  durationMinutes: number;
}

export interface FlightOption {
  id: string;
  airline: string;
  fromAirport: string;
  fromCode: string;
  toAirport: string;
  toCode: string;
  departureDateLocal: string;
  departureTimeLocal: string;
  arrivalDateLocal: string;
  arrivalTimeLocal: string;
  overnightArrival: boolean;
  durationMinutes: number;
  stops: number;
  cabinClass: 'Economy' | 'Premium Economy' | 'Business';
  baggageInfo?: string; // undefined => unknown, never "0 bags"
  totalPriceMinor: number;
  priceBasis: 'total_all_travelers' | 'per_traveler';
  currency: CurrencyCode;
  quoteAgeLabel: string;
  isStale?: boolean;
  isDemo: boolean;
  segments: FlightSegment[];
}

export interface HotelOption {
  id: string;
  name: string;
  area: string;
  imageUrl?: string;
  rating?: number; // undefined => unknown
  reviewCount?: number;
  checkInLocal: string;
  checkOutLocal: string;
  nights: number;
  occupancyLabel: string;
  roomType: string;
  amenities: string[];
  nightlyPriceMinor: number;
  totalPriceMinor: number;
  taxesIncluded?: boolean; // undefined => unknown taxes
  availabilityStatus: 'available' | 'limited' | 'unconfirmed';
  currency: CurrencyCode;
  isDemo: boolean;
}

export interface ActivityItem {
  id: string;
  title: string;
  category: InterestCategory | 'logistics' | 'dining';
  startTime: string; // HH:mm trip-local
  endTime: string; // HH:mm trip-local
  durationMinutes: number;
  locationName?: string;
  address?: string;
  description?: string;
  estimatedCostMinor?: number;
  currency: CurrencyCode;
  notes?: string;
  privateNotes?: string; // excluded from native sharing by default
  completed: boolean;
  coordinates?: Coordinates;
  placeId?: string;
}

export interface DayPlan {
  id: string;
  dayNumber: number;
  dateLocal: string; // YYYY-MM-DD
  title: string;
  summary?: string;
  activities: ActivityItem[];
}

export type TripStatus = 'draft' | 'upcoming' | 'active' | 'past' | 'archived';

export interface Trip {
  id: string;
  title: string;
  destination: string;
  destinationId?: string;
  country: string;
  timezone: string;
  coverImageUrl?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  adults: number;
  children: number;
  currency: CurrencyCode;
  totalBudgetMinor: number;
  budgetAllocation: BudgetAllocation;
  status: TripStatus;
  revision: number;
  isPartial?: boolean;
  isDemo: boolean;
  savedAt: number;
  notes?: string;
  privateNotes?: string;
  selectedFlight?: FlightOption;
  selectedHotel?: HotelOption;
  missingSections?: ('flight' | 'hotel' | 'activities')[];
  days: DayPlan[];
}

export interface DownloadedSnapshot {
  tripId: string;
  title: string;
  destination: string;
  revision: number;
  sizeBytes: number;
  savedAt: number;
  schemaVersion: number;
  trip: Trip;
}

export interface ReminderItem {
  id: string;
  tripId: string;
  tripTitle: string;
  activityId: string;
  activityTitle: string;
  timezone: string;
  scheduledForIso: string;
  dateLocal: string;
  timeLocal: string;
  enabled: boolean;
  read: boolean;
  notificationId?: string;
}

export interface PlannerDraft {
  id: string;
  operationId: string;
  status: PlannerStatus;
  messages: PlannerMessage[];
  requirements: TripRequirements;
  budgetAllocation: BudgetAllocation;
  stages: GenerationStage[];
  resultTrip?: Trip;
  flightOptions: FlightOption[];
  hotelOptions: HotelOption[];
  errorMessage?: string;
  updatedAt: number;
}
