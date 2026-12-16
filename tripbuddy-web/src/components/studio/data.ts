import type {
  ArtworkVariant,
  CommunityGem,
  CommunityReview,
  CurrencyCode,
  DayPlan,
  FlightOption,
  SettlementTransfer,
  SquadMember,
  StarterTripCard,
  StayOption,
  StopItem,
  TravelApiResponse,
  Trip,
} from "./types";

export const INR_PER_USD = 84;
export const TRAVEL_API_ENDPOINT = "/api/travel";
export const BACKEND_TRAVEL_URL =
  "https://tripbuddy-backend-09i5.onrender.com/api/travel";

export function formatMoney(amountInr: number, currency: CurrencyCode): string {
  const rounded = Math.round(amountInr);
  if (currency === "USD") {
    const usd = Math.round(rounded / INR_PER_USD);
    return `$${usd.toLocaleString("en-US")}`;
  }
  return `₹${rounded.toLocaleString("en-IN")}`;
}

export const CITY_MAP = [
  { code: "BOM", label: "Mumbai (BOM)", lat: 19.076, lon: 72.8777, rx: /\b(mumbai|bombay|bom)\b/i },
  { code: "DEL", label: "Delhi (DEL)", lat: 28.6139, lon: 77.209, rx: /\b(delhi|new delhi|del)\b/i },
  { code: "BLR", label: "Bengaluru (BLR)", lat: 12.9716, lon: 77.5946, rx: /\b(bengaluru|bangalore|blr)\b/i },
  { code: "HYD", label: "Hyderabad (HYD)", lat: 17.385, lon: 78.4867, rx: /\b(hyderabad|hyd)\b/i },
  { code: "JFK", label: "New York (LGA/JFK)", lat: 40.7128, lon: -74.006, rx: /\b(new york|nyc|jfk|lga)\b/i },
  { code: "LHR", label: "London (LHR)", lat: 51.5074, lon: -0.1278, rx: /\b(london|lhr)\b/i },
  { code: "SIN", label: "Singapore (SIN)", lat: 1.3521, lon: 103.8198, rx: /\b(singapore|sin)\b/i },
] as const;

export const DEPARTURE_CITIES = CITY_MAP;

export const DESTINATION_PRESETS = [
  "Delhi",
  "Goa",
  "Kyoto",
  "Udaipur",
  "Bali",
  "Amalfi Coast",
  "Leh-Ladakh",
] as const;

export const TRAVEL_MODES = ["Solo", "Couple", "Group", "Family"] as const;

export const VIBE_OPTIONS = [
  "Beaches & Sunsets",
  "Local Food",
  "Culture & Heritage",
  "Nightlife",
  "Slow & Relaxed",
  "Adventure",
] as const;

export const CHAT_STARTERS = [
  "Plan a trip to Delhi for 7 days for 2 people under the budget of 20000",
  "4-day beach & nightlife trip to Goa for 4 friends under ₹45,000",
  "5-day cultural Kyoto trip for a couple",
] as const;

export const PROMPT_CHIPS = CHAT_STARTERS;

export const CURATED_STARTER_TRIPS: StarterTripCard[] = [
  {
    destination: "Delhi",
    days: 7,
    title: "7-Day Delhi on ₹20,000",
    tags: ["Culture", "Street Food"],
    budgetInr: 20000,
    artwork: "palace",
    useSample: true,
  },
  {
    destination: "Goa",
    days: 4,
    title: "Goa Sunsets & Cafes",
    tags: ["Beaches", "Local Food"],
    budgetInr: 34500,
    artwork: "beach",
  },
  {
    destination: "Kyoto",
    days: 5,
    title: "Kyoto Temples & Tea",
    tags: ["Culture", "Food"],
    budgetInr: 98000,
    artwork: "temple",
  },
  {
    destination: "Leh-Ladakh",
    days: 5,
    title: "Leh-Ladakh Mountain Passes",
    tags: ["Adventure", "Nature"],
    budgetInr: 46000,
    artwork: "mountain",
  },
];

export const TRENDING_GEMS: CommunityGem[] = [
  {
    category: "Beach",
    location: "South Goa",
    name: "Kakolem Secret Beach",
    tip: "Untouched turquoise cove below the cliffs.",
    costInr: 400,
  },
  {
    category: "Food",
    location: "Kyoto",
    name: "Omen Gion Udon",
    tip: "Handmade udon with seasonal Kyoto veggies.",
    costInr: 1900,
  },
  {
    category: "Sightseeing",
    location: "Udaipur",
    name: "Ambrai Ghat Sunset",
    tip: "Front-row view of City Palace over Lake Pichola.",
    costInr: 500,
  },
  {
    category: "Food",
    location: "Old Manali",
    name: "Cafe 1947 Riverside",
    tip: "Live acoustic sets and wood-fired pizza.",
    costInr: 1800,
  },
];

export const INITIAL_COMMUNITY_REVIEWS: CommunityReview[] = [
  {
    id: "rev-1",
    author: "Ananya Deshmukh",
    initials: "AD",
    destination: "Kyoto, Japan",
    dateLabel: "Nov 2026",
    vibe: "Culture",
    rating: 5.0,
    title: "Early mornings in Higashiyama & quiet matcha bars",
    story:
      "Arriving at Fushimi Inari before 7 AM gave us the entire mountain trail to ourselves. Staying near Gion made evening lantern walks effortless.",
    recommended: [
      {
        name: "Kichi Kichi Omurice",
        tip: "Reserve online 7 days ahead.",
        category: "Food",
        neighborhood: "Pontocho",
        costInr: 2400,
      },
      {
        name: "Philosopher’s Path",
        tip: "Walk north to south at golden hour.",
        category: "Sightseeing",
        neighborhood: "Sakyo Ward",
        costInr: 0,
      },
    ],
    helpfulCount: 31,
    userMarkedHelpful: false,
    cloneDestination: "Kyoto",
    cloneDays: 5,
  },
  {
    id: "rev-2",
    author: "Vikram Rao",
    initials: "VR",
    destination: "Goa, India",
    dateLabel: "Oct 2026",
    vibe: "Beaches",
    rating: 5.0,
    title: "South Goa secret coves & Anjuna sourdough mornings",
    story:
      "We skipped the loud party strip and built our 4-day route around Kakolem Beach, Fontainhas heritage cafes, and sunset seafood in Agonda.",
    recommended: [
      {
        name: "Kakolem Secret Beach",
        tip: "Take the stone steps down from the ridge.",
        category: "Beach",
        neighborhood: "South Goa",
        costInr: 400,
      },
      {
        name: "Baba Au Rhum Bakery",
        tip: "Best croissants and iced lattes in Anjuna.",
        category: "Food",
        neighborhood: "Anjuna",
        costInr: 1200,
      },
    ],
    helpfulCount: 24,
    userMarkedHelpful: false,
    cloneDestination: "Goa",
    cloneDays: 4,
  },
  {
    id: "rev-3",
    author: "Meera Krishnan",
    initials: "MK",
    destination: "Manali, India",
    dateLabel: "Feb 2026",
    vibe: "Mountains",
    rating: 4.0,
    title: "Crisp pine trails & wood-fired pizza by the river",
    story:
      "Old Manali in winter is peaceful and unhurried. Driving through Atal Tunnel to Sissu Valley was easily the highlight of our trip.",
    recommended: [
      {
        name: "Cafe 1947 Riverside",
        tip: "Grab a deck table by 5 PM.",
        category: "Food",
        neighborhood: "Old Manali",
        costInr: 1800,
      },
      {
        name: "Jogini Falls Pine Trail",
        tip: "Easy 45-min scenic walk.",
        category: "Adventure",
        neighborhood: "Vashisht",
        costInr: 300,
      },
    ],
    helpfulCount: 17,
    userMarkedHelpful: false,
    cloneDestination: "Manali",
    cloneDays: 4,
  },
];

const SQUAD_COLORS = ["#D95D39", "#1F7A70", "#C97D24", "#2B5876", "#6D4C7D", "#194B3A"];

export function createSquadMember(name: string, index: number): SquadMember {
  const clean = name.trim() || "Friend";
  const parts = clean.split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : clean.slice(0, 2).toUpperCase();
  return {
    id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: clean,
    initials,
    color: SQUAD_COLORS[index % SQUAD_COLORS.length],
  };
}

function defaultSquadForMode(mode: Trip["travelerMode"]): SquadMember[] {
  if (mode === "Solo") {
    return [{ id: "m1", name: "You", initials: "YO", color: "#D95D39" }];
  }
  if (mode === "Couple") {
    return [
      { id: "m1", name: "You", initials: "YO", color: "#D95D39" },
      { id: "m2", name: "Meera", initials: "ME", color: "#1F7A70" },
    ];
  }
  return [
    { id: "m1", name: "You", initials: "YO", color: "#D95D39" },
    { id: "m2", name: "Aarav", initials: "AA", color: "#1F7A70" },
    { id: "m3", name: "Priya", initials: "PR", color: "#C97D24" },
    { id: "m4", name: "Rohan", initials: "RO", color: "#2B5876" },
  ];
}

interface DestinationTemplate {
  locationLabel: string;
  arrCityCode: string;
  title: string;
  dateRange: string;
  artwork: ArtworkVariant;
  flights: (depCode: string) => FlightOption[];
  stays: StayOption[];
  baseDays: Omit<DayPlan, "day">[];
}

const DESTINATION_TEMPLATES: Record<string, DestinationTemplate> = {
  Goa: {
    locationLabel: "Goa, India",
    arrCityCode: "GOI",
    title: "Goa Monsoon Escape",
    dateRange: "Feb 19 – Feb 22, 2027",
    artwork: "beach",
    flights: (dep) => [
      {
        id: "fl-goa-1",
        code: "6E",
        airline: "IndiGo",
        flightNumber: "6E 514",
        baggage: "15kg Check-in",
        badge: "Fastest",
        depCode: dep,
        depTime: "08:15",
        arrCode: "GOI",
        arrTime: "09:35",
        duration: "1h 20m",
        stopsLabel: "Non-stop",
        returnSummary: `GOI 18:45 → ${dep} 20:05`,
        pricePerPersonInr: 7200,
      },
      {
        id: "fl-goa-2",
        code: "AI",
        airline: "Air India",
        flightNumber: "AI 683",
        baggage: "20kg Check-in",
        badge: "Best Value",
        depCode: dep,
        depTime: "11:30",
        arrCode: "GOI",
        arrTime: "12:55",
        duration: "1h 25m",
        stopsLabel: "Non-stop",
        returnSummary: `GOI 21:10 → ${dep} 22:30`,
        pricePerPersonInr: 6400,
      },
      {
        id: "fl-goa-3",
        code: "QP",
        airline: "Akasa Air",
        flightNumber: "QP 1304",
        baggage: "15kg + Priority",
        badge: "Flexible",
        depCode: dep,
        depTime: "15:10",
        arrCode: "GOI",
        arrTime: "16:30",
        duration: "1h 20m",
        stopsLabel: "Non-stop",
        returnSummary: `GOI 19:20 → ${dep} 20:40`,
        pricePerPersonInr: 7900,
      },
    ],
    stays: [
      {
        id: "st-goa-1",
        name: "Mojigao Sanctuary Cottages",
        neighborhood: "Assagao · North Goa",
        rating: 4.8,
        roomType: "Forest Veranda Cottage",
        amenities: ["Poolside", "Organic Cafe", "Free Cancellation"],
        pricePerNightInr: 7400,
      },
      {
        id: "st-goa-2",
        name: "Ahilya by the Sea",
        neighborhood: "Nerul · Coco Beach",
        rating: 4.9,
        roomType: "Ocean Pavilion",
        amenities: ["Infinity Pool", "Private Jetty", "Breakfast"],
        pricePerNightInr: 14200,
      },
      {
        id: "st-goa-3",
        name: "The Hosteller Social Villa",
        neighborhood: "Anjuna",
        rating: 4.5,
        roomType: "Boutique Private Suite",
        amenities: ["Co-work Deck", "Scooter Rental", "Cafe"],
        pricePerNightInr: 4100,
      },
    ],
    baseDays: [
      {
        title: "Anjuna Cafes & Cliff Sunsets",
        stops: [
          {
            id: "g-d1-1",
            time: "10:30",
            category: "Food",
            neighborhood: "Anjuna",
            title: "Artjuna Garden Brunch",
            tip: "Try the shakshuka and cold-pressed watermelon juice.",
            costInr: 1400,
            booked: true,
            x: 34,
            y: 36,
            travelMinutesToNext: 14,
          },
          {
            id: "g-d1-2",
            time: "14:00",
            category: "Culture",
            neighborhood: "Chapora",
            title: "Chapora Fort Ridge Walk",
            tip: "Park below and walk up before the afternoon breeze.",
            costInr: 200,
            booked: false,
            x: 52,
            y: 26,
            travelMinutesToNext: 18,
          },
          {
            id: "g-d1-3",
            time: "17:45",
            category: "Sightseeing",
            neighborhood: "Vagator",
            title: "Thalassa Sunset Cliff",
            tip: "Book cliffside seating 24h in advance for golden hour.",
            costInr: 3200,
            booked: false,
            x: 72,
            y: 44,
          },
        ],
      },
      {
        title: "Fontainhas & Old Goa Heritage",
        stops: [
          {
            id: "g-d2-1",
            time: "09:30",
            category: "Culture",
            neighborhood: "Panjim",
            title: "Fontainhas Latin Quarter Walk",
            tip: "Start at St. Sebastian Chapel for quiet sunlit alleys.",
            costInr: 600,
            booked: true,
            x: 28,
            y: 48,
            travelMinutesToNext: 12,
          },
          {
            id: "g-d2-2",
            time: "13:00",
            category: "Food",
            neighborhood: "Panjim",
            title: "Ritz Classic Fish Thali",
            tip: "Order the kingfish thali and sol kadhi.",
            costInr: 1100,
            booked: false,
            x: 56,
            y: 55,
            travelMinutesToNext: 20,
          },
          {
            id: "g-d2-3",
            time: "17:00",
            category: "Sightseeing",
            neighborhood: "Old Goa",
            title: "Divar Island Ferry & Sunset",
            tip: "Hop on the free car ferry at Ribandar for quiet palm roads.",
            costInr: 500,
            booked: false,
            x: 76,
            y: 34,
          },
        ],
      },
      {
        title: "South Goa Hidden Coves",
        stops: [
          {
            id: "g-d3-1",
            time: "10:00",
            category: "Beach",
            neighborhood: "South Goa",
            title: "Kakolem Secret Beach",
            tip: "Take the stone steps down from the ridge.",
            costInr: 400,
            booked: false,
            x: 32,
            y: 66,
            travelMinutesToNext: 22,
          },
          {
            id: "g-d3-2",
            time: "13:30",
            category: "Food",
            neighborhood: "Agonda",
            title: "Fatima's Beachfront Shack",
            tip: "Fresh catch grilled over coconut husks.",
            costInr: 1800,
            booked: false,
            x: 62,
            y: 58,
          },
        ],
      },
      {
        title: "Assagao Slow Morning & Departure",
        stops: [
          {
            id: "g-d4-1",
            time: "09:30",
            category: "Food",
            neighborhood: "Assagao",
            title: "Baba Au Rhum Bakery",
            tip: "Pick up fresh sourdough croissants before heading to GOI.",
            costInr: 1200,
            booked: false,
            x: 45,
            y: 42,
            travelMinutesToNext: 15,
          },
          {
            id: "g-d4-2",
            time: "12:00",
            category: "Shopping",
            neighborhood: "Assagao",
            title: "Rangeela & Paper Boat Collective",
            tip: "Great curated ceramics and linen resort wear.",
            costInr: 2200,
            booked: false,
            x: 68,
            y: 48,
          },
        ],
      },
    ],
  },
  Kyoto: {
    locationLabel: "Kyoto, Japan",
    arrCityCode: "KIX",
    title: "Kyoto Autumn Trail",
    dateRange: "Nov 12 – Nov 16, 2026",
    artwork: "temple",
    flights: (dep) => [
      {
        id: "fl-kyo-1",
        code: "NH",
        airline: "ANA All Nippon",
        flightNumber: "NH 830",
        baggage: "2×23kg Check-in",
        badge: "Fastest",
        depCode: dep,
        depTime: "20:30",
        arrCode: "KIX",
        arrTime: "08:15+1",
        duration: "8h 15m",
        stopsLabel: "Non-stop",
        returnSummary: `KIX 11:20 → ${dep} 17:40`,
        pricePerPersonInr: 49500,
      },
      {
        id: "fl-kyo-2",
        code: "SQ",
        airline: "Singapore Airlines",
        flightNumber: "SQ 421",
        baggage: "30kg Check-in",
        badge: "Best Value",
        depCode: dep,
        depTime: "11:45",
        arrCode: "KIX",
        arrTime: "06:20+1",
        duration: "11h 05m",
        stopsLabel: "1 Stop (SIN)",
        returnSummary: `KIX 10:30 → ${dep} 19:50`,
        pricePerPersonInr: 41800,
      },
      {
        id: "fl-kyo-3",
        code: "JL",
        airline: "Japan Airlines",
        flightNumber: "JL 740",
        baggage: "2×23kg + Free Change",
        badge: "Flexible",
        depCode: dep,
        depTime: "19:15",
        arrCode: "KIX",
        arrTime: "07:40+1",
        duration: "8h 55m",
        stopsLabel: "Non-stop",
        returnSummary: `KIX 12:15 → ${dep} 18:25`,
        pricePerPersonInr: 54200,
      },
    ],
    stays: [
      {
        id: "st-kyo-1",
        name: "Sowaka Ryokan Higashiyama",
        neighborhood: "Gion · Higashiyama",
        rating: 4.9,
        roomType: "Garden Tatami Suite",
        amenities: ["Onsen Bath", "Matcha Lounge", "Free Cancellation"],
        pricePerNightInr: 13800,
      },
      {
        id: "st-kyo-2",
        name: "Hoshinoya Kyoto Riverside",
        neighborhood: "Arashiyama Valley",
        rating: 5.0,
        roomType: "River Pavilion",
        amenities: ["Boat Arrival", "Kaiseki Dining", "Cedar Bath"],
        pricePerNightInr: 26500,
      },
      {
        id: "st-kyo-3",
        name: "Piece Hostel Sanjo Design",
        neighborhood: "Nakagyo Ward",
        rating: 4.6,
        roomType: "Minimalist Double",
        amenities: ["Coffee Bar", "Bike Rentals", "Central Location"],
        pricePerNightInr: 6900,
      },
    ],
    baseDays: [
      {
        title: "Higashiyama & Gion Lanterns",
        stops: [
          {
            id: "k-d1-1",
            time: "10:00",
            category: "Culture",
            neighborhood: "Higashiyama",
            title: "Kiyomizu-dera Temple",
            tip: "Stroll down Sannenzaka right after for ceramic shops.",
            costInr: 900,
            booked: true,
            x: 68,
            y: 34,
            travelMinutesToNext: 17,
          },
          {
            id: "k-d1-2",
            time: "13:30",
            category: "Food",
            neighborhood: "Gion",
            title: "Omen Gion Udon",
            tip: "Order the seasonal Kyoto vegetable dipping udon.",
            costInr: 2100,
            booked: false,
            x: 52,
            y: 56,
            travelMinutesToNext: 24,
          },
          {
            id: "k-d1-3",
            time: "17:30",
            category: "Sightseeing",
            neighborhood: "Kamogawa",
            title: "Pontocho Alley Lantern Walk",
            tip: "Best photographed at blue hour along the river.",
            costInr: 3400,
            booked: false,
            x: 34,
            y: 68,
          },
        ],
      },
      {
        title: "Arashiyama Bamboo & River",
        stops: [
          {
            id: "k-d2-1",
            time: "07:30",
            category: "Sightseeing",
            neighborhood: "Arashiyama",
            title: "Arashiyama Bamboo Grove",
            tip: "Arrive before 8 AM to experience the path in quiet mist.",
            costInr: 0,
            booked: false,
            x: 26,
            y: 40,
            travelMinutesToNext: 15,
          },
          {
            id: "k-d2-2",
            time: "11:00",
            category: "Culture",
            neighborhood: "Sagano",
            title: "Tenryu-ji Zen Garden",
            tip: "Don't miss the Sogenchi pond reflection.",
            costInr: 800,
            booked: false,
            x: 48,
            y: 44,
            travelMinutesToNext: 18,
          },
          {
            id: "k-d2-3",
            time: "15:30",
            category: "Food",
            neighborhood: "Togetsukyo",
            title: "% Arabica Kyoto Riverside",
            tip: "Grab a Kyoto Latte and walk along Katsura River.",
            costInr: 1200,
            booked: false,
            x: 68,
            y: 62,
          },
        ],
      },
      {
        title: "Fushimi Inari & Uji Matcha",
        stops: [
          {
            id: "k-d3-1",
            time: "07:00",
            category: "Culture",
            neighborhood: "Fushimi",
            title: "Fushimi Inari Shrine Trail",
            tip: "Hike up to Yotsutsuji intersection for city views.",
            costInr: 0,
            booked: true,
            x: 42,
            y: 32,
            travelMinutesToNext: 25,
          },
          {
            id: "k-d3-2",
            time: "13:00",
            category: "Food",
            neighborhood: "Uji",
            title: "Nakamura Tokichi Tea House",
            tip: "Signature bamboo-tube matcha parfait.",
            costInr: 2800,
            booked: false,
            x: 62,
            y: 58,
          },
        ],
      },
      {
        title: "Philosopher's Path & Nishiki",
        stops: [
          {
            id: "k-d4-1",
            time: "10:00",
            category: "Sightseeing",
            neighborhood: "Sakyo Ward",
            title: "Philosopher’s Path & Nanzen-ji",
            tip: "Walk north to south through autumn maples.",
            costInr: 1000,
            booked: false,
            x: 34,
            y: 46,
            travelMinutesToNext: 20,
          },
          {
            id: "k-d4-2",
            time: "14:00",
            category: "Food",
            neighborhood: "Nakagyo",
            title: "Nishiki Market Food Crawl",
            tip: "Sample yuba sashimi, tamagoyaki, and roasted chestnuts.",
            costInr: 4500,
            booked: false,
            x: 64,
            y: 52,
          },
        ],
      },
      {
        title: "Kinkaku-ji & Farewell",
        stops: [
          {
            id: "k-d5-1",
            time: "09:30",
            category: "Culture",
            neighborhood: "Kita Ward",
            title: "Kinkaku-ji Golden Pavilion",
            tip: "Morning sunlight hits the gold leaf directly over Mirror Pond.",
            costInr: 1000,
            booked: false,
            x: 36,
            y: 38,
            travelMinutesToNext: 22,
          },
          {
            id: "k-d5-2",
            time: "13:30",
            category: "Food",
            neighborhood: "Pontocho",
            title: "Kichi Kichi Omurice",
            tip: "Reserve online 7 days ahead for counter seating.",
            costInr: 9500,
            booked: false,
            x: 66,
            y: 60,
          },
        ],
      },
    ],
  },
  Udaipur: {
    locationLabel: "Udaipur, India",
    arrCityCode: "UDR",
    title: "Udaipur Royal Weekend",
    dateRange: "Oct 10 – Oct 13, 2026",
    artwork: "palace",
    flights: (dep) => [
      {
        id: "fl-udr-1",
        code: "6E",
        airline: "IndiGo",
        flightNumber: "6E 742",
        baggage: "15kg Check-in",
        badge: "Fastest",
        depCode: dep,
        depTime: "09:10",
        arrCode: "UDR",
        arrTime: "10:40",
        duration: "1h 30m",
        stopsLabel: "Non-stop",
        returnSummary: `UDR 19:15 → ${dep} 20:50`,
        pricePerPersonInr: 8600,
      },
      {
        id: "fl-udr-2",
        code: "UK",
        airline: "Air India Vistara",
        flightNumber: "AI 471",
        baggage: "20kg Check-in",
        badge: "Best Value",
        depCode: dep,
        depTime: "13:05",
        arrCode: "UDR",
        arrTime: "14:40",
        duration: "1h 35m",
        stopsLabel: "Non-stop",
        returnSummary: `UDR 20:30 → ${dep} 22:05`,
        pricePerPersonInr: 9400,
      },
      {
        id: "fl-udr-3",
        code: "SG",
        airline: "SpiceJet",
        flightNumber: "SG 291",
        baggage: "15kg Check-in",
        badge: "Flexible",
        depCode: dep,
        depTime: "16:20",
        arrCode: "UDR",
        arrTime: "17:55",
        duration: "1h 35m",
        stopsLabel: "Non-stop",
        returnSummary: `UDR 18:10 → ${dep} 19:45`,
        pricePerPersonInr: 7900,
      },
    ],
    stays: [
      {
        id: "st-udr-1",
        name: "Amet Haveli Lakeside",
        neighborhood: "Lake Pichola · Ambapole",
        rating: 4.8,
        roomType: "Lakeview Heritage Room",
        amenities: ["Ambrai Ghat Access", "Rooftop Dining", "Free Breakfast"],
        pricePerNightInr: 11500,
      },
      {
        id: "st-udr-2",
        name: "Taj Lake Palace",
        neighborhood: "Pichola Island",
        rating: 5.0,
        roomType: "Luxury Marble Suite",
        amenities: ["Private Boat", "Royal Spa", "Butler Service"],
        pricePerNightInr: 36000,
      },
      {
        id: "st-udr-3",
        name: "Zostel Heritage Rooftop",
        neighborhood: "Chandpole",
        rating: 4.6,
        roomType: "Private Courtyard Room",
        amenities: ["City Palace View", "Cafe", "Walking Tours"],
        pricePerNightInr: 4400,
      },
    ],
    baseDays: [
      {
        title: "City Palace & Pichola Boat Ride",
        stops: [
          {
            id: "u-d1-1",
            time: "09:30",
            category: "Culture",
            neighborhood: "Old City",
            title: "City Palace Museum & Courtyard",
            tip: "Enter from Badi Pol gate early to skip tour buses.",
            costInr: 800,
            booked: true,
            x: 34,
            y: 44,
            travelMinutesToNext: 12,
          },
          {
            id: "u-d1-2",
            time: "13:00",
            category: "Food",
            neighborhood: "Gangaur Ghat",
            title: "Jheel's Ginger Coffee Bar",
            tip: "Ask for a window balcony overlooking the ghat.",
            costInr: 1200,
            booked: false,
            x: 56,
            y: 52,
            travelMinutesToNext: 10,
          },
          {
            id: "u-d1-3",
            time: "17:30",
            category: "Sightseeing",
            neighborhood: "Lake Pichola",
            title: "Ambrai Ghat Sunset",
            tip: "Front-row view of City Palace illuminated at dusk.",
            costInr: 500,
            booked: false,
            x: 74,
            y: 38,
          },
        ],
      },
      {
        title: "Monsoon Palace & Fateh Sagar",
        stops: [
          {
            id: "u-d2-1",
            time: "10:30",
            category: "Culture",
            neighborhood: "Saheliyon",
            title: "Saheliyon-ki-Bari Gardens",
            tip: "Beautiful lotus fountains and marble pavilions.",
            costInr: 300,
            booked: false,
            x: 36,
            y: 36,
            travelMinutesToNext: 24,
          },
          {
            id: "u-d2-2",
            time: "17:00",
            category: "Sightseeing",
            neighborhood: "Aravalli Hills",
            title: "Sajjangarh Monsoon Palace",
            tip: "360-degree Aravalli sunset panoramic views.",
            costInr: 900,
            booked: false,
            x: 68,
            y: 60,
          },
        ],
      },
      {
        title: "Bazaars & Heritage Brunch",
        stops: [
          {
            id: "u-d3-1",
            time: "10:00",
            category: "Shopping",
            neighborhood: "Hathi Pol",
            title: "Miniature Art & Leather Bazaars",
            tip: "Great hand-bound journals and Pichwai paintings.",
            costInr: 2500,
            booked: false,
            x: 48,
            y: 48,
          },
        ],
      },
    ],
  },
  Manali: {
    locationLabel: "Manali, India",
    arrCityCode: "KUU",
    title: "Manali Snow Retreat",
    dateRange: "Jan 18 – Jan 22, 2027",
    artwork: "mountain",
    flights: (dep) => [
      {
        id: "fl-man-1",
        code: "AI",
        airline: "Alliance Air",
        flightNumber: "9I 805",
        baggage: "15kg Check-in",
        badge: "Fastest",
        depCode: dep,
        depTime: "07:20",
        arrCode: "KUU",
        arrTime: "10:45",
        duration: "3h 25m",
        stopsLabel: "1 Stop (DEL)",
        returnSummary: `KUU 11:30 → ${dep} 15:10`,
        pricePerPersonInr: 11200,
      },
      {
        id: "fl-man-2",
        code: "6E",
        airline: "IndiGo + Volvo",
        flightNumber: "6E 214",
        baggage: "15kg Check-in",
        badge: "Best Value",
        depCode: dep,
        depTime: "09:00",
        arrCode: "KUU",
        arrTime: "13:15",
        duration: "4h 15m",
        stopsLabel: "1 Stop (IXC)",
        returnSummary: `KUU 14:00 → ${dep} 18:30`,
        pricePerPersonInr: 8900,
      },
      {
        id: "fl-man-3",
        code: "UK",
        airline: "Air India",
        flightNumber: "AI 402",
        baggage: "20kg Check-in",
        badge: "Flexible",
        depCode: dep,
        depTime: "10:40",
        arrCode: "KUU",
        arrTime: "14:20",
        duration: "3h 40m",
        stopsLabel: "1 Stop (DEL)",
        returnSummary: `KUU 15:00 → ${dep} 19:00`,
        pricePerPersonInr: 12400,
      },
    ],
    stays: [
      {
        id: "st-man-1",
        name: "The Himalayan Pine Lodge",
        neighborhood: "Old Manali · Ridge",
        rating: 4.8,
        roomType: "Cedar Attic Chalet",
        amenities: ["Wood Fireplace", "Valley Deck", "Bonfire"],
        pricePerNightInr: 6800,
      },
      {
        id: "st-man-2",
        name: "Span Resort & Spa",
        neighborhood: "Beas Riverbank",
        rating: 4.9,
        roomType: "Riverfront Cottage",
        amenities: ["Heated Pool", "Mountain Spa", "Private Lawn"],
        pricePerNightInr: 14500,
      },
      {
        id: "st-man-3",
        name: "AltLife Mountain Hostel",
        neighborhood: "Vashisht",
        rating: 4.6,
        roomType: "Private Mountain Suite",
        amenities: ["Hot Springs Nearby", "Work Lounge", "Cafe"],
        pricePerNightInr: 3600,
      },
    ],
    baseDays: [
      {
        title: "Old Manali Pines & Riverside",
        stops: [
          {
            id: "m-d1-1",
            time: "10:00",
            category: "Culture",
            neighborhood: "Dhungri",
            title: "Hadimba Devi Cedar Temple",
            tip: "Morning mist through the deodar forest is magical.",
            costInr: 300,
            booked: true,
            x: 30,
            y: 42,
            travelMinutesToNext: 15,
          },
          {
            id: "m-d1-2",
            time: "16:30",
            category: "Food",
            neighborhood: "Old Manali",
            title: "Cafe 1947 Riverside",
            tip: "Grab a deck table by 5 PM for acoustic sets.",
            costInr: 1800,
            booked: false,
            x: 64,
            y: 54,
          },
        ],
      },
      {
        title: "Atal Tunnel & Sissu Valley",
        stops: [
          {
            id: "m-d2-1",
            time: "08:30",
            category: "Adventure",
            neighborhood: "Lahaul",
            title: "Sissu Waterfall & Snow Point",
            tip: "Leave early to beat Solang Valley traffic.",
            costInr: 2800,
            booked: false,
            x: 46,
            y: 32,
            travelMinutesToNext: 30,
          },
          {
            id: "m-d2-2",
            time: "14:00",
            category: "Adventure",
            neighborhood: "Solang",
            title: "Solang Rope Way & Meadow",
            tip: "Great snow views even in late winter.",
            costInr: 1600,
            booked: false,
            x: 72,
            y: 58,
          },
        ],
      },
      {
        title: "Jogini Falls & Vashisht Springs",
        stops: [
          {
            id: "m-d3-1",
            time: "10:00",
            category: "Adventure",
            neighborhood: "Vashisht",
            title: "Jogini Falls Pine Trail",
            tip: "Easy 45-min scenic walk above Vashisht.",
            costInr: 300,
            booked: false,
            x: 38,
            y: 50,
            travelMinutesToNext: 20,
          },
          {
            id: "m-d3-2",
            time: "15:00",
            category: "Food",
            neighborhood: "Old Manali",
            title: "Dylan's Toasted & Roasted",
            tip: "Warm chocolate chip cookies & pour-over coffee.",
            costInr: 900,
            booked: false,
            x: 66,
            y: 44,
          },
        ],
      },
      {
        title: "Naggar Castle & Return",
        stops: [
          {
            id: "m-d4-1",
            time: "10:30",
            category: "Culture",
            neighborhood: "Naggar",
            title: "Naggar Castle & Roerich Gallery",
            tip: "Historic wood-and-stone architecture overlooking Kullu.",
            costInr: 600,
            booked: false,
            x: 52,
            y: 46,
          },
        ],
      },
    ],
  },
  Delhi: {
    locationLabel: "Delhi, India",
    arrCityCode: "DEL",
    title: "Delhi Heritage & Food Trail",
    dateRange: "Nov 12 – Nov 18, 2026",
    artwork: "palace",
    flights: (dep) => [
      {
        id: "fl-del-1",
        code: "AI",
        airline: "Air India",
        flightNumber: "AI 102",
        baggage: "2×23kg Check-in",
        badge: "Fastest",
        depCode: dep,
        depTime: "12:15",
        arrCode: "DEL",
        arrTime: "11:45+1",
        duration: "14h 00m",
        stopsLabel: "Non-stop",
        returnSummary: `DEL 01:45 → ${dep} 07:15`,
        pricePerPersonInr: 8500,
      },
      {
        id: "fl-del-2",
        code: "6E",
        airline: "IndiGo",
        flightNumber: "6E 2011",
        baggage: "15kg Check-in",
        badge: "Best Value",
        depCode: dep,
        depTime: "08:20",
        arrCode: "DEL",
        arrTime: "10:35",
        duration: "2h 15m",
        stopsLabel: "Non-stop",
        returnSummary: `DEL 19:20 → ${dep} 21:35`,
        pricePerPersonInr: 5400,
      },
    ],
    stays: [
      {
        id: "st-del-1",
        name: "Hotel Sun International",
        neighborhood: "Karol Bagh",
        rating: 4.6,
        roomType: "Double Occupancy Room",
        amenities: ["Free Breakfast", "Near Metro", "Wi-Fi"],
        pricePerNightInr: 1500,
        url: "https://www.travelfika.com/tourism/delhi/delhi-trip-cost",
      },
      {
        id: "st-del-2",
        name: "Hotel Hari Piorko",
        neighborhood: "Paharganj",
        rating: 4.5,
        roomType: "Deluxe Double",
        amenities: ["Rooftop Cafe", "Free Wi-Fi", "Near NDLS"],
        pricePerNightInr: 1300,
        url: "https://www.travelyne.com/blogs/budget-hotels-delhi.html",
      },
      {
        id: "st-del-3",
        name: "Hotel Grand Godwin",
        neighborhood: "Connaught Place",
        rating: 4.7,
        roomType: "Central Queen",
        amenities: ["24-hr Front Desk", "CP Access"],
        pricePerNightInr: 1800,
        url: "https://www.bookyourown.net/blog/how-to-find-budget-hotels-in-delhi-under-2000",
      },
    ],
    baseDays: [
      {
        title: "Arrival & Connaught Place",
        stops: [
          {
            id: "d-d1-1",
            time: "09:00-10:30",
            category: "Transit",
            neighborhood: "IGI Airport",
            title: "Arrival & Transfer to Hotel",
            tip: "Prepaid airport taxi or Airport Express Metro.",
            costInr: 500,
            booked: true,
            x: 24,
            y: 28,
            travelMinutesToNext: 25,
          },
          {
            id: "d-d1-2",
            time: "13:30-14:30",
            category: "Dining",
            neighborhood: "Karol Bagh",
            title: "Lunch at local dhaba",
            tip: "Fresh tandoori rotis and dal makhani.",
            costInr: 500,
            booked: false,
            x: 48,
            y: 44,
            travelMinutesToNext: 15,
          },
          {
            id: "d-d1-3",
            time: "15:00-18:00",
            category: "Sightseeing",
            neighborhood: "Connaught Place",
            title: "Explore Connaught Place",
            tip: "Georgian colonnades, bookshops, and street chai.",
            costInr: 0,
            booked: false,
            x: 72,
            y: 36,
          },
        ],
      },
      {
        title: "Historical Delhi & Chandni Chowk",
        stops: [
          {
            id: "d-d2-1",
            time: "09:30-12:00",
            category: "Culture",
            neighborhood: "Old Delhi",
            title: "Visit Red Fort",
            tip: "Book ASI QR ticket ahead to skip queues.",
            costInr: 500,
            booked: false,
            x: 34,
            y: 32,
            travelMinutesToNext: 15,
          },
          {
            id: "d-d2-2",
            time: "16:00-18:00",
            category: "Dining",
            neighborhood: "Chandni Chowk",
            title: "Chandni Chowk Street-Food Tour",
            tip: "Try paranthe, jalebi, and dahi bhalla.",
            costInr: 600,
            booked: false,
            x: 68,
            y: 54,
          },
        ],
      },
    ],
  },
  "Leh-Ladakh": {
    locationLabel: "Leh-Ladakh, India",
    arrCityCode: "IXL",
    title: "Leh-Ladakh Mountain Passes",
    dateRange: "Jun 10 – Jun 15, 2027",
    artwork: "mountain",
    flights: (dep) => [
      {
        id: "fl-ixl-1",
        code: "AI",
        airline: "Air India",
        flightNumber: "AI 445",
        baggage: "20kg Check-in",
        badge: "Fastest",
        depCode: dep,
        depTime: "06:30",
        arrCode: "IXL",
        arrTime: "08:05",
        duration: "1h 35m",
        stopsLabel: "Non-stop",
        returnSummary: `IXL 08:50 → ${dep} 10:25`,
        pricePerPersonInr: 9800,
      },
      {
        id: "fl-ixl-2",
        code: "6E",
        airline: "IndiGo",
        flightNumber: "6E 2091",
        baggage: "15kg Check-in",
        badge: "Best Value",
        depCode: dep,
        depTime: "07:10",
        arrCode: "IXL",
        arrTime: "08:50",
        duration: "1h 40m",
        stopsLabel: "Non-stop",
        returnSummary: `IXL 09:30 → ${dep} 11:10`,
        pricePerPersonInr: 8400,
      },
    ],
    stays: [
      {
        id: "st-ixl-1",
        name: "The Grand Dragon Ladakh",
        neighborhood: "Old Road, Leh",
        rating: 4.8,
        roomType: "Stok Kangri View Room",
        amenities: ["Heated Rooms", "Oxygen Support", "Mountain Deck"],
        pricePerNightInr: 9600,
      },
      {
        id: "st-ixl-2",
        name: "Stok Palace Heritage",
        neighborhood: "Stok Village",
        rating: 4.9,
        roomType: "Royal Courtyard Suite",
        amenities: ["200-yr Palace", "Organic Ladakhi Kitchen"],
        pricePerNightInr: 13800,
      },
    ],
    baseDays: [
      {
        title: "Leh Acclimatization & Shanti Stupa",
        stops: [
          {
            id: "l-d1-1",
            time: "10:30",
            category: "Culture",
            neighborhood: "Changspa",
            title: "Shanti Stupa Sunset Overlook",
            tip: "Take slow steps on Day 1 for high-altitude acclimatization.",
            costInr: 200,
            booked: false,
            x: 34,
            y: 42,
            travelMinutesToNext: 15,
          },
          {
            id: "l-d1-2",
            time: "13:30",
            category: "Dining",
            neighborhood: "Main Bazaar",
            title: "Tibetan Kitchen Thukpa & Momos",
            tip: "Warm ginger-lemon-honey tea helps acclimatize.",
            costInr: 900,
            booked: false,
            x: 64,
            y: 52,
          },
        ],
      },
      {
        title: "Pangong Tso & Chang La Pass",
        stops: [
          {
            id: "l-d2-1",
            time: "07:30",
            category: "Adventure",
            neighborhood: "Chang La",
            title: "Cross Chang La Pass (17,590 ft)",
            tip: "Carry windproof layers and hot water flask.",
            costInr: 2500,
            booked: true,
            x: 44,
            y: 34,
            travelMinutesToNext: 45,
          },
          {
            id: "l-d2-2",
            time: "13:00",
            category: "Sightseeing",
            neighborhood: "Pangong Lake",
            title: "Pangong Tso Turquoise Shoreline",
            tip: "Colors shift from cobalt to emerald through the afternoon.",
            costInr: 600,
            booked: false,
            x: 76,
            y: 56,
          },
        ],
      },
    ],
  },
};

function makeCustomTemplate(destination: string): DestinationTemplate {
  const clean = destination.trim() || "Bali";
  const lower = clean.toLowerCase();
  const artwork: ArtworkVariant =
    lower.includes("bali") || lower.includes("amalfi")
      ? "beach"
      : lower.includes("leh") || lower.includes("ladakh") || lower.includes("manali")
        ? "mountain"
        : lower.includes("udaipur") || lower.includes("jaipur")
          ? "palace"
          : "temple";

  const code = clean.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "DST";

  return {
    locationLabel: clean,
    arrCityCode: code === "BAL" ? "DPS" : code === "AMA" ? "NAP" : code === "LEH" ? "IXL" : code,
    title: `${clean} Curated Escape`,
    dateRange: "Dec 18 – Dec 22, 2026",
    artwork,
    flights: (dep) => {
      const arr = code === "BAL" ? "DPS" : code === "AMA" ? "NAP" : code === "LEH" ? "IXL" : code;
      return [
        {
          id: `fl-${code}-1`,
          code: "SQ",
          airline: "TripBuddy Preferred Air",
          flightNumber: "TB 412",
          baggage: "25kg Check-in",
          badge: "Fastest",
          depCode: dep,
          depTime: "09:40",
          arrCode: arr,
          arrTime: "15:15",
          duration: "5h 35m",
          stopsLabel: "Non-stop",
          returnSummary: `${arr} 17:10 → ${dep} 22:30`,
          pricePerPersonInr: 28500,
        },
        {
          id: `fl-${code}-2`,
          code: "AI",
          airline: "Star Connect Airways",
          flightNumber: "SC 208",
          baggage: "20kg Check-in",
          badge: "Best Value",
          depCode: dep,
          depTime: "13:15",
          arrCode: arr,
          arrTime: "20:05",
          duration: "6h 50m",
          stopsLabel: "1 Stop",
          returnSummary: `${arr} 11:45 → ${dep} 18:20`,
          pricePerPersonInr: 23200,
        },
        {
          id: `fl-${code}-3`,
          code: "EK",
          airline: "Emirates Premier",
          flightNumber: "EK 509",
          baggage: "30kg + Free Change",
          badge: "Flexible",
          depCode: dep,
          depTime: "21:10",
          arrCode: arr,
          arrTime: "06:40+1",
          duration: "6h 00m",
          stopsLabel: "Non-stop",
          returnSummary: `${arr} 19:40 → ${dep} 01:15+1`,
          pricePerPersonInr: 33900,
        },
      ];
    },
    stays: [
      {
        id: `st-${code}-1`,
        name: `${clean} Boutique Sanctuary`,
        neighborhood: `Central ${clean}`,
        rating: 4.9,
        roomType: "Panoramic Terrace Suite",
        amenities: ["Pool & Spa", "Artisan Breakfast", "Free Cancellation"],
        pricePerNightInr: 11200,
      },
      {
        id: `st-${code}-2`,
        name: `Grand Horizon ${clean}`,
        neighborhood: `${clean} Waterfront`,
        rating: 4.8,
        roomType: "Signature Villa",
        amenities: ["Infinity Lounge", "Airport Transfer", "24h Concierge"],
        pricePerNightInr: 18900,
      },
      {
        id: `st-${code}-3`,
        name: `${clean} Design Loft`,
        neighborhood: `Old Quarter · ${clean}`,
        rating: 4.6,
        roomType: "Studio Double",
        amenities: ["Roastery Cafe", "Bike Share", "High-Speed WiFi"],
        pricePerNightInr: 6200,
      },
    ],
    baseDays: [
      {
        title: `${clean} Arrival & Sunset Viewpoint`,
        stops: [
          {
            id: `${code}-d1-1`,
            time: "11:00",
            category: "Culture",
            neighborhood: `Old ${clean}`,
            title: `${clean} Heritage Quarter Walk`,
            tip: "Start at the main square for artisan coffee and local architecture.",
            costInr: 900,
            booked: true,
            x: 32,
            y: 38,
            travelMinutesToNext: 16,
          },
          {
            id: `${code}-d1-2`,
            time: "14:00",
            category: "Food",
            neighborhood: "Market District",
            title: `${clean} Kitchen & Tasting Table`,
            tip: "Ask for the chef's seasonal regional platter.",
            costInr: 1800,
            booked: false,
            x: 54,
            y: 54,
            travelMinutesToNext: 20,
          },
          {
            id: `${code}-d1-3`,
            time: "17:45",
            category: "Sightseeing",
            neighborhood: "West Ridge",
            title: `${clean} Golden Hour Overlook`,
            tip: "Arrive 30 minutes before sunset for panoramic photos.",
            costInr: 600,
            booked: false,
            x: 74,
            y: 40,
          },
        ],
      },
      {
        title: `Hidden Gems & Local Markets`,
        stops: [
          {
            id: `${code}-d2-1`,
            time: "09:30",
            category: "Sightseeing",
            neighborhood: "North Trail",
            title: `Morning Botanical & Scenic Trail`,
            tip: "Quiet shaded path ideal before midday sun.",
            costInr: 700,
            booked: false,
            x: 30,
            y: 50,
            travelMinutesToNext: 18,
          },
          {
            id: `${code}-d2-2`,
            time: "15:00",
            category: "Food",
            neighborhood: "Waterfront",
            title: `Sunset Promenade & Gelato`,
            tip: "Walk along the boardwalk into dusk.",
            costInr: 1400,
            booked: false,
            x: 68,
            y: 58,
          },
        ],
      },
    ],
  };
}

export function buildTripForDestination(params: {
  id?: string;
  destination: string;
  daysCount: number;
  depCityCode?: string;
  travelerMode?: Trip["travelerMode"];
  vibes?: string[];
  status?: "upcoming" | "past";
  completedBadge?: string;
  customTitle?: string;
}): Trip {
  const destInput = params.destination.trim() || "Goa";
  const matchedKey = Object.keys(DESTINATION_TEMPLATES).find(
    (k) => k.toLowerCase() === destInput.toLowerCase(),
  );
  const template = matchedKey
    ? DESTINATION_TEMPLATES[matchedKey]
    : makeCustomTemplate(destInput);

  const depCode = params.depCityCode ?? "BOM";
  const mode = params.travelerMode ?? "Group";
  const squad = defaultSquadForMode(mode);
  const flights = template.flights(depCode);
  const stays = template.stays;
  const selectedFlight = flights[0];
  const selectedStay = stays[0];

  const tripKey = params.id ?? destInput.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const count = Math.max(1, Math.min(14, params.daysCount));
  const days: DayPlan[] = Array.from({ length: count }, (_, idx) => {
    const source = template.baseDays[idx % template.baseDays.length];
    return {
      day: idx + 1,
      title: idx < template.baseDays.length ? source.title : `${destInput} Day ${idx + 1} Exploration`,
      stops: source.stops.map((s, sIdx) => ({
        ...s,
        id: `${tripKey}-d${idx + 1}-s${sIdx + 1}`,
      })),
    };
  });

  const highlightTitle = days[0]?.stops[days[0].stops.length - 1]?.title ?? `${destInput} Sunset Highlight`;
  const nights = Math.max(1, count - 1);
  const flightDeposit = selectedFlight.pricePerPersonInr * Math.min(2, squad.length);
  const stayDeposit = selectedStay.pricePerNightInr * nights;
  const participantIds = squad.map((m) => m.id);

  return {
    id: tripKey,
    destination: matchedKey ?? destInput,
    locationLabel: template.locationLabel,
    title: params.customTitle ?? template.title,
    dateRange: template.dateRange,
    status: params.status ?? "upcoming",
    completedBadge: params.completedBadge,
    artwork: template.artwork,
    depCityCode: depCode,
    arrCityCode: template.arrCityCode,
    travelerMode: mode,
    vibes: params.vibes ?? ["Beaches & Sunsets", "Local Food"],
    days,
    selectedFlightId: selectedFlight.id,
    flightOptions: flights,
    selectedStayId: selectedStay.id,
    stayOptions: stays,
    squad,
    consensus: [
      {
        id: "con-flight",
        kind: "Flight",
        title: `${selectedFlight.airline} ${selectedFlight.flightNumber} (${depCode} → ${template.arrCityCode})`,
        subtitle: `${selectedFlight.depTime} · ${selectedFlight.stopsLabel}`,
        upvotes: squad.length,
        downvotes: 0,
        userVote: "up",
        locked: false,
      },
      {
        id: "con-stay",
        kind: "Hotel",
        title: selectedStay.name,
        subtitle: `${selectedStay.neighborhood} · ★ ${selectedStay.rating}`,
        upvotes: squad.length,
        downvotes: 0,
        userVote: "up",
        locked: false,
      },
      {
        id: "con-highlight",
        kind: "Highlight",
        title: highlightTitle,
        subtitle: "Day 1 Highlight",
        upvotes: Math.max(1, Math.ceil(squad.length / 2)),
        downvotes: 0,
        userVote: "up",
        locked: false,
      },
    ],
    polls: [
      {
        id: "poll-1",
        question: "Preferred local transport?",
        votedOptionId: "p1-o1",
        options: [
          { id: "p1-o1", label: "Rent Scooters / Self-Drive", votes: 2 },
          { id: "p1-o2", label: "Dedicated AC Cab", votes: 0 },
        ],
      },
      {
        id: "poll-2",
        question: "Saturday night plan?",
        votedOptionId: "p2-o1",
        options: [
          { id: "p2-o1", label: "Sunset Beachfront Dinner", votes: 1 },
          { id: "p2-o2", label: "Live Music & Night Market", votes: 1 },
        ],
      },
    ],
    expenses: [
      {
        id: "ex1",
        title: `Group Flights (${selectedFlight.airline})`,
        amountInr: flightDeposit,
        category: "Flights",
        paidById: squad[0].id,
        splitMode: "Equal Split",
        participantIds,
      },
      {
        id: "ex2",
        title: `${selectedStay.name} Deposit`,
        amountInr: stayDeposit,
        category: "Stays",
        paidById: squad[1]?.id ?? squad[0].id,
        splitMode: "Equal Split",
        participantIds,
      },
      {
        id: "ex3",
        title: "Welcome Sunset Dinner",
        amountInr: 4400,
        category: "Food",
        paidById: squad[0].id,
        splitMode: "Equal Split",
        participantIds,
      },
    ],
    settledKeys: [],
  };
}

export function createInitialTrips(): Trip[] {
  const goa = buildTripForDestination({
    id: "trip-goa-up",
    destination: "Goa",
    daysCount: 4,
    depCityCode: "BOM",
    travelerMode: "Group",
    status: "upcoming",
    customTitle: "Goa Monsoon Escape",
  });

  const kyoto = buildTripForDestination({
    id: "trip-kyoto-up",
    destination: "Kyoto",
    daysCount: 5,
    depCityCode: "BOM",
    travelerMode: "Couple",
    status: "upcoming",
    customTitle: "Kyoto Autumn Trail",
  });

  const udaipur = buildTripForDestination({
    id: "trip-udaipur-past",
    destination: "Udaipur",
    daysCount: 3,
    depCityCode: "BOM",
    travelerMode: "Couple",
    status: "past",
    completedBadge: "COMPLETED • OCT 2026",
    customTitle: "Udaipur Royal Weekend",
  });

  const manali = buildTripForDestination({
    id: "trip-manali-past",
    destination: "Manali",
    daysCount: 4,
    depCityCode: "DEL",
    travelerMode: "Group",
    status: "past",
    completedBadge: "COMPLETED • FEB 2026",
    customTitle: "Manali Snow Retreat",
  });

  return [goa, kyoto, udaipur, manali];
}

export function getSelectedFlight(trip: Trip): FlightOption {
  return (
    trip.flightOptions.find((f) => f.id === trip.selectedFlightId) ??
    trip.flightOptions[0]
  );
}

export function getSelectedStay(trip: Trip): StayOption {
  return (
    trip.stayOptions.find((s) => s.id === trip.selectedStayId) ??
    trip.stayOptions[0]
  );
}

export function computeTripTotals(trip: Trip) {
  const flight = getSelectedFlight(trip);
  const stay = getSelectedStay(trip);
  const travelers = Math.max(1, trip.squad.length);
  const nights = Math.max(1, trip.days.length - 1);
  const rooms = Math.max(1, Math.ceil(travelers / 2));
  const flightTotalInr = flight.pricePerPersonInr * travelers;
  const stayTotalInr = stay.pricePerNightInr * nights * rooms;
  const stopsTotalInr = trip.days.reduce(
    (sum, d) => sum + d.stops.reduce((s, stop) => s + stop.costInr, 0),
    0,
  );
  return {
    travelers,
    nights,
    rooms,
    flightTotalInr,
    stayTotalInr,
    stopsTotalInr,
    grandTotalInr: flightTotalInr + stayTotalInr + stopsTotalInr,
  };
}

export function computeSettlements(trip: Trip): {
  totalSpendInr: number;
  perPersonInr: number;
  yourNetInr: number;
  transfers: SettlementTransfer[];
} {
  const balances = new Map<string, number>();
  for (const m of trip.squad) {
    balances.set(m.id, 0);
  }

  let totalSpendInr = 0;
  for (const ex of trip.expenses) {
    totalSpendInr += ex.amountInr;
    const validParticipants = ex.participantIds.filter((id) => balances.has(id));
    const shareGroup =
      validParticipants.length > 0 ? validParticipants : trip.squad.map((m) => m.id);
    const share = ex.amountInr / shareGroup.length;

    balances.set(ex.paidById, (balances.get(ex.paidById) ?? 0) + ex.amountInr);
    for (const pid of shareGroup) {
      balances.set(pid, (balances.get(pid) ?? 0) - share);
    }
  }

  const yourId = trip.squad[0]?.id ?? "m1";
  const yourNetInr = Math.round(balances.get(yourId) ?? 0);
  const perPersonInr =
    trip.squad.length > 0 ? Math.round(totalSpendInr / trip.squad.length) : 0;

  // Greedy debt simplification
  const debtors: { id: string; name: string; amount: number }[] = [];
  const creditors: { id: string; name: string; amount: number }[] = [];

  for (const m of trip.squad) {
    const bal = Math.round(balances.get(m.id) ?? 0);
    if (bal < -1) debtors.push({ id: m.id, name: m.name, amount: -bal });
    else if (bal > 1) creditors.push({ id: m.id, name: m.name, amount: bal });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const amt = Math.min(d.amount, c.amount);
    if (amt > 0) {
      transfers.push({
        key: `${d.id}-${c.id}-${amt}`,
        fromId: d.id,
        fromName: d.name,
        toId: c.id,
        toName: c.name,
        amountInr: amt,
      });
    }
    d.amount -= amt;
    c.amount -= amt;
    if (d.amount <= 1) i++;
    if (c.amount <= 1) j++;
  }

  return { totalSpendInr, perPersonInr, yourNetInr, transfers };
}

export function parseChatTripRequest(input: string): {
  destination: string;
  days: number;
  depCity: string;
  mode: Trip["travelerMode"];
} {
  const text = input.trim();
  const lower = text.toLowerCase();

  let destination = "Goa";
  for (const candidate of ["Kyoto", "Goa", "Udaipur", "Manali", "Bali", "Amalfi Coast", "Leh-Ladakh"]) {
    if (lower.includes(candidate.toLowerCase())) {
      destination = candidate;
      break;
    }
  }
  if (destination === "Goa" && !lower.includes("goa")) {
    const toMatch = text.match(/\b(?:to|in)\s+([A-Z][a-zA-Z\s-]{2,20})/);
    if (toMatch?.[1]) {
      destination = toMatch[1].trim().split(/\s+(?:with|for|from)\b/i)[0].trim();
    }
  }

  const dayMatch = lower.match(/(\d+)\s*-?\s*day/);
  const days = dayMatch ? Math.max(2, Math.min(10, Number(dayMatch[1]))) : 4;

  let depCity = "BOM";
  if (lower.includes("delhi") || lower.includes("del")) depCity = "DEL";
  else if (lower.includes("bengaluru") || lower.includes("bangalore") || lower.includes("blr")) depCity = "BLR";
  else if (lower.includes("hyderabad") || lower.includes("hyd")) depCity = "HYD";
  else if (lower.includes("new york") || lower.includes("jfk")) depCity = "JFK";
  else if (lower.includes("london") || lower.includes("lhr")) depCity = "LHR";

  let mode: Trip["travelerMode"] = "Group";
  if (lower.includes("solo")) mode = "Solo";
  else if (lower.includes("couple") || lower.includes("honeymoon")) mode = "Couple";
  else if (lower.includes("family")) mode = "Family";

  return { destination, days, depCity, mode };
}

export function createRefinedStop(query: string, destination: string, index: number): StopItem {
  const lower = query.toLowerCase();
  const posX = 28 + ((index * 23) % 52);
  const posY = 30 + ((index * 19) % 44);

  if (lower.includes("sunset")) {
    return {
      id: `stop-ref-${Date.now()}`,
      time: "17:45",
      category: "Sightseeing",
      neighborhood: `${destination} Ridge`,
      title: "Hidden Sunset Ridge Overlook",
      tip: "Arrive 25 mins before sunset for unobstructed golden-hour views.",
      costInr: 400,
      booked: false,
      x: posX,
      y: posY,
    };
  }
  if (lower.includes("food") || lower.includes("coffee") || lower.includes("cafe")) {
    return {
      id: `stop-ref-${Date.now()}`,
      time: "15:30",
      category: "Food",
      neighborhood: "Old Quarter",
      title: `Artisan Coffee & Local Tasting House`,
      tip: "Try the house single-origin pour-over and seasonal pastry.",
      costInr: 1200,
      booked: false,
      x: posX,
      y: posY,
    };
  }
  return {
    id: `stop-ref-${Date.now()}`,
    time: "16:00",
    category: "Culture",
    neighborhood: `${destination} Center`,
    title: query.trim().length > 3 ? query.trim() : `${destination} Local Gem`,
    tip: "Curated by TripBuddy AI based on your schedule flow.",
    costInr: 1000,
    booked: false,
    x: posX,
    y: posY,
  };
}

export function generateThreadId(): string {
  const chars = "0123456789abcdef";
  let hex = "";
  for (let i = 0; i < 32; i++) {
    hex += chars[Math.floor(Math.random() * 16)];
  }
  return `user_${hex}`;
}

export function getOrCreateThreadId(): string {
  if (typeof window === "undefined") {
    return "user_64b6e952569c4716b9e75f06b916365f";
  }
  try {
    let tid = window.localStorage.getItem("tripbuddy_thread_id");
    if (!tid || !/^user_[0-9a-f]{32}$/i.test(tid)) {
      tid = generateThreadId();
      window.localStorage.setItem("tripbuddy_thread_id", tid);
    }
    return tid;
  } catch {
    return generateThreadId();
  }
}

export function getCoordinatesForCity(
  depCity: string,
  customLat: number | null,
  customLon: number | null,
): { latitude: number; longitude: number } {
  if (customLat !== null && customLon !== null) {
    return { latitude: customLat, longitude: customLon };
  }
  const found = CITY_MAP.find((c) => c.code === depCity) ?? CITY_MAP[4];
  return { latitude: found.lat, longitude: found.lon };
}

export function parseTripPrompt(
  text: string,
  current: {
    destination: string;
    depCity: string;
    duration: number;
    mode: Trip["travelerMode"];
    budget: string;
    vibes: string[];
  },
) {
  const next = { ...current, vibes: [...current.vibes] };
  const low = text.toLowerCase();

  const dayM = low.match(/(\d{1,2})\s*(?:-|\s)?(?:days?|nights?|d\b)/i);
  if (dayM) next.duration = Math.max(1, Math.min(14, Number(dayM[1])));

  const budM = low.match(/(?:budget|under|within)[^\d]{0,12}(\d[\d,]*)/i);
  if (budM) next.budget = budM[1].replace(/,/g, "");

  if (/\bsolo\b|\b1\s*person\b/i.test(low)) next.mode = "Solo";
  else if (/\bcouple\b|\b2\s*(?:people|adults|pax)\b|\bhoneymoon\b/i.test(low)) next.mode = "Couple";
  else if (/\bfamily\b|\bkids\b/i.test(low)) next.mode = "Family";
  else if (/\bfriends\b|\bgroup\b|\bsquad\b|\b[3-9]\s*people\b/i.test(low)) next.mode = "Group";

  const fromM = low.match(/from\s+([a-z\s]{3,16})/i);
  if (fromM) {
    const hit = CITY_MAP.find((c) => c.rx.test(fromM[1]));
    if (hit) next.depCity = hit.code;
  }

  const known = [
    "Delhi",
    "Goa",
    "Kyoto",
    "Udaipur",
    "Manali",
    "Bali",
    "Amalfi Coast",
    "Leh-Ladakh",
    "Dubai",
    "Singapore",
  ];
  const knownHit = known.find((k) =>
    new RegExp(`\\b${k.split("-")[0]}\\b`, "i").test(text),
  );
  if (knownHit) {
    next.destination = knownHit;
  } else {
    const toM = text.match(
      /\b(?:to|in)\s+([A-Z][a-zA-Z\s-]{2,20}?)(?:\s+for|\s+from|\s+under|\s+with|,|$)/,
    );
    if (toM?.[1]) next.destination = toM[1].trim();
  }

  const vibeRules = [
    { v: "Beaches & Sunsets", rx: /beach|sunset|coast|island|sea/i },
    { v: "Local Food", rx: /food|cafe|street|cuisine|eat|matcha|dhaba/i },
    { v: "Culture & Heritage", rx: /cultur|temple|fort|museum|heritage|history/i },
    { v: "Nightlife", rx: /nightlife|party|club|bar|pub/i },
    { v: "Slow & Relaxed", rx: /relax|slow|calm|chill|spa/i },
    { v: "Adventure", rx: /adventure|trek|hike|kayak|bike|mountain/i },
  ];
  vibeRules.forEach((r) => {
    if (r.rx.test(low) && !next.vibes.includes(r.v)) {
      next.vibes.push(r.v);
    }
  });

  return next;
}

export function inferStopCategory(name = "", loc = ""): string {
  const s = `${name} ${loc}`.toLowerCase();
  if (/airport|transfer|metro|cab|train|flight|check-?out|departure/.test(s)) return "Transit";
  if (/check-?in|rest|hotel/.test(s) && !/dinner|breakfast|lunch/.test(s)) return "Stay";
  if (/breakfast|lunch|dinner|food|dhaba|cafe|café|restaurant|eat|street-food/.test(s)) return "Dining";
  if (/shop|market|bazaar|haat|souvenir|mall/.test(s)) return "Shopping";
  if (/fort|temple|mosque|masjid|tomb|museum|palace|heritage|cultural|minar/.test(s)) return "Culture";
  return "Sightseeing";
}

export function parseHotelsFromApi(
  answer = "",
  hotelResults = "",
  fallbackDest = "Destination",
): StayOption[] {
  const hotels: StayOption[] = [];
  const lines = String(answer || "").split("\n");
  for (const line of lines) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);
    if (cells.length >= 4 && /^\d+$/.test(cells[0])) {
      const nameArea = cells[1].replace(/\*\*/g, "");
      const parts = nameArea.split(/[–—-]/);
      const name = (parts[0] || nameArea).trim();
      const area = (parts.slice(1).join(" - ") || fallbackDest).trim();
      const rateNum = Number(String(cells[2] || "").replace(/[^0-9]/g, "")) || 1500;
      const features = (cells[3] || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 4);
      let url = "";
      const linkMatch = (cells[4] || "").match(/\((https?:\/\/[^\s)]+)\)/);
      if (linkMatch) url = linkMatch[1];
      hotels.push({
        id: `ht-api-${hotels.length}`,
        name,
        area: undefined as never,
        neighborhood: area,
        rating: Number((4.5 + (hotels.length % 4) * 0.1).toFixed(1)),
        roomType: "Double Occupancy Room",
        pricePerNightInr: rateNum,
        amenities: features.length ? features : ["Free Wi-Fi", "Central Location"],
        url,
      } as StayOption);
    }
  }
  if (!hotels.length && hotelResults) {
    const blocks = String(hotelResults).split(/\n\s*\n/).filter(Boolean);
    blocks.forEach((blk, idx) => {
      const titleM = blk.match(/\*\*(.+?)\*\*/);
      const urlM = blk.match(/(https?:\/\/[^\s]+)/);
      if (titleM || urlM) {
        hotels.push({
          id: `ht-res-${idx}`,
          name: titleM ? titleM[1].trim() : `Curated Stay #${idx + 1}`,
          neighborhood: fallbackDest,
          rating: 4.6,
          roomType: "Standard Room",
          pricePerNightInr: 1500,
          amenities: ["Curated Source", "Budget Friendly"],
          url: urlM ? urlM[1].trim() : "",
        });
      }
    });
  }
  return hotels;
}

export function hydrateTripFromApiResponse(
  apiData: TravelApiResponse,
  requestMeta: {
    message?: string;
    destination?: string;
    depCity?: string;
    mode?: Trip["travelerMode"];
    vibes?: string[];
  } = {},
  sourceLabel = "Live Backend",
): Trip {
  const it = apiData.itinerary;
  const dest =
    it?.destination || requestMeta.destination || "Delhi, India";
  const shortName = dest.split(",")[0].trim().slice(0, 14) || "Trip";
  const duration =
    Number(it?.duration_days) || it?.days?.length || 4;
  const mode = requestMeta.mode || "Couple";
  const depCity = requestMeta.depCity || "JFK";

  const base = buildTripForDestination({
    id: `api-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    destination: shortName,
    daysCount: duration,
    depCityCode: depCity,
    travelerMode: mode,
    vibes: requestMeta.vibes ?? ["Culture & Heritage", "Local Food"],
    customTitle: `${duration}-Day ${shortName} AI Plan`,
  });

  base.destination = shortName;
  base.locationLabel = dest;
  base.apiSource = sourceLabel;
  base.llmCalls = apiData.llm_calls ?? null;
  base.threadId = apiData.thread_id || null;
  base.rawAnswer = apiData.answer || "";
  base.flightResultsText = apiData.flight_results || "";
  base.hotelResultsText = apiData.hotel_results || "";
  base.apiEstimatedTotal =
    typeof it?.estimated_total_cost === "number"
      ? it.estimated_total_cost
      : null;
  base.recommendations = Array.isArray(it?.recommendations)
    ? it.recommendations.map((txt, idx) => ({
        id: `rec-${idx}`,
        text: String(txt),
        done: false,
      }))
    : [];

  if (Array.isArray(it?.days) && it.days.length > 0) {
    base.days = it.days.map((d, dIdx) => {
      const acts = Array.isArray(d.activities) ? d.activities : [];
      return {
        day: Number(d.day) || dIdx + 1,
        title: String(d.title || `Day ${dIdx + 1}`).replace(
          /^Day\s*\d+\s*[:–—-]\s*/i,
          "",
        ),
        stops: acts.map((a, aIdx) => {
          const total = Math.max(1, acts.length);
          const t = total === 1 ? 0.5 : aIdx / (total - 1);
          const x = Math.round(
            20 + t * 60 + Math.sin(aIdx * 1.9 + dIdx) * 8,
          );
          const y = Math.round(
            22 +
              (aIdx % 2 === 0 ? 0.25 : 0.72) * 52 +
              Math.cos(aIdx + dIdx) * 6,
          );
          return {
            id: `api-st-${dIdx + 1}-${aIdx}-${Math.random().toString(36).slice(2, 5)}`,
            time: a.time || "09:00",
            category: inferStopCategory(a.name, a.location),
            title: a.name || "Activity",
            neighborhood: a.location || shortName,
            tip: a.location
              ? `Location: ${a.location}`
              : "Scheduled by TripBuddy AI",
            costInr: Number(a.estimated_cost) || 0,
            x: Math.max(14, Math.min(86, x)),
            y: Math.max(16, Math.min(84, y)),
            booked: false,
            travelMinutesToNext: aIdx < acts.length - 1 ? 18 : undefined,
          };
        }),
      };
    });
  }

  const parsedHotels = parseHotelsFromApi(
    apiData.answer,
    apiData.hotel_results,
    dest,
  );
  if (parsedHotels.length > 0) {
    base.stayOptions = parsedHotels;
    base.selectedStayId = parsedHotels[1]?.id || parsedHotels[0].id;
    const chosenStay =
      parsedHotels.find((h) => h.id === base.selectedStayId) || parsedHotels[0];
    base.consensus = base.consensus.map((c) =>
      c.kind === "Hotel" && chosenStay
        ? {
            ...c,
            title: chosenStay.name,
            subtitle: `${chosenStay.neighborhood} · ★ ${chosenStay.rating}`,
          }
        : c,
    );
  }

  base.saved = true;
  return base;
}

export const SAMPLE_DELHI_API_RESPONSE: TravelApiResponse = {
  success: true,
  thread_id: "user_64b6e952569c4716b9e75f06b916365f",
  answer:
    "**✈️ 7‑Day Delhi Adventure for 2 People – ₹20,000 Budget**  \n\n---\n\n## 1️⃣ Trip Summary  \n| Item | Details |\n|------|---------|\n| **Destination** | Delhi, India |\n| **Travelers** | 2 adults |\n| **Length of stay** | 7 days / 6 nights |\n| **Travel dates** | (you choose – e.g., 1 Nov 2026 – 7 Nov 2026) |\n| **Overall budget** | **₹20,000** (≈ $240) – includes flights, hotel, meals, local transport, entry fees & modest souvenirs |\n| **Travel style** | Budget‑friendly, cultural immersion, mix of sightseeing & free time |\n\n---\n\n## 2️⃣ Flight Information  \n\n- **Route:** New York (LGA) → Delhi (DEL) – Round‑trip for 2 pax  \n- **Live flight status:** *No live flight data available from the AviationStack endpoint.*  \n- **What this means:** The API can confirm whether a flight is operating, but it **does not return ticket prices**.  \n\n**Next steps to secure airfare**\n\n| Action | Suggested tool / tip |\n|--------|----------------------|\n| **Search for fares** | Use a flight‑pricing engine such as **Amadeus**, **Skyscanner**, **Google Flights**, or a low‑cost carrier site (e.g., Air India, United, or Norwegian). |\n| **Target price** | For a ₹20 k total budget, aim for **≈ ₹8,000 – ₹9,000 per person** (≈ ₹16 k – ₹18 k for two) on a round‑trip. Look for “Economy – Basic” fares, flexible dates, and consider a **stop‑over** (e.g., via Europe or the Middle East) to keep costs down. |\n| **Book early** | Prices for trans‑Atlantic routes drop 6‑8 weeks before departure; set price alerts. |\n| **Payment tip** | Some Indian banks waive foreign‑transaction fees; check with your card issuer. |\n\n---\n\n## 3️⃣ Hotel Suggestions (₹ ≤ 2,000 / night)\n\nAll options are centrally located, well‑rated by budget travelers, and fall comfortably under the **₹2,000 per night** ceiling (≈ ₹12,000 for 6 nights). Prices shown are **average per night for a double‑occupancy room** and may vary with season.\n\n| # | Hotel (Area) | Approx. Rate (₹) | Key Features | Quick Link |\n|---|--------------|------------------|--------------|------------|\n| 1 | **Hotel Hari Piorko** – Paharganj | 1,300 | Rooftop restaurant, free Wi‑Fi, 5‑min walk to New Delhi Railway Station | [Travelyne](https://www.travelyne.com/blogs/budget-hotels-delhi.html) |\n| 2 | **Hotel Sun International** – Karol Bagh | 1,500 | Clean rooms, complimentary breakfast, near metro station | [Travelfika](https://www.travelfika.com/tourism/delhi/delhi-trip-cost) |\n| 3 | **Hotel Grand Godwin** – Connaught Place | 1,800 | Central location, 24‑hr front desk, easy access to CP market | [BookYourOwn](https://www.bookyourown.net/blog/how-to-find-budget-hotels-in-delhi-under-2000) |\n| 4 | **Hotel Bright** – Paharganj | 1,200 | Budget‑friendly, shared lounge, close to Delhi Metro | [DelhiHotelGuide](https://delhihotelguide9.wordpress.com/2026/04/27/budget-to-luxury-best-hotels-in-delhi-for-every-type-of-traveler) |\n| 5 | **Hotel Sunflower** – Laxmi Nagar | 1,600 | Quiet neighborhood, free parking, near market | [Travel Vacations Odoo](https://travelvacations.odoo.com/blog/our-blog-1/top-budget-friendly-hotels-in-delhi-for-smart-travelers-240) |\n\n**Recommendation:** Book **Hotel Sun International** (Karol Bagh) – it sits on the metro line, offers a complimentary breakfast (helps shave a few hundred rupees off daily food costs), and is within walking distance of many Day‑1 activities.\n\n*Tip:* Use **booking.com**, **MakeMyTrip**, or **Agoda** with the “price‑lowest first” filter; reserve a **non‑refundable** rate if your dates are firm for extra savings.\n\n---\n\n## 4️⃣ Day‑by‑Day Itinerary  \n\n> **All times are local (IST).**  \n> **Estimated costs** are per activity **for the two travelers** unless otherwise noted.\n\n### Day 1 – Arrival & Connaught Place  \n| Time | Activity | Location | Cost (₹) |\n|------|----------|----------|----------|\n| 09:00‑10:30 | Arrival & transfer to hotel (airport taxi/shared cab) | IGI Airport → Hotel | 500 |\n| 11:00‑13:00 | Check‑in, rest | Hotel Sun International | – |\n| 13:30‑14:30 | Lunch at a local dhaba | Karol Bagh | 500 |\n| 15:00‑18:00 | Stroll & shop around Connaught Place | CP | – |\n| 19:00‑20:30 | Dinner (hotel restaurant) | Hotel | 500 |\n\n### Day 2 – Historical Delhi  \n| Time | Activity | Location | Cost |\n|------|----------|----------|------|\n| 08:00‑09:00 | Breakfast (hotel) | Hotel | – |\n| 09:30‑12:00 | Red Fort (entry) | Red Fort | 500 |\n| 12:30‑13:30 | Lunch | Nearby restaurant | 500 |\n| 14:00‑15:30 | Jama Masjid (free) | Jama Masjid | – |\n| 16:00‑18:00 | Chandni Chowk street‑food tour | Chandni Chowk | 600 |\n| 19:30‑20:30 | Dinner (hotel) | Hotel | 500 |\n\n### Day 3 – Museums & Monuments  \n| Time | Activity | Location | Cost |\n|------|----------|----------|------|\n| 08:00‑09:00 | Breakfast | Hotel | – |\n| 09:30‑12:00 | National Museum (entry) | Janpath | 400 |\n| 12:30‑13:30 | Lunch | Hotel/nearby eatery | 500 |\n| 13:30‑15:00 | India Gate & Rashtrapati Bhavan view (free) | India Gate area | – |\n| 15:30‑17:00 | Lodhi Gardens (free) | Lodhi Gardens | – |\n| 19:30‑20:30 | Dinner | Hotel | 500 |\n\n### Day 4 – Akshardham Day Trip  \n| Time | Activity | Location | Cost |\n|------|----------|----------|------|\n| 08:00‑09:00 | Breakfast | Hotel | – |\n| 09:00‑10:00 | Metro to Akshardham (round‑trip) | Delhi Metro | 200 |\n| 10:30‑13:30 | Akshardham Temple (entry + water show) | Akshardham | 500 |\n| 13:30‑14:30 | Lunch (food court) | Akshardham | 500 |\n| 14:30‑15:30 | Cultural Show (Sahaj Anand) | Amphitheatre | 300 |\n| 16:00‑17:00 | Return metro | Metro | – |\n| 19:30‑20:30 | Dinner | Hotel | 500 |\n\n### Day 5 – Tombs & Markets  \n| Time | Activity | Location | Cost |\n|------|----------|----------|------|\n| 08:00‑09:00 | Breakfast | Hotel | – |\n| 09:30‑11:30 | Humayun’s Tomb (entry) | Humayun’s Tomb | 400 |\n| 12:00‑13:00 | Lunch | Local restaurant | 500 |\n| 14:00‑16:00 | Qutub Minar (entry) | Qutub Minar complex | 400 |\n| 16:30‑18:30 | Shopping at Dilli Haat | INA | 600 |\n| 19:30‑20:30 | Dinner | Hotel | 500 |\n\n### Day 6 – Leisure & Local Culture  \n| Time | Activity | Location | Cost |\n|------|----------|----------|------|\n| 08:00‑09:00 | Breakfast | Hotel | – |\n| 09:30‑11:00 | Lotus Temple (free) | Kalkaji | – |\n| 12:00‑13:00 | Lunch | Nearby eatery | 500 |\n| 13:30‑16:30 | Sarojini Nagar Market (shopping) | Sarojini Nagar | – |\n| 17:00‑20:00 | Evening at Hauz Khas Village (cafés, art) | Hauz Khas | 400 |\n| 20:30‑21:30 | Dinner (café) | Hauz Khas | – |\n\n### Day 7 – Departure  \n| Time | Activity | Location | Cost |\n|------|----------|----------|------|\n| 08:00‑09:00 | Breakfast | Hotel | – |\n| 10:00‑11:30 | Check‑out & airport transfer (taxi/shared) | Hotel → IGI | 500 |\n| 12:00‑13:00 | Souvenir shopping (airport) | IGI terminals | 300 |\n\n---\n\n## 5️⃣ Estimated Budget Breakdown  \n\n| Category | Approx. Cost (₹) | Notes |\n|----------|------------------|-------|\n| **Flights (round‑trip, 2 pax)** | **≈ ₹16,000** | Target low‑cost carriers; price will vary – keep a buffer of ₹2,000 for taxes/fees |\n| **Hotel (6 nights @ ₹1,500 avg.)** | 9,000 | Hotel Sun International (₹1,500/night) |\n| **Meals (breakfast often included, lunch + dinner)** | 5,400 | Avg. ₹300 per person per meal × 2 × 7 days |\n| **Local transport (metro, occasional taxi)** | 1,200 | Pre‑paid metro card + short cab rides |\n| **Entry fees & activities** | 3,000 | Red Fort, National Museum, Akshardham, Humayun’s Tomb, Qutub Minar, cultural show |\n| **Miscellaneous (souvenirs, water, snacks)** | 1,000 | Small cash for street vendors |\n| **Total Estimated Spend** | **₹35,600** | **> ₹20,000** – the flight component dominates. |\n\n### How to stay **under ₹20,000**\n\n1. **Trim flight cost** – look for **₹7,000 – ₹8,000 per person** (e.g., a 2‑stop economy fare).  \n2. **Choose the cheapest hotel option** (≈ ₹1,200/night) → saves ~₹1,800.  \n3. **Replace two restaurant dinners with street‑food meals** (≈ ₹200 each) → saves ~₹1,200.  \n4. **Use Delhi Metro exclusively** (₹200/day total) → eliminates taxi costs.  \n\n---\n\n## 6️⃣ Final Recommendation  \n\n1. **Secure the flight first.** Set a price alert on Skyscanner/Google Flights for a **≤ ₹8,000 per person** round‑trip.  \n2. **Reserve the hotel** (preferably **Hotel Sun International** or **Hotel Bright**) with a **free‑cancellation** policy.  \n3. **Buy a Delhi Metro prepaid card** (₹200 load) on arrival – it covers most intra‑city travel.  \n4. **Pack light** – a carry‑on each avoids checked‑bag fees on low‑cost airlines.  \n5. **Stay safe & healthy:** Use bottled water and dress modestly for temples/mosques.  \n\nEnjoy your week of history, food, and vibrant Delhi life – all while keeping the trip comfortably within your budget! 🌏✈️🕌",
  flight_results:
    "No live flight data found for route LGA to DEL.\n\nNote: AviationStack provides live/status flight data, not ticket prices. For actual fare prices, use a flight-pricing API such as Amadeus.",
  hotel_results:
    "1. **Budget Hotels in Delhi Under ₹2,000: 16 Stays by Area | Travelyne**\n https://www.travelyne.com/blogs/budget-hotels-delhi.html\n\n2. **Delhi Trip Cost: Budget Guide for All Travelers**\n https://www.travelfika.com/tourism/delhi/delhi-trip-cost\n\n3. **How to Find Budget Hotels in Delhi Under ₹2000 (Save More & Stay Smart)**\n https://www.bookyourown.net/blog/how-to-find-budget-hotels-in-delhi-under-2000\n\n4. **Budget to Luxury: Best Hotels in Delhi for Every Type of Traveler – DelhiHotelGuide**\n https://delhihotelguide9.wordpress.com/2026/04/27/budget-to-luxury-best-hotels-in-delhi-for-every-type-of-traveler\n\n5. **Top Budget Friendly Hotels in Delhi for Smart Travelers**\n https://travelvacations.odoo.com/blog/our-blog-1/top-budget-friendly-hotels-in-delhi-for-smart-travelers-240",
  itinerary: {
    destination: "Delhi, India",
    duration_days: 7,
    currency: "INR",
    days: [
      {
        day: 1,
        title: "Day 1: Arrival and Connaught Place",
        activities: [
          { time: "09:00-10:30", name: "Arrival & Transfer to Hotel", location: "Indira Gandhi International Airport", estimated_cost: 500.0 },
          { time: "11:00-13:00", name: "Check‑in and Rest", location: "Hotel Sun International", estimated_cost: 0.0 },
          { time: "13:30-14:30", name: "Lunch at local dhaba", location: "Karol Bagh", estimated_cost: 500.0 },
          { time: "15:00-18:00", name: "Explore Connaught Place", location: "Connaught Place", estimated_cost: 0.0 },
          { time: "19:00-20:30", name: "Dinner", location: "Hotel restaurant", estimated_cost: 500.0 },
        ],
      },
      {
        day: 2,
        title: "Day 2: Historical Delhi",
        activities: [
          { time: "08:00-09:00", name: "Breakfast", location: "Hotel", estimated_cost: 0.0 },
          { time: "09:30-12:00", name: "Visit Red Fort", location: "Red Fort", estimated_cost: 500.0 },
          { time: "12:30-13:30", name: "Lunch", location: "Nearby restaurant", estimated_cost: 500.0 },
          { time: "14:00-15:30", name: "Jama Masjid", location: "Jama Masjid", estimated_cost: 0.0 },
          { time: "16:00-18:00", name: "Chandni Chowk street‑food tour", location: "Chandni Chowk", estimated_cost: 600.0 },
          { time: "19:30-20:30", name: "Dinner", location: "Hotel", estimated_cost: 500.0 },
        ],
      },
      {
        day: 3,
        title: "Day 3: Museums and Monuments",
        activities: [
          { time: "08:00-09:00", name: "Breakfast", location: "Hotel", estimated_cost: 0.0 },
          { time: "09:30-12:00", name: "National Museum", location: "National Museum, Janpath", estimated_cost: 400.0 },
          { time: "12:30-13:30", name: "Lunch", location: "Hotel or nearby eatery", estimated_cost: 500.0 },
          { time: "13:30-15:00", name: "India Gate & Rashtrapati Bhavan view", location: "India Gate area", estimated_cost: 0.0 },
          { time: "15:30-17:00", name: "Lodhi Gardens", location: "Lodhi Gardens", estimated_cost: 0.0 },
          { time: "19:30-20:30", name: "Dinner", location: "Hotel", estimated_cost: 500.0 },
        ],
      },
      {
        day: 4,
        title: "Day 4: Akshardham Day Trip",
        activities: [
          { time: "08:00-09:00", name: "Breakfast", location: "Hotel", estimated_cost: 0.0 },
          { time: "09:00-10:00", name: "Metro to Akshardham", location: "Delhi Metro", estimated_cost: 200.0 },
          { time: "10:30-13:30", name: "Akshardham Temple visit", location: "Akshardham Temple", estimated_cost: 500.0 },
          { time: "13:30-14:30", name: "Lunch", location: "Akshardham food court", estimated_cost: 500.0 },
          { time: "14:30-15:30", name: "Cultural Show", location: "Akshardham Amphitheatre", estimated_cost: 300.0 },
          { time: "16:00-17:00", name: "Return Metro to Hotel", location: "Delhi Metro", estimated_cost: 0.0 },
          { time: "19:30-20:30", name: "Dinner", location: "Hotel", estimated_cost: 500.0 },
        ],
      },
      {
        day: 5,
        title: "Day 5: Tombs and Markets",
        activities: [
          { time: "08:00-09:00", name: "Breakfast", location: "Hotel", estimated_cost: 0.0 },
          { time: "09:30-11:30", name: "Visit Humayun's Tomb", location: "Humayun's Tomb", estimated_cost: 400.0 },
          { time: "12:00-13:00", name: "Lunch", location: "Local restaurant", estimated_cost: 500.0 },
          { time: "14:00-16:00", name: "Qutub Minar visit", location: "Qutub Minar complex", estimated_cost: 400.0 },
          { time: "16:30-18:30", name: "Shopping at Dilli Haat", location: "Dilli Haat, INA", estimated_cost: 600.0 },
          { time: "19:30-20:30", name: "Dinner", location: "Hotel", estimated_cost: 500.0 },
        ],
      },
      {
        day: 6,
        title: "Day 6: Leisure and Local Culture",
        activities: [
          { time: "08:00-09:00", name: "Breakfast", location: "Hotel", estimated_cost: 0.0 },
          { time: "09:30-11:00", name: "Visit Lotus Temple", location: "Lotus Temple, Kalkaji", estimated_cost: 0.0 },
          { time: "12:00-13:00", name: "Lunch", location: "Nearby eatery", estimated_cost: 500.0 },
          { time: "13:30-16:30", name: "Explore Sarojini Nagar Market", location: "Sarojini Nagar", estimated_cost: 0.0 },
          { time: "17:00-20:00", name: "Evening at Hauz Khas Village", location: "Hauz Khas Village", estimated_cost: 400.0 },
          { time: "20:30-21:30", name: "Dinner", location: "Hauz Khas café", estimated_cost: 0.0 },
        ],
      },
      {
        day: 7,
        title: "Day 7: Departure",
        activities: [
          { time: "08:00-09:00", name: "Breakfast", location: "Hotel", estimated_cost: 0.0 },
          { time: "10:00-11:30", name: "Check‑out and Transfer to Airport", location: "Hotel to IGI Airport", estimated_cost: 500.0 },
          { time: "12:00-13:00", name: "Souvenir shopping at Airport", location: "IGI Airport terminals", estimated_cost: 300.0 },
        ],
      },
    ],
    estimated_total_cost: 18100.0,
    recommendations: [
      "Purchase a prepaid metro card for easy travel",
      "Carry cash in small denominations for local vendors",
      "Stay hydrated and carry a reusable water bottle",
      "Dress modestly when visiting religious sites",
      "Use reputable ride‑hailing apps for airport transfers",
    ],
  },
  llm_calls: 2,
};
