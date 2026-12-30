import type { DayPlan, StopItem, Trip } from "../components/studio/types";

export const GEO_CACHE_KEY = "vihaarii_geo_cache_v1";

export interface CityHotelAnchor {
  lat: number;
  lng: number;
  name: string;
}

export interface CityCenterConfig {
  lat: number;
  lng: number;
  zoom: number;
  defaultHotel: CityHotelAnchor;
}

export interface VenueCoordEntry {
  rx: RegExp;
  lat: number;
  lng: number;
  label: string;
}

export interface GeoCacheHit {
  lat: number;
  lng: number;
  resolvedName?: string;
}

export type GeoCacheEntry = GeoCacheHit | null;
export type GeoCacheMap = Record<string, GeoCacheEntry>;

export interface PhotonSuggestion {
  id: string;
  name: string;
  area: string;
  displayLabel: string;
  lat: number;
  lng: number;
}

const DEFAULT_INDIA_CENTER: CityCenterConfig = {
  lat: 20.5937,
  lng: 78.9629,
  zoom: 4.6,
  defaultHotel: {
    lat: 20.5937,
    lng: 78.9629,
    name: "Central Stay",
  },
};

export const CITY_CENTERS: Record<string, CityCenterConfig> = {
  delhi: {
    lat: 28.6139,
    lng: 77.209,
    zoom: 11.2,
    defaultHotel: {
      lat: 28.6476,
      lng: 77.1897,
      name: "Hotel Sun International, Karol Bagh",
    },
  },
  goa: {
    lat: 15.4909,
    lng: 73.8278,
    zoom: 10.2,
    defaultHotel: {
      lat: 15.5819,
      lng: 73.7484,
      name: "Artjuna Boutique Villa, Anjuna",
    },
  },
  kyoto: {
    lat: 35.0116,
    lng: 135.7681,
    zoom: 11.5,
    defaultHotel: {
      lat: 35.0037,
      lng: 135.7785,
      name: "The Pocket Hotel Higashiyama",
    },
  },
  udaipur: {
    lat: 24.5854,
    lng: 73.7125,
    zoom: 12.2,
    defaultHotel: {
      lat: 24.5764,
      lng: 73.6835,
      name: "Gangaur Ghat Stay, Udaipur",
    },
  },
  manali: {
    lat: 32.2396,
    lng: 77.1887,
    zoom: 11.8,
    defaultHotel: {
      lat: 32.2564,
      lng: 77.1753,
      name: "Old Manali Cottage",
    },
  },
  ladakh: {
    lat: 34.1526,
    lng: 77.5771,
    zoom: 11.0,
    defaultHotel: {
      lat: 34.1642,
      lng: 77.5847,
      name: "Leh Heritage Stay",
    },
  },
  "leh-ladakh": {
    lat: 34.1526,
    lng: 77.5771,
    zoom: 11.0,
    defaultHotel: {
      lat: 34.1642,
      lng: 77.5847,
      name: "Leh Heritage Stay",
    },
  },
};

export const VENUE_COORDS: readonly VenueCoordEntry[] = [
  // Delhi (19 core entries)
  { rx: /\b(igi|indira gandhi international|delhi airport|igi terminals)\b/i, lat: 28.5562, lng: 77.1, label: "Indira Gandhi International Airport" },
  { rx: /\b(hotel sun international|karol bagh)\b/i, lat: 28.6476, lng: 77.1897, label: "Hotel Sun International, Karol Bagh" },
  { rx: /\b(hari piorko|paharganj)\b/i, lat: 28.6438, lng: 77.2135, label: "Hotel Hari Piorko, Paharganj" },
  { rx: /\b(connaught place|cp)\b/i, lat: 28.6315, lng: 77.2167, label: "Connaught Place, New Delhi" },
  { rx: /\bred fort\b/i, lat: 28.6562, lng: 77.241, label: "Red Fort, Old Delhi" },
  { rx: /\bjama masjid\b/i, lat: 28.6507, lng: 77.2334, label: "Jama Masjid, Old Delhi" },
  { rx: /\bchandni chowk\b/i, lat: 28.6506, lng: 77.2303, label: "Chandni Chowk, Old Delhi" },
  { rx: /\b(national museum|janpath)\b/i, lat: 28.6119, lng: 77.2194, label: "National Museum, Janpath" },
  { rx: /\b(india gate|rashtrapati bhavan)\b/i, lat: 28.6129, lng: 77.2295, label: "India Gate, New Delhi" },
  { rx: /\blodhi gardens?\b/i, lat: 28.5931, lng: 77.2197, label: "Lodhi Gardens, New Delhi" },
  { rx: /\bkhan market\b/i, lat: 28.6001, lng: 77.227, label: "Khan Market, New Delhi" },
  { rx: /\bakshardham\b/i, lat: 28.6127, lng: 77.2773, label: "Swaminarayan Akshardham" },
  { rx: /\bhumayun'?s tomb\b/i, lat: 28.5933, lng: 77.2507, label: "Humayun's Tomb" },
  { rx: /\bqutub minar\b/i, lat: 28.5245, lng: 77.1855, label: "Qutub Minar Complex" },
  { rx: /\b(dilli haat|ina)\b/i, lat: 28.5733, lng: 77.2075, label: "Dilli Haat, INA" },
  { rx: /\b(lotus temple|kalkaji)\b/i, lat: 28.5535, lng: 77.2588, label: "Lotus Temple, Kalkaji" },
  { rx: /\bsarojini nagar\b/i, lat: 28.5768, lng: 77.1965, label: "Sarojini Nagar Market" },
  { rx: /\bhauz khas\b/i, lat: 28.5494, lng: 77.2001, label: "Hauz Khas Village" },
  { rx: /\b(delhi metro|rajiv chowk)\b/i, lat: 28.6328, lng: 77.2197, label: "Rajiv Chowk Metro" },

  // Goa (9 core entries + seeded stops)
  { rx: /\b(mopa|gox|manohar international)\b/i, lat: 15.731, lng: 73.868, label: "Mopa International Airport (GOX)" },
  { rx: /\b(artjuna|anjuna)\b/i, lat: 15.5819, lng: 73.7484, label: "Artjuna, Anjuna" },
  { rx: /\b(chapora|thalassa|vagator)\b/i, lat: 15.6054, lng: 73.7366, label: "Chapora & Vagator" },
  { rx: /\b(bom jesus|old goa|divar)\b/i, lat: 15.5009, lng: 73.9116, label: "Old Goa Heritage Zone" },
  { rx: /\b(viva panjim|fontainhas|ritz classic|panjim)\b/i, lat: 15.4968, lng: 73.8312, label: "Fontainhas, Panjim" },
  { rx: /\b(sal river|cavelossim)\b/i, lat: 15.1743, lng: 73.9411, label: "Cavelossim, South Goa" },
  { rx: /\bkakolem\b/i, lat: 15.058, lng: 73.9562, label: "Kakolem Secret Beach" },
  { rx: /\bagonda\b/i, lat: 15.0446, lng: 73.9885, label: "Agonda Beach" },
  { rx: /\b(baba au rhum|assagao|rangeela|paper boat)\b/i, lat: 15.5955, lng: 73.7675, label: "Assagao, North Goa" },

  // Kyoto (9 core entries + seeded stops)
  { rx: /\b(kyoto station|haruka)\b/i, lat: 34.9858, lng: 135.7588, label: "Kyoto Station" },
  { rx: /\b(kiyomizu|higashiyama|ninenzaka|sannenzaka)\b/i, lat: 34.9949, lng: 135.785, label: "Kiyomizu-dera, Higashiyama" },
  { rx: /\b(pontocho|omen gion)\b/i, lat: 35.0046, lng: 135.7712, label: "Gion & Pontocho" },
  { rx: /\bfushimi inari\b/i, lat: 34.9671, lng: 135.7727, label: "Fushimi Inari Taisha" },
  { rx: /\b(nakamura tokichi|uji)\b/i, lat: 34.89, lng: 135.8007, label: "Nakamura Tokichi, Uji" },
  { rx: /\b(nishiki|nakagyo)\b/i, lat: 35.005, lng: 135.7649, label: "Nishiki Market" },
  { rx: /\b(bamboo grove|arashiyama|tenryu-?ji)\b/i, lat: 35.0168, lng: 135.6713, label: "Arashiyama Bamboo Grove" },
  { rx: /\b(arabica|togetsukyo)\b/i, lat: 35.0138, lng: 135.6774, label: "% Arabica Arashiyama" },
  { rx: /\b(kinkaku-?ji|golden pavilion)\b/i, lat: 35.0394, lng: 135.7292, label: "Kinkaku-ji Golden Pavilion" },
  { rx: /\b(philosopher.?s path|nanzen-?ji|sakyo)\b/i, lat: 35.0268, lng: 135.7955, label: "Philosopher's Path, Sakyo" },
  { rx: /\bkichi kichi\b/i, lat: 35.0079, lng: 135.7707, label: "Kichi Kichi Omurice, Pontocho" },

  // Udaipur (2 core entries + seeded stops)
  { rx: /\b(city palace|gangaur|ambrai|pichola|jheel)\b/i, lat: 24.5764, lng: 73.6835, label: "City Palace & Lake Pichola" },
  { rx: /\b(monsoon palace|sajjangarh)\b/i, lat: 24.5939, lng: 73.6383, label: "Sajjangarh Monsoon Palace" },
  { rx: /\bsaheliyon\b/i, lat: 24.6027, lng: 73.6852, label: "Saheliyon-ki-Bari Gardens" },
  { rx: /\bhathi pol\b/i, lat: 24.5856, lng: 73.6874, label: "Hathi Pol Bazaar, Udaipur" },

  // Manali (7 curated neighborhood & landmark entries)
  { rx: /\b(simsa|ridge view|misty mountains|devlok)\b/i, lat: 32.2215, lng: 77.1846, label: "Simsa Village, Manali" },
  { rx: /mall road.*manali|manali.*mall road|\bmall road\b/i, lat: 32.242, lng: 77.1885, label: "Mall Road, Manali" },
  { rx: /\b(hadimba|dhungri)\b/i, lat: 32.2484, lng: 77.1806, label: "Hadimba Devi Temple" },
  { rx: /\b(cafe 1947|old manali|dylan)\b/i, lat: 32.2564, lng: 77.1753, label: "Old Manali" },
  { rx: /\b(atal tunnel|sissu)\b/i, lat: 32.4783, lng: 77.1243, label: "Atal Tunnel & Sissu" },
  { rx: /\bsolang\b/i, lat: 32.3166, lng: 77.1574, label: "Solang Valley" },
  { rx: /\b(jogini|vashisht)\b/i, lat: 32.2646, lng: 77.1731, label: "Jogini Waterfall Trail" },
  { rx: /\bnaggar\b/i, lat: 32.1114, lng: 77.1636, label: "Naggar Castle" },

  // Ladakh (2 core entries + seeded stops)
  { rx: /\bthiksey\b/i, lat: 34.0558, lng: 77.6672, label: "Thiksey Monastery" },
  { rx: /\b(shanti stupa|changspa|tibetan kitchen|main bazaar|leh)\b/i, lat: 34.1642, lng: 77.5754, label: "Shanti Stupa & Leh" },
  { rx: /\bchang la\b/i, lat: 34.0468, lng: 77.9301, label: "Chang La Pass" },
  { rx: /\bpangong\b/i, lat: 33.7595, lng: 78.6674, label: "Pangong Tso" },
];

export function hasValidCoords(
  stop: Pick<StopItem, "lat" | "lng"> | null | undefined,
): stop is Pick<StopItem, "lat" | "lng"> & { lat: number; lng: number } {
  return (
    Boolean(stop) &&
    typeof stop?.lat === "number" &&
    Number.isFinite(stop.lat) &&
    typeof stop?.lng === "number" &&
    Number.isFinite(stop.lng) &&
    Math.abs(stop.lat) <= 90 &&
    Math.abs(stop.lng) <= 180
  );
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getTripCityCenter(
  trip: Pick<Trip, "destination" | "locationLabel" | "title" | "days"> | null | undefined,
): CityCenterConfig {
  if (!trip) return DEFAULT_INDIA_CENTER;
  const haystack = `${trip.destination} ${trip.locationLabel ?? ""} ${trip.title ?? ""}`.toLowerCase();
  for (const [key, cfg] of Object.entries(CITY_CENTERS)) {
    if (haystack.includes(key)) {
      return cfg;
    }
  }
  for (const day of trip.days ?? []) {
    for (const stop of day.stops ?? []) {
      if (hasValidCoords(stop)) {
        return {
          lat: stop.lat,
          lng: stop.lng,
          zoom: 11.4,
          defaultHotel: {
            lat: stop.lat,
            lng: stop.lng,
            name: stop.neighborhood || trip.destination || "Central Stay",
          },
        };
      }
    }
  }
  return DEFAULT_INDIA_CENTER;
}

export function isVagueHotelLocation(
  stop: Pick<StopItem, "neighborhood">,
): boolean {
  const loc = (stop.neighborhood ?? "").trim();
  return (
    !loc ||
    /^(hotel|your hotel|the hotel|stay|accommodation|hotel restaurant|hotel dining|hotel xyz|nearby restaurant)$/i.test(
      loc,
    )
  );
}

export function looksLikeHotelAnchor(stop: Pick<StopItem, "title" | "neighborhood" | "category" | "isHotelAnchor">): boolean {
  if (stop.isHotelAnchor) return true;
  const neighborhood = (stop.neighborhood ?? "").trim();
  const title = (stop.title ?? "").trim();
  if (isVagueHotelLocation({ neighborhood })) {
    return true;
  }
  if (/^hotel(\s+to|\s+or|$)/i.test(neighborhood) && !/\bigi\b|\bairport\b/i.test(neighborhood)) {
    return true;
  }
  if (
    stop.category === "Stay" ||
    /\b(check[- ]?in|hotel sun international|hari piorko|pocket hotel|gangaur ghat stay|old manali cottage|leh heritage stay)\b/i.test(
      `${title} ${neighborhood}`,
    )
  ) {
    return !/\bcheck[- ]?out\b.*\bairport\b|\btransfer\b.*\bairport\b/i.test(
      `${title} ${neighborhood}`,
    );
  }
  return false;
}

export function loadGeoCache(): GeoCacheMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(GEO_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const clean: GeoCacheMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === null) {
        clean[k] = null;
      } else if (
        v &&
        typeof v === "object" &&
        typeof (v as GeoCacheHit).lat === "number" &&
        Number.isFinite((v as GeoCacheHit).lat) &&
        typeof (v as GeoCacheHit).lng === "number" &&
        Number.isFinite((v as GeoCacheHit).lng)
      ) {
        const hit = v as GeoCacheHit;
        clean[k] = {
          lat: hit.lat,
          lng: hit.lng,
          ...(typeof hit.resolvedName === "string"
            ? { resolvedName: hit.resolvedName }
            : {}),
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveGeoCache(cache: GeoCacheMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore quota/storage failures
  }
}

function makeGeoCacheKey(stop: Pick<StopItem, "title" | "neighborhood">, cityName: string): string {
  return `${cityName.toLowerCase()}::${stop.neighborhood.toLowerCase()}::${stop.title.toLowerCase()}`;
}

function isWithinRadiusGuard(
  lat: number,
  lng: number,
  center: CityCenterConfig,
  maxKm: number,
): boolean {
  // When falling back to generic India center, avoid stripping valid coordinates outside India.
  if (center === DEFAULT_INDIA_CENTER) return true;
  return haversineKm(lat, lng, center.lat, center.lng) <= maxKm;
}

function matchVenueCoords(
  neighborhood: string,
  title: string,
  center: CityCenterConfig,
): GeoCacheHit | null {
  for (const field of [neighborhood, `${neighborhood} ${title}`]) {
    if (!field.trim()) continue;
    for (const entry of VENUE_COORDS) {
      if (
        entry.rx.test(field) &&
        isWithinRadiusGuard(entry.lat, entry.lng, center, 85)
      ) {
        return {
          lat: entry.lat,
          lng: entry.lng,
          resolvedName: entry.label,
        };
      }
    }
  }
  return null;
}

export function attachCoordsToStop(
  stop: StopItem,
  tripContext: Pick<Trip, "destination" | "locationLabel" | "title" | "days">,
  geoCache?: GeoCacheMap,
  fallbackHotel?: CityHotelAnchor | null,
): StopItem {
  const center = getTripCityCenter(tripContext);
  const hotelAnchor = looksLikeHotelAnchor(stop);
  const vague = isVagueHotelLocation(stop);

  if (hasValidCoords(stop)) {
    return {
      ...stop,
      isHotelAnchor: hotelAnchor,
    };
  }

  // Resolve named locations (VENUE_COORDS -> geoCache) BEFORE falling back to defaultHotel
  if (!vague) {
    const match = matchVenueCoords(stop.neighborhood, stop.title, center);
    if (match) {
      return {
        ...stop,
        lat: match.lat,
        lng: match.lng,
        resolvedName: stop.resolvedName || match.resolvedName,
        isHotelAnchor: hotelAnchor,
      };
    }

    const activeCache = geoCache ?? loadGeoCache();
    const cacheKey = makeGeoCacheKey(stop, tripContext.destination || "");
    const cached = activeCache[cacheKey];
    if (cached && Number.isFinite(cached.lat) && Number.isFinite(cached.lng)) {
      return {
        ...stop,
        lat: cached.lat,
        lng: cached.lng,
        resolvedName: stop.resolvedName || cached.resolvedName,
        isHotelAnchor: hotelAnchor,
      };
    }
  }

  // Only inherit trip hotel / defaultHotel when location is genuinely vague
  if (vague && hotelAnchor) {
    const anchor = fallbackHotel ?? center.defaultHotel;
    return {
      ...stop,
      lat: anchor.lat,
      lng: anchor.lng,
      resolvedName: stop.resolvedName || anchor.name,
      isHotelAnchor: true,
    };
  }

  return hotelAnchor ? { ...stop, isHotelAnchor: true } : stop;
}

export function attachCoordsToTrip(
  trip: Trip,
  geoCache?: GeoCacheMap,
): Trip {
  const cache = geoCache ?? loadGeoCache();
  const center = getTripCityCenter(trip);
  let tripHotelAnchor: CityHotelAnchor | null = null;

  // Pass 1: Resolve explicit coordinates, VENUE_COORDS, and geoCache on non-vague stops
  const pass1Days: DayPlan[] = trip.days.map((day) => ({
    ...day,
    stops: day.stops.map((stop) => {
      const vague = isVagueHotelLocation(stop);
      const hotelAnchor = looksLikeHotelAnchor(stop);
      let next = stop;

      if (!hasValidCoords(next) && !vague) {
        const match = matchVenueCoords(next.neighborhood, next.title, center);
        if (match) {
          next = {
            ...next,
            lat: match.lat,
            lng: match.lng,
            resolvedName: next.resolvedName || match.resolvedName,
          };
        } else {
          const cached = cache[makeGeoCacheKey(next, trip.destination || "")];
          if (cached && Number.isFinite(cached.lat) && Number.isFinite(cached.lng)) {
            next = {
              ...next,
              lat: cached.lat,
              lng: cached.lng,
              resolvedName: next.resolvedName || cached.resolvedName,
            };
          }
        }
      }

      if (hotelAnchor) {
        next = { ...next, isHotelAnchor: true };
        if (hasValidCoords(next) && !tripHotelAnchor) {
          tripHotelAnchor = {
            lat: next.lat,
            lng: next.lng,
            name: next.resolvedName || next.neighborhood || next.title,
          };
        }
      }

      return next;
    }),
  }));

  // Pass 2: Assign vague hotel stops to THIS trip's resolved hotel anchor (or city default)
  const fallback = tripHotelAnchor ?? center.defaultHotel;
  const pass2Days: DayPlan[] = pass1Days.map((day) => ({
    ...day,
    stops: day.stops.map((stop) => {
      if (!hasValidCoords(stop) && isVagueHotelLocation(stop) && fallback) {
        return {
          ...stop,
          lat: fallback.lat,
          lng: fallback.lng,
          resolvedName: stop.resolvedName || fallback.name,
          isHotelAnchor: true,
        };
      }
      return stop;
    }),
  }));

  return {
    ...trip,
    days: pass2Days,
  };
}

function shouldSkipRemoteGeocode(stop: StopItem): boolean {
  if (isVagueHotelLocation(stop)) return true;
  const combined = `${stop.title} ${stop.neighborhood}`.trim().toLowerCase();
  if (!combined || combined.length < 3) return true;
  if (
    /^(breakfast|lunch|dinner|nearby restaurant|local restaurant|nearby eatery|rest|free time)$/i.test(
      stop.neighborhood.trim(),
    )
  ) {
    return true;
  }
  return false;
}

export async function resolveMissingCoordsAsync(
  trip: Trip,
  existingCache?: GeoCacheMap,
  signal?: AbortSignal,
): Promise<{
  resolvedByStopId: Record<string, GeoCacheHit>;
  geoCache: GeoCacheMap;
}> {
  const cache: GeoCacheMap = { ...(existingCache ?? loadGeoCache()) };
  const center = getTripCityCenter(trip);
  const cityLabel = (trip.destination || "").trim();
  const resolvedByStopId: Record<string, GeoCacheHit> = {};
  let queriesIssued = 0;

  for (const day of trip.days) {
    for (const stop of day.stops) {
      if (signal?.aborted) break;
      if (hasValidCoords(stop)) continue;
      if (shouldSkipRemoteGeocode(stop)) continue;

      const cacheKey = makeGeoCacheKey(stop, cityLabel);
      if (cacheKey in cache) {
        const hit = cache[cacheKey];
        if (hit) {
          resolvedByStopId[stop.id] = hit;
        }
        continue;
      }

      if (queriesIssued >= 6) break;
      queriesIssued += 1;

      const placeQuery = [
        stop.neighborhood && !/nearby|hotel|local/i.test(stop.neighborhood)
          ? stop.neighborhood
          : stop.title,
        cityLabel,
      ]
        .filter(Boolean)
        .join(", ");

      const hit = await fetchPhotonSingle(placeQuery, center, signal);
      if (hit && isWithinRadiusGuard(hit.lat, hit.lng, center, 80)) {
        cache[cacheKey] = hit;
        resolvedByStopId[stop.id] = hit;
      } else {
        cache[cacheKey] = null;
      }
    }
    if (queriesIssued >= 6 || signal?.aborted) break;
  }

  if (queriesIssued > 0) {
    saveGeoCache(cache);
  }

  return { resolvedByStopId, geoCache: cache };
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    name?: string;
    street?: string;
    district?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

function parsePhotonFeature(
  feature: PhotonFeature,
  idx: number,
): PhotonSuggestion | null {
  const coords = feature.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const props = feature.properties ?? {};
  const name = (props.name || props.street || props.district || "").trim();
  if (!name) return null;
  const areaParts = [props.district, props.city, props.state]
    .filter((v): v is string => Boolean(v && v.trim() && v.trim() !== name));
  const area = areaParts[0] || props.country || "";
  const displayLabel = area ? `${name} · ${area}` : name;

  return {
    id: `ph-${idx}-${lat.toFixed(4)}-${lng.toFixed(4)}`,
    name,
    area,
    displayLabel,
    lat,
    lng,
  };
}

async function fetchPhotonSingle(
  query: string,
  center: CityCenterConfig,
  externalSignal?: AbortSignal,
): Promise<GeoCacheHit | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onAbort, { once: true });

  try {
    const params = new URLSearchParams({
      q: query,
      limit: "1",
      lang: "en",
      lat: String(center.lat),
      lon: String(center.lng),
    });
    const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { features?: PhotonFeature[] };
    const first = Array.isArray(json.features) ? json.features[0] : undefined;
    const parsed = first ? parsePhotonFeature(first, 0) : null;
    if (!parsed) return null;
    return {
      lat: parsed.lat,
      lng: parsed.lng,
      resolvedName: parsed.name,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", onAbort);
  }
}

export async function searchPhotonPlaces(
  query: string,
  biasCenter: CityCenterConfig,
  externalSignal?: AbortSignal,
): Promise<PhotonSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onAbort, { once: true });

  try {
    const params = new URLSearchParams({
      q: trimmed,
      limit: "5",
      lang: "en",
      lat: String(biasCenter.lat),
      lon: String(biasCenter.lng),
    });
    const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { features?: PhotonFeature[] };
    if (!Array.isArray(json.features)) return [];
    return json.features
      .map((f, idx) => parsePhotonFeature(f, idx))
      .filter((s): s is PhotonSuggestion => s !== null);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", onAbort);
  }
}
