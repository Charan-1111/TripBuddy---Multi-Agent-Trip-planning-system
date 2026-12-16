export type ViewMode = "discover" | "studio" | "trips" | "community";
export type StudioTab = "itinerary" | "flights" | "group" | "split";
export type PlannerTab = "chat" | "builder";
export type ThemeMode = "light" | "dark";
export type CurrencyCode = "INR" | "USD";
export type TripsFilter = "all" | "upcoming" | "past";
export type CommunityFilter = "All" | "Beaches" | "Culture" | "Mountains";

export type ArtworkVariant = "beach" | "temple" | "mountain" | "palace";

export interface StopItem {
  id: string;
  time: string;
  category: string;
  neighborhood: string;
  title: string;
  tip: string;
  costInr: number;
  booked: boolean;
  /** Normalized map coordinates (0..100) for Interactive Route Map */
  x: number;
  y: number;
  travelMinutesToNext?: number;
}

export interface DayPlan {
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
  rating: number;
  roomType: string;
  amenities: string[];
  pricePerNightInr: number;
}

export interface SquadMember {
  id: string;
  name: string;
  initials: string;
  color: string;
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
}

export interface StarterTripCard {
  destination: string;
  days: number;
  title: string;
  tags: string[];
  budgetInr: number;
  artwork: ArtworkVariant;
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

export interface ChatMessage {
  id: string;
  role: "ai" | "user";
  text: string;
  suggestedTrip?: {
    destination: string;
    days: number;
    depCity: string;
    mode: "Solo" | "Couple" | "Group" | "Family";
  };
}

export interface ToastItem {
  id: string;
  message: string;
}
