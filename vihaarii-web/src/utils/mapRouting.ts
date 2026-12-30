import type { DayPlan, StopItem } from "../components/studio/types";
import { hasValidCoords, haversineKm } from "./mapGeo";

export const DAY_ROUTE_COLORS = [
  "#EA6542",
  "#0F766E",
  "#1D4ED8",
  "#9333EA",
  "#C2410C",
  "#0369A1",
  "#15803D",
] as const;

export type LegTravelMode = "stay" | "walking" | "driving";

export interface RouteLegMetric {
  fromStopId: string;
  toStopId: string;
  samePlace: boolean;
  mode: LegTravelMode;
  distanceKm: number;
  durationMinutes: number;
}

export interface DayRouteData {
  key: string;
  source: "osrm" | "estimate";
  distanceKm: number;
  durationMinutes: number;
  /** GeoJSON order: [lng, lat] */
  coords: [number, number][];
  legs: RouteLegMetric[];
}

export type RouteCacheMap = Record<string, DayRouteData>;

export type MappedStop = StopItem & { lat: number; lng: number };

export function getMappedStops(day: Pick<DayPlan, "stops"> | undefined): MappedStop[] {
  if (!day) return [];
  return day.stops.filter((s): s is MappedStop => hasValidCoords(s));
}

export function getLegCacheKey(day: Pick<DayPlan, "stops"> | undefined): string {
  return getMappedStops(day)
    .map((s) => `${s.lat.toFixed(4)},${s.lng.toFixed(4)}`)
    .join(";");
}

export function formatDurationShort(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  if (safe < 60) return `${safe} min`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function classifyStraightLeg(
  a: MappedStop,
  b: MappedStop,
): RouteLegMetric {
  const straightKm = haversineKm(a.lat, a.lng, b.lat, b.lng);
  if (straightKm < 0.08) {
    return {
      fromStopId: a.id,
      toStopId: b.id,
      samePlace: true,
      mode: "stay",
      distanceKm: 0,
      durationMinutes: 0,
    };
  }
  const estRoadKm = Number((straightKm * 1.32).toFixed(2));
  const mode: LegTravelMode = estRoadKm <= 1.5 ? "walking" : "driving";
  const speedKmh = mode === "walking" ? 4.8 : 24;
  const durationMinutes = Math.max(3, Math.round((estRoadKm / speedKmh) * 60));

  return {
    fromStopId: a.id,
    toStopId: b.id,
    samePlace: false,
    mode,
    distanceKm: estRoadKm,
    durationMinutes,
  };
}

export function estimateDayRouteSync(
  day: Pick<DayPlan, "stops"> | undefined,
  routeCache?: RouteCacheMap,
): DayRouteData {
  const key = getLegCacheKey(day);
  if (key && routeCache && routeCache[key]) {
    return routeCache[key];
  }

  const mapped = getMappedStops(day);
  const coords: [number, number][] = mapped.map((s) => [s.lng, s.lat]);
  const legs: RouteLegMetric[] = [];
  let distanceKm = 0;
  let durationMinutes = 0;

  for (let i = 0; i < mapped.length - 1; i++) {
    const leg = classifyStraightLeg(mapped[i], mapped[i + 1]);
    legs.push(leg);
    distanceKm += leg.distanceKm;
    durationMinutes += leg.durationMinutes;
  }

  return {
    key,
    source: "estimate",
    distanceKm: Number(distanceKm.toFixed(1)),
    durationMinutes,
    coords,
    legs,
  };
}

interface OsrmRouteResponse {
  code?: string;
  routes?: Array<{
    geometry?: {
      coordinates?: Array<[number, number]>;
    };
    legs?: Array<{
      distance?: number;
      duration?: number;
    }>;
  }>;
}

export async function fetchOsrmRouteForDay(
  day: Pick<DayPlan, "stops"> | undefined,
  externalSignal?: AbortSignal,
): Promise<DayRouteData | null> {
  const mapped = getMappedStops(day);
  const key = getLegCacheKey(day);
  if (!key || mapped.length < 2) return null;

  // Deduplicate consecutive identical points (< 0.06 km) before hitting OSRM
  const waypoints: MappedStop[] = [mapped[0]];
  const collapsedPairs: Array<{ fromIdx: number; osrmLegIdx: number | null }> = [];

  for (let i = 0; i < mapped.length - 1; i++) {
    const prev = waypoints[waypoints.length - 1];
    const next = mapped[i + 1];
    const dist = haversineKm(prev.lat, prev.lng, next.lat, next.lng);
    if (dist < 0.06) {
      collapsedPairs.push({ fromIdx: i, osrmLegIdx: null });
    } else {
      collapsedPairs.push({ fromIdx: i, osrmLegIdx: waypoints.length - 1 });
      waypoints.push(next);
    }
  }

  if (waypoints.length < 2) {
    return null;
  }

  const coordStr = waypoints
    .map((w) => `${w.lng.toFixed(6)},${w.lat.toFixed(6)}`)
    .join(";");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onAbort, { once: true });

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=false`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const json = (await res.json()) as OsrmRouteResponse;
    if (json.code !== "Ok" || !Array.isArray(json.routes) || json.routes.length === 0) {
      return null;
    }

    const primary = json.routes[0];
    const rawCoords = primary.geometry?.coordinates;
    const coords: [number, number][] = Array.isArray(rawCoords)
      ? rawCoords.filter(
          (pt): pt is [number, number] =>
            Array.isArray(pt) &&
            pt.length >= 2 &&
            Number.isFinite(pt[0]) &&
            Number.isFinite(pt[1]),
        )
      : waypoints.map((w) => [w.lng, w.lat]);

    const osrmLegs = Array.isArray(primary.legs) ? primary.legs : [];
    const legs: RouteLegMetric[] = [];
    let totalDistKm = 0;
    let totalMins = 0;

    for (const pair of collapsedPairs) {
      const a = mapped[pair.fromIdx];
      const b = mapped[pair.fromIdx + 1];
      if (pair.osrmLegIdx === null) {
        legs.push({
          fromStopId: a.id,
          toStopId: b.id,
          samePlace: true,
          mode: "stay",
          distanceKm: 0,
          durationMinutes: 0,
        });
        continue;
      }

      const osrmLeg = osrmLegs[pair.osrmLegIdx];
      const distKm = osrmLeg?.distance
        ? Number((osrmLeg.distance / 1000).toFixed(2))
        : classifyStraightLeg(a, b).distanceKm;

      const mode: LegTravelMode = distKm <= 1.5 ? "walking" : "driving";
      const durationMinutes =
        mode === "walking"
          ? Math.max(3, Math.round((distKm / 4.8) * 60))
          : osrmLeg?.duration
            ? Math.max(3, Math.round(osrmLeg.duration / 60))
            : Math.max(3, Math.round((distKm / 24) * 60));

      legs.push({
        fromStopId: a.id,
        toStopId: b.id,
        samePlace: false,
        mode,
        distanceKm: distKm,
        durationMinutes,
      });
      totalDistKm += distKm;
      totalMins += durationMinutes;
    }

    return {
      key,
      source: "osrm",
      distanceKm: Number(totalDistKm.toFixed(1)),
      durationMinutes: totalMins,
      coords,
      legs,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", onAbort);
  }
}

export function buildGoogleMapsDayUrl(
  day: Pick<DayPlan, "stops"> | undefined,
): string | null {
  const mapped = getMappedStops(day);
  if (mapped.length === 0) return null;

  // Deduplicate consecutive points within 0.08 km
  const deduped: MappedStop[] = [mapped[0]];
  for (let i = 1; i < mapped.length; i++) {
    const prev = deduped[deduped.length - 1];
    const curr = mapped[i];
    if (haversineKm(prev.lat, prev.lng, curr.lat, curr.lng) >= 0.08) {
      deduped.push(curr);
    }
  }

  if (deduped.length === 1) {
    const only = deduped[0];
    return `https://www.google.com/maps/search/?api=1&query=${only.lat.toFixed(6)},${only.lng.toFixed(6)}`;
  }

  const origin = deduped[0];
  const dest = deduped[deduped.length - 1];
  const waypoints = deduped.slice(1, -1).slice(0, 8);
  const params = new URLSearchParams({
    api: "1",
    origin: `${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}`,
    destination: `${dest.lat.toFixed(6)},${dest.lng.toFixed(6)}`,
  });
  if (waypoints.length > 0) {
    params.set(
      "waypoints",
      waypoints.map((w) => `${w.lat.toFixed(6)},${w.lng.toFixed(6)}`).join("|"),
    );
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildGoogleMapsLegUrl(
  a: Pick<StopItem, "lat" | "lng">,
  b: Pick<StopItem, "lat" | "lng">,
  mode: LegTravelMode = "driving",
): string | null {
  if (!hasValidCoords(a) || !hasValidCoords(b)) return null;
  const travelMode = mode === "walking" ? "walking" : "driving";
  return `https://www.google.com/maps/dir/?api=1&origin=${a.lat.toFixed(6)},${a.lng.toFixed(6)}&destination=${b.lat.toFixed(6)},${b.lng.toFixed(6)}&travelmode=${travelMode}`;
}

export function buildGoogleMapsStopUrl(
  stop: Pick<StopItem, "lat" | "lng" | "resolvedName" | "title">,
): string | null {
  if (!hasValidCoords(stop)) return null;
  const query = `${stop.lat.toFixed(6)},${stop.lng.toFixed(6)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function optimizeDayStops(stops: StopItem[]): {
  stops: StopItem[];
  savedKm: number;
} {
  if (stops.length < 4) {
    return { stops, savedKm: 0 };
  }

  const routeDistance = (list: StopItem[]): number => {
    const mapped = list.filter((s): s is MappedStop => hasValidCoords(s));
    let sum = 0;
    for (let i = 0; i < mapped.length - 1; i++) {
      sum += haversineKm(mapped[i].lat, mapped[i].lng, mapped[i + 1].lat, mapped[i + 1].lng);
    }
    return sum;
  };

  const beforeKm = routeDistance(stops);
  const first = stops[0];
  const last = stops[stops.length - 1];
  const middle = [...stops.slice(1, -1)];

  const mappedMiddle = middle.filter((s): s is MappedStop => hasValidCoords(s));
  const unmappedMiddle = middle.filter((s) => !hasValidCoords(s));

  if (mappedMiddle.length < 2) {
    return { stops, savedKm: 0 };
  }

  const remaining = [...mappedMiddle];
  const orderedMiddle: StopItem[] = [];
  let current: StopItem = first;

  while (remaining.length > 0) {
    let bestIdx = 0;
    if (hasValidCoords(current)) {
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const candidate = remaining[i];
        const dist = haversineKm(current.lat, current.lng, candidate.lat, candidate.lng);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
    }
    const [picked] = remaining.splice(bestIdx, 1);
    orderedMiddle.push(picked);
    current = picked;
  }

  const nextStops = [first, ...orderedMiddle, ...unmappedMiddle, last];
  const afterKm = routeDistance(nextStops);
  const savedKm = Math.max(0, Number((beforeKm - afterKm).toFixed(1)));

  return { stops: nextStops, savedKm };
}
