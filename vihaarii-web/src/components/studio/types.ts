export type ViewMode = "discover" | "studio" | "trips" | "community" | "account";
export type StudioTab = "itinerary" | "bookings" | "brief" | "collaborate";
export type BookingsSubTab = "flights" | "stays";
export type CollaborateSubTab = "group" | "split";
export type PlannerTab = "chat" | "builder";
export type ThemeMode = "light" | "dark";
export type CurrencyCode =
  | "INR"
  | "USD"
  | "EUR"
  | "GBP"
  | "JPY"
  | "AED"
  | "SGD"
  | "AUD"
  | "THB"
  | "CAD";

export interface AccountTravelPreferences {
  interests?: string[];
  dietary_preference?: string | null;
  sightseeing_pace?: string | null;
  stay_type?: string | null;
  usual_travel_group?: string | null;
  notification_preferences?: {
    email_updates?: boolean;
    whatsapp_updates?: boolean;
  };
}

export interface AccountUserProfile {
  authenticated: boolean;
  name: string;
  email: string;
  mobileNumber?: string;
  travelPreferences?: AccountTravelPreferences | null;
}
export type TripsFilter = "all" | "upcoming" | "past";
export type CommunityFilter = "All" | "Beaches" | "Culture" | "Mountains";

export type ArtworkVariant = "beach" | "temple" | "mountain" | "palace";

export type TripType = "ONE_WAY" | "ROUND_TRIP";
export type CabinClass =
  | "ECONOMY"
  | "PREMIUM_ECONOMY"
  | "BUSINESS"
  | "FIRST";
export type TravelStyle = "BUDGET" | "STANDARD" | "LUXURY";

export interface TravelIntent {
  origin: string | null;
  destination: string | null;
  departure_date: string | null;
  return_date: string | null;
  trip_type: TripType | null;
  adults: number | null;
  children: number | null;
  infants: number | null;
  total_budget_scope?: "PER_PERSON" | "PER_GROUP" | null;
  total_budget: number | string | null;
  currency: string | null;
  cabin_class: CabinClass | null;
  travel_style: TravelStyle | null;
  non_stop: boolean | null;
  flight_budget: number | string | null;
  hotel_budget: number | string | null;
}

export interface TravelApiRequest {
  message: string;
  thread_id?: string;
  latitude?: number;
  longitude?: number;
}

export interface OvernightTransport {
  departure: string;
  arrival: string;
}

export interface ScheduleRoute {
  origin_place_id: string;
  destination_place_id: string;
  duration_seconds: number;
  distance_meters: number;
  travel_mode: string;
}

export interface TravelApiActivity {
  route_to_next?: ScheduleRoute;
  hoursApplicable?: boolean;
  overnight?: OvernightTransport;
  cost_scope?: "PER_GROUP" | "PER_PERSON";
  group_cost?: number | string | null;
  source_ids?: string[];
  duration_warning?: string;
  duration_status?: "MINIMUM_CHECKED" | "ESTIMATED" | "UNVERIFIED";
  duration_minutes?: number;
  transfer_minutes?: number;
  hours_checked?: boolean;
  transfer_checked?: boolean;
  time: string;
  name: string;
  location: string;
  estimated_cost?: number | string | null;
  lat?: number | null;
  lng?: number | null;
  resolved_name?: string | null;
  is_hotel_anchor?: boolean;
}

export interface TravelApiDay {
  date?: string;
  day: number;
  title: string;
  activities: TravelApiActivity[];
}

export interface BudgetAssessment {
  currency: string;
  status: string;
  verified_cost: number;
  estimated_cost: number;
  known_cost: number;
  remaining_budget: number | null;
  budget_exceeded_by: number | null;
  missing_categories: string[];
}

export interface TravelApiItinerary {
  budget_assessment?: BudgetAssessment | null;
  scheduleWarnings?: string[];
  destination: string;
  duration_days: number;
  currency?: string;
  days: TravelApiDay[];
  estimated_total_cost?: number | string | null;
  recommendations?: string[];
}

export type ProviderStatus =
  | "SUCCESS"
  | "PARTIAL_SUCCESS"
  | "NO_RESULTS"
  | "FAILED";

export interface ProviderError {
  code: string;
  message: string;
  source?: string | null;
}

export interface ProviderResult<T> {
  provider: string;
  status: ProviderStatus;
  results: T[];
  errors: ProviderError[];
}

export interface FlightEndpoint {
  airport: string | null;
  iata: string | null;
  terminal: string | null;
  gate: string | null;
  scheduled_time: string | null;
  delay_minutes: number | null;
}

export interface FlightStatus {
  airline: string | null;
  flight_number: string | null;
  status: string | null;
  departure: FlightEndpoint;
  arrival: FlightEndpoint;
}

export interface FlightCapabilities {
  live_fares: boolean;
  bookable_inventory: boolean;
  requested_date_verified: boolean;
  passenger_count_verified: boolean;
  cabin_class_verified: boolean;
  non_stop_verified: boolean;
  budget_verified: boolean;
}

export type FlightProviderDataType = "FLIGHT_STATUS";

export interface FlightProviderResult extends ProviderResult<FlightStatus> {
  data_type: FlightProviderDataType;
  capabilities: FlightCapabilities;
}

export interface HotelResearchResult {
  title: string;
  url: string;
  description: string;
  relevance_score: number | null;
}

export interface TravelApiResponse {
  success: boolean;
  thread_id: string;
  answer: string;
  travel_intent: TravelIntent | null;
  clarification_required: boolean;
  missing_fields: string[];
  flight_results: FlightProviderResult | null;
  hotel_results: ProviderResult<HotelResearchResult> | null;
  legacy_flight_results_text?: string | null;
  legacy_hotel_results_text?: string | null;
  itinerary: TravelApiItinerary | null;
  llm_calls: number;
}

export type PlanningStatus =
  | "idle"
  | "submitting"
  | "awaiting_clarification"
  | "completed"
  | "updating"
  | "error";

export type TravelResult =
  | {
      kind: "clarification";
      data: TravelApiResponse;
    }
  | {
      kind: "completed";
      data: TravelApiResponse;
      trip: Trip;
    }
  | {
      kind: "incomplete";
      data: TravelApiResponse;
    }
  | {
      kind: "error";
      message: string;
      statusCode?: number;
      aborted?: boolean;
    };

export type ApiStatus =
  | "ready"
  | "loading"
  | "clarification"
  | "live"
  | "incomplete"
  | "sample"
  | "error";

export type ResponseSourceKind =
  | "live_backend"
  | "clarification_response"
  | "incomplete_response"
  | "failed_request"
  | "explicit_sample"
  | null;

export interface ApiInspectorState {
  threadId: string | null;
  status: ApiStatus;
  planningStatus: PlanningStatus;
  httpStatus: number | null;
  lastLatencyMs: number | null;
  lastLlmCalls: number | null;
  lastSource: ResponseSourceKind;
  travelIntent: TravelIntent | null;
  clarificationRequired: boolean;
  missingFields: string[];
  lastRequest: TravelApiRequest | null;
  lastResponse: TravelApiResponse | Record<string, unknown> | null;
}

export interface RecommendationItem {
  id: string;
  text: string;
  done: boolean;
}

export interface StopItem {
  routeToNext?: ScheduleRoute;
  hoursApplicable?: boolean;
  overnight?: OvernightTransport;
  perPersonCost?: number | null;
  sourceIds?: string[];
  durationWarning?: string;
  durationStatus?: TravelApiActivity["duration_status"];
  durationMinutes?: number;
  transferChecked?: boolean;
  hoursChecked?: boolean;
  id: string;
  time: string;
  category: string;
  neighborhood: string;
  title: string;
  tip: string;
  costInr: number | null;
  booked: boolean;
  /** Normalized map coordinates (0..100) for fallback layout */
  x: number;
  y: number;
  travelMinutesToNext?: number;
  lat?: number;
  lng?: number;
  resolvedName?: string;
  isHotelAnchor?: boolean;
}

export interface DayPlan {
  date?: string;
  day: number;
  title: string;
  stops: StopItem[];
}

export interface FlightOption {
  id: string;
  code: string;
  airline: string;
  flightNumber: string;
  baggage: string;
  badge: string;
  depCode: string;
  depTime: string;
  arrCode: string;
  arrTime: string;
  duration: string;
  stopsLabel: string;
  returnSummary: string;
  pricePerPersonInr: number;
}

export interface StayOption {
  id: string;
  name: string;
  neighborhood: string;
  rating: number | null;
  roomType: string;
  amenities: string[];
  pricePerNightInr: number | null;
  url?: string;
}

export interface SquadMember {
  id: string;
  name: string;
  initials: string;
  color: string;
  role?: string;
}

export interface ConsensusItem {
  id: string;
  kind: "Flight" | "Hotel" | "Highlight";
  title: string;
  subtitle: string;
  upvotes: number;
  downvotes: number;
  userVote: "up" | "down" | null;
  locked: boolean;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface GroupPoll {
  id: string;
  question: string;
  votedOptionId: string | null;
  options: PollOption[];
}

export interface ExpenseItem {
  id: string;
  title: string;
  amountInr: number;
  category: "Food" | "Flights" | "Stays" | "Activities" | "Transport";
  paidById: string;
  splitMode: "Equal Split" | "Custom Split";
  participantIds: string[];
}

export interface SettlementTransfer {
  key: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amountInr: number;
}

export interface Trip {
  scheduleWarnings?: string[];
  id: string;
  destination: string;
  locationLabel: string;
  title: string;
  dateRange: string;
  status: "upcoming" | "past";
  completedBadge?: string;
  artwork: ArtworkVariant;
  depCityCode: string;
  arrCityCode: string;
  travelerMode: "Solo" | "Couple" | "Group" | "Family";
  vibes: string[];
  days: DayPlan[];
  selectedFlightId: string;
  flightOptions: FlightOption[];
  selectedStayId: string;
  stayOptions: StayOption[];
  squad: SquadMember[];
  consensus: ConsensusItem[];
  polls: GroupPoll[];
  expenses: ExpenseItem[];
  settledKeys: string[];
  saved?: boolean;
  isSample?: boolean;
  apiSource?: string | null;
  llmCalls?: number | null;
  threadId?: string | null;
  travelIntent?: TravelIntent | null;
  rawAnswer?: string;
  flightResults?: FlightProviderResult | null;
  hotelResults?: ProviderResult<HotelResearchResult> | null;
  legacyFlightResultsText?: string | null;
  legacyHotelResultsText?: string | null;
  itineraryCurrency?: string;
  budgetAssessment?: BudgetAssessment | null;
  apiEstimatedTotal?: number | null;
  recommendations?: RecommendationItem[];
}

export interface StarterTripCard {
  destination: string;
  days: number;
  title: string;
  tags: string[];
  budgetInr: number;
  artwork: ArtworkVariant;
  useSample?: boolean;
}

export interface CommunityGem {
  category: string;
  location: string;
  name: string;
  tip: string;
  costInr: number;
}

export interface RecommendedPlace {
  name: string;
  tip: string;
  category: string;
  neighborhood: string;
  costInr: number;
}

export interface CommunityReview {
  id: string;
  author: string;
  initials: string;
  destination: string;
  dateLabel: string;
  vibe: "Beaches" | "Culture" | "Mountains";
  rating: number;
  title: string;
  story: string;
  recommended: RecommendedPlace[];
  helpfulCount: number;
  userMarkedHelpful: boolean;
  cloneDestination: string;
  cloneDays: number;
}

export interface ChatDraftSummary {
  tripId: string;
  destination: string;
  duration: number;
  estInr: number | null;
  currency: string;
  recs: string[];
}

export interface ChatMessage {
  id: string;
  role: "ai" | "user";
  text: string;
  createdAt?: string;
  isError?: boolean;
  isIncomplete?: boolean;
  clarificationFields?: string[];
  flightResults?: FlightProviderResult | null;
  hotelResults?: ProviderResult<HotelResearchResult> | null;
  legacyFlightResultsText?: string | null;
  legacyHotelResultsText?: string | null;
  draft?: ChatDraftSummary;
}

export interface TravelConversation {
  id: string;
  threadId: string | null;
  messages: ChatMessage[];
  travelIntent: TravelIntent | null;
  missingFields: string[];
  clarificationRequired: boolean;
  flightResults?: FlightProviderResult | null;
  hotelResults?: ProviderResult<HotelResearchResult> | null;
  legacyFlightResultsText?: string | null;
  legacyHotelResultsText?: string | null;
  status: PlanningStatus;
  activeTripId: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ToastItem {
  id: string;
  message: string;
}

export interface AccountNotificationPrefs {
  emailNotifs: boolean;
  splitReminders: boolean;
  publicProfile: boolean;
}

export interface AccountFriend {
  id: string;
  name: string;
  handle: string;
  initials: string;
  color: string;
  homeCity: string;
  sharedTrips: number;
  status: "friend" | "pending";
  lastTrip: string;
}

export interface AccountFriendRequest {
  id: string;
  name: string;
  handle: string;
  initials: string;
  color: string;
  homeCity: string;
  mutualFriends: number;
}

export interface AccountProfileExtras {
  name?: string;
  email?: string;
  user_id?: string;
  handle: string;
  phone: string;
  homeCity: string;
  travelStyle: string;
  tripPace?: "Relaxed" | "Balanced" | "Packed";
  budgetStyle?: "Budget" | "Balanced" | "Luxury";
  theme?: ThemeMode;
  bio: string;
  avatarColor: string;
  memberSince: string;
  prefs: AccountNotificationPrefs;
}

export interface AccountWorkspaceState {
  profile: AccountProfileExtras;
  friends: AccountFriend[];
  friendRequests: AccountFriendRequest[];
  loggedOutLocally: boolean;
}
