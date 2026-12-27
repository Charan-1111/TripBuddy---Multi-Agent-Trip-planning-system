"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CurrencyCode, StopItem, Trip } from "./types";
import { formatMoney } from "./data";
import {
  formatDurationShort,
  DAY_ROUTE_COLORS,
  type DayRouteData,
  type RouteCacheMap,
  buildGoogleMapsDayUrl,
  buildGoogleMapsStopUrl,
  estimateDayRouteSync,
} from "../../utils/mapRouting";
import {
  getTripCityCenter,
  hasValidCoords,
  haversineKm,
  looksLikeHotelAnchor,
} from "../../utils/mapGeo";
import {
  ARCGIS_TILE_URL,
  MAP_STYLES,
  ensureLeafletLoaded,
  ensureMapLibreLoaded,
  hasWebGL2,
} from "../../utils/mapLoader";
import { ExternalLinkIcon, NavArrowIcon, RouteCompassIcon } from "./Artwork";

type MapEngineKind = "loading" | "maplibre" | "leaflet" | "blocked";
export type MapViewMode = "day" | "trip";

interface MarkerEntryInfo {
  key: string;
  dayIndex: number;
  dayNumber: number;
  stopNumber: number;
  stopIds: string[];
  primaryStopId: string;
  lat: number;
  lng: number;
  badgeText: string;
  isHotel: boolean;
  stops: StopItem[];
  color: string;
}

interface PinRenderEntry {
  info: MarkerEntryInfo;
  anchorEl: HTMLDivElement;
  stemEl: HTMLSpanElement;
  pinEl: HTMLButtonElement;
}

/* Minimal typed interfaces for dynamic MapLibre GL JS & Leaflet globals */
interface MapLibreInstance {
  addControl(ctrl: unknown, pos?: string): void;
  on(event: string, cb: (ev?: unknown) => void): void;
  getSource(id: string): { setData(data: unknown): void } | undefined;
  addSource(id: string, spec: unknown): void;
  getLayer(id: string): unknown;
  addLayer(spec: unknown): void;
  setStyle(styleUrl: string): void;
  fitBounds(bounds: [[number, number], [number, number]], opts?: unknown): void;
  easeTo(opts: unknown): void;
  flyTo(opts: unknown): void;
  project(lngLat: [number, number]): { x: number; y: number };
  getZoom(): number;
  resize(): void;
  remove(): void;
}

interface MapLibrePopupInstance {
  setLngLat(lngLat: [number, number]): MapLibrePopupInstance;
  setHTML(html: string): MapLibrePopupInstance;
  addTo(map: MapLibreInstance): MapLibrePopupInstance;
  remove(): void;
}

interface MapLibreMarkerInstance {
  setLngLat(lngLat: [number, number]): MapLibreMarkerInstance;
  addTo(map: MapLibreInstance): MapLibreMarkerInstance;
  remove(): void;
}

interface MapLibreNamespace {
  Map: new (opts: Record<string, unknown>) => MapLibreInstance;
  NavigationControl: new (opts?: Record<string, unknown>) => unknown;
  Marker: new (opts: { element: HTMLElement; anchor?: string }) => MapLibreMarkerInstance;
  Popup: new (opts?: Record<string, unknown>) => MapLibrePopupInstance;
}

interface LeafletLayerGroup {
  clearLayers(): void;
  addTo(map: LeafletMapInstance): LeafletLayerGroup;
}

interface LeafletTileLayer {
  on(event: string, cb: () => void): void;
  addTo(map: LeafletMapInstance): LeafletTileLayer;
}

interface LeafletMarkerInstance {
  bindPopup(html: string, opts?: Record<string, unknown>): LeafletMarkerInstance;
  openPopup(): LeafletMarkerInstance;
  on(event: string, cb: () => void): LeafletMarkerInstance;
  addTo(target: LeafletLayerGroup): LeafletMarkerInstance;
}

interface LeafletMapInstance {
  setView(center: [number, number], zoom: number): LeafletMapInstance;
  fitBounds(bounds: Array<[number, number]>, opts?: Record<string, unknown>): void;
  flyTo(center: [number, number], zoom?: number, opts?: Record<string, unknown>): void;
  latLngToContainerPoint(latlng: [number, number]): { x: number; y: number };
  closePopup(): LeafletMapInstance;
  on(event: string, cb: () => void): void;
  getZoom(): number;
  invalidateSize(animate?: boolean): void;
  remove(): void;
}

interface LeafletNamespace {
  map(el: HTMLElement, opts?: Record<string, unknown>): LeafletMapInstance;
  tileLayer(url: string, opts?: Record<string, unknown>): LeafletTileLayer;
  layerGroup(): LeafletLayerGroup;
  polyline(latlngs: Array<[number, number]>, opts?: Record<string, unknown>): { addTo(t: LeafletLayerGroup): void };
  divIcon(opts: Record<string, unknown>): unknown;
  marker(latlng: [number, number], opts?: Record<string, unknown>): LeafletMarkerInstance;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getDomThemeMode(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

function buildMarkerGroups(
  trip: Trip,
  activeDayIndex: number,
  mapMode: MapViewMode,
): MarkerEntryInfo[] {
  const days = trip.days ?? [];
  const targetIndices =
    mapMode === "trip" ? days.map((_, i) => i) : [activeDayIndex];

  const groups: MarkerEntryInfo[] = [];

  for (const dIdx of targetIndices) {
    const dayObj = days[dIdx];
    if (!dayObj) continue;
    const color =
      mapMode === "trip"
        ? DAY_ROUTE_COLORS[dIdx % DAY_ROUTE_COLORS.length]
        : "#EA6542";

    let hotelGroup: MarkerEntryInfo | null = null;

    for (let sIdx = 0; sIdx < dayObj.stops.length; sIdx++) {
      const stop = dayObj.stops[sIdx];
      const stopNumber = sIdx + 1;
      if (!hasValidCoords(stop)) continue;
      const isHotel = looksLikeHotelAnchor(stop);

      if (isHotel) {
        if (!hotelGroup) {
          hotelGroup = {
            key: `hotel-d${dayObj.day}`,
            dayIndex: dIdx,
            dayNumber: dayObj.day,
            stopNumber,
            stopIds: [stop.id],
            primaryStopId: stop.id,
            lat: stop.lat,
            lng: stop.lng,
            badgeText: mapMode === "trip" ? `H${dayObj.day}` : "H",
            isHotel: true,
            stops: [stop],
            color,
          };
          groups.push(hotelGroup);
        } else {
          hotelGroup.stopIds.push(stop.id);
          hotelGroup.stops.push(stop);
        }
        continue;
      }

      groups.push({
        key: `stop-${stop.id}`,
        dayIndex: dIdx,
        dayNumber: dayObj.day,
        stopNumber,
        stopIds: [stop.id],
        primaryStopId: stop.id,
        lat: stop.lat,
        lng: stop.lng,
        badgeText: mapMode === "trip" ? `D${dayObj.day}` : String(stopNumber),
        isHotel: false,
        stops: [stop],
        color,
      });
    }
  }

  return groups;
}

function buildPopupHtml(info: MarkerEntryInfo, currency: CurrencyCode): string {
  const first = info.stops[0];
  const gmapsUrl = buildGoogleMapsStopUrl(first);
  const badgeLabel = info.isHotel
    ? "STAY ANCHOR"
    : escapeHtml(`Day ${info.dayNumber} · Stop ${info.stopNumber}`);

  if (info.isHotel && info.stops.length > 1) {
    const stayName = escapeHtml(first.resolvedName || first.neighborhood || "Your Stay");
    const itemsHtml = info.stops
      .map(
        (s) =>
          `<div style="font-size:11px;margin-top:4px;line-height:1.35;"><span style="font-family:var(--font-mono);color:var(--accent-primary);font-weight:600;">${escapeHtml(s.time)}</span> · ${escapeHtml(s.title)}</div>`,
      )
      .join("");
    return `
      <div>
        <div style="font-size:10px;font-family:var(--font-mono);font-weight:600;color:#0F766E;letter-spacing:0.04em;">${badgeLabel}</div>
        <div class="font-serif-display" style="font-weight:600;font-size:14px;margin-top:3px;line-height:1.28;">${stayName}</div>
        ${itemsHtml}
        ${
          gmapsUrl
            ? `<a href="${escapeHtml(gmapsUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:8px;font-size:11px;font-weight:600;color:var(--accent-primary);text-decoration:none;">Open in Google Maps ↗</a>`
            : ""
        }
      </div>
    `;
  }

  const costText =
    first.costInr === null
      ? "Cost N/A"
      : first.costInr === 0
        ? "Free"
        : escapeHtml(formatMoney(first.costInr, currency));
  const subtitle = escapeHtml(first.resolvedName || first.neighborhood || "");

  return `
    <div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span style="font-size:10px;font-family:var(--font-mono);font-weight:600;color:${info.isHotel ? "#0F766E" : "#EA6542"};">${badgeLabel}</span>
        <span style="font-size:10px;font-family:var(--font-mono);color:var(--text-muted);">${escapeHtml(first.time)}</span>
      </div>
      <div class="font-serif-display" style="font-weight:600;font-size:14.5px;margin-top:4px;line-height:1.28;">${escapeHtml(first.title)}</div>
      ${subtitle ? `<div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">${subtitle}</div>` : ""}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;">
        <span style="font-size:11px;font-family:var(--font-mono);font-weight:600;">${costText}</span>
        ${
          gmapsUrl
            ? `<a href="${escapeHtml(gmapsUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:600;color:var(--accent-primary);text-decoration:none;">Open in Google Maps ↗</a>`
            : ""
        }
      </div>
    </div>
  `;
}

function createPinEntry(
  info: MarkerEntryInfo,
  isActive: boolean,
): PinRenderEntry {
  const anchorEl = document.createElement("div");
  anchorEl.className = `vh-pin-anchor${info.isHotel ? " is-hotel" : ""}${isActive ? " is-active" : ""}`;
  anchorEl.dataset.lpin = info.primaryStopId;
  anchorEl.dataset.stopIds = info.stopIds.join(",");

  const dotEl = document.createElement("span");
  dotEl.className = "vh-pin-dot";
  dotEl.setAttribute("aria-hidden", "true");

  const stemEl = document.createElement("span");
  stemEl.className = "vh-pin-stem";
  stemEl.setAttribute("aria-hidden", "true");

  const pinEl = document.createElement("button");
  pinEl.type = "button";
  pinEl.className = `vh-pin${info.isHotel ? " vh-pin-hotel" : ""}${isActive ? " vh-pin-active" : ""}`;
  pinEl.setAttribute("aria-label", info.stops[0]?.title || "Map stop");
  if (!info.isHotel && !isActive && info.color !== "#EA6542") {
    pinEl.style.backgroundColor = info.color;
  }

  if (info.isHotel) {
    pinEl.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>`;
  } else {
    pinEl.textContent = info.badgeText;
  }

  anchorEl.appendChild(dotEl);
  anchorEl.appendChild(stemEl);
  anchorEl.appendChild(pinEl);

  return { info, anchorEl, stemEl, pinEl };
}

function separateOverlappingPins(
  entries: PinRenderEntry[],
  project: (info: MarkerEntryInfo) => { x: number; y: number },
): void {
  const MIN_PX = 34;
  const pts = entries.map((e) => ({ e, p: project(e.info) }));

  for (const { e } of pts) {
    e.anchorEl.classList.remove("is-spread");
    e.pinEl.style.setProperty("--sx", "0px");
    e.pinEl.style.setProperty("--sy", "0px");
    e.stemEl.style.width = "0px";
  }

  const visited = new Set<number>();
  for (let i = 0; i < pts.length; i++) {
    if (visited.has(i)) continue;
    const cluster = [i];
    visited.add(i);
    for (let q = 0; q < cluster.length; q++) {
      const a = pts[cluster[q]].p;
      for (let j = 0; j < pts.length; j++) {
        if (visited.has(j)) continue;
        if (Math.hypot(a.x - pts[j].p.x, a.y - pts[j].p.y) < MIN_PX) {
          visited.add(j);
          cluster.push(j);
        }
      }
    }
    if (cluster.length < 2) continue;

    const radius = Math.max(26, 18 + cluster.length * 4);
    cluster.forEach((idx, k) => {
      const angle = (2 * Math.PI * k) / cluster.length - Math.PI / 2;
      const sx = Math.round(Math.cos(angle) * radius);
      const sy = Math.round(Math.sin(angle) * radius);
      const { e } = pts[idx];
      e.pinEl.style.setProperty("--sx", `${sx}px`);
      e.pinEl.style.setProperty("--sy", `${sy}px`);
      const len = Math.hypot(sx, sy);
      e.stemEl.style.width = `${len}px`;
      e.stemEl.style.transform = `rotate(${Math.atan2(sy, sx)}rad)`;
      e.anchorEl.classList.add("is-spread");
    });
  }
}

function computeGroupSpanKm(groups: MarkerEntryInfo[]): {
  spanKm: number;
  avgLat: number;
  avgLng: number;
} {
  if (groups.length === 0) return { spanKm: 0, avgLat: 0, avgLng: 0 };
  let maxPairKm = 0;
  let sumLat = 0;
  let sumLng = 0;
  for (let i = 0; i < groups.length; i++) {
    const a = groups[i];
    sumLat += a.lat;
    sumLng += a.lng;
    for (let j = i + 1; j < groups.length; j++) {
      const b = groups[j];
      maxPairKm = Math.max(maxPairKm, haversineKm(a.lat, a.lng, b.lat, b.lng));
    }
  }
  return {
    spanKm: groups.length < 2 ? 0 : maxPairKm,
    avgLat: sumLat / groups.length,
    avgLng: sumLng / groups.length,
  };
}

export interface RouteMapProps {
  trip: Trip;
  activeDayIndex: number;
  selectedStopId: string;
  currency: CurrencyCode;
  routeCache: RouteCacheMap;
  focusNonce: number;
  onSelectStop: (stopId: string) => void;
  onSelectDay: (dayIndex: number) => void;
  onOptimizeDay: (dayIndex: number) => void;
}

export function RouteMap({
  trip,
  activeDayIndex,
  selectedStopId,
  currency,
  routeCache,
  focusNonce,
  onSelectStop,
  onSelectDay,
  onOptimizeDay,
}: RouteMapProps) {
  const [mapMode, setMapMode] = useState<MapViewMode>("day");
  const [engineKind, setEngineKind] = useState<MapEngineKind>("loading");
  const [themeMode, setThemeMode] = useState<"light" | "dark">(() =>
    getDomThemeMode(),
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapLibreRef = useRef<MapLibreInstance | null>(null);
  const mapLibreMarkersRef = useRef<MapLibreMarkerInstance[]>([]);
  const mapLibrePinEntriesRef = useRef<PinRenderEntry[]>([]);
  const mapLibrePopupRef = useRef<MapLibrePopupInstance | null>(null);
  const mapLibreStyleReadyRef = useRef(false);
  const mapLibreThemeRef = useRef<"light" | "dark">("light");
  const skipNextFitRef = useRef(false);

  const leafletMapRef = useRef<LeafletMapInstance | null>(null);
  const leafletRouteLayerRef = useRef<LeafletLayerGroup | null>(null);
  const leafletMarkerLayerRef = useRef<LeafletLayerGroup | null>(null);
  const leafletMarkersByStopRef = useRef<Record<string, LeafletMarkerInstance>>({});
  const leafletPinEntriesRef = useRef<PinRenderEntry[]>([]);
  const leafletTileErrCountRef = useRef(0);

  const engineKindRef = useRef<MapEngineKind>("loading");
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackStartedRef = useRef(false);
  const prevTripIdRef = useRef<string>(trip.id);
  const prevDayIdxRef = useRef<number>(activeDayIndex);
  const prevModeRef = useRef<MapViewMode>(mapMode);
  const lastFocusNonceRef = useRef<number>(focusNonce);

  const currentDay = trip.days[activeDayIndex] ?? trip.days[0];
  const currentStops = useMemo(() => currentDay?.stops ?? [], [currentDay]);

  const markerGroups = useMemo(
    () => buildMarkerGroups(trip, activeDayIndex, mapMode),
    [trip, activeDayIndex, mapMode],
  );

  const dayRoutes = useMemo(() => {
    const indices =
      mapMode === "trip" ? trip.days.map((_, idx) => idx) : [activeDayIndex];
    const items: Array<{ dayIndex: number; color: string; route: DayRouteData }> = [];
    for (const dIdx of indices) {
      const d = trip.days[dIdx];
      if (!d) continue;
      const route = estimateDayRouteSync(d, routeCache);
      items.push({
        dayIndex: dIdx,
        color:
          mapMode === "trip"
            ? DAY_ROUTE_COLORS[dIdx % DAY_ROUTE_COLORS.length]
            : "#EA6542",
        route,
      });
    }
    return items;
  }, [trip.days, activeDayIndex, mapMode, routeCache]);

  const activeDayRoute = useMemo(
    () => estimateDayRouteSync(currentDay, routeCache),
    [currentDay, routeCache],
  );

  const unmappedCount = useMemo(
    () => currentStops.filter((s) => !hasValidCoords(s)).length,
    [currentStops],
  );

  const gmapsDayUrl = useMemo(() => buildGoogleMapsDayUrl(currentDay), [currentDay]);

  const activeStop = useMemo(() => {
    if (!selectedStopId) return currentStops[0] ?? null;
    return currentStops.find((s) => s.id === selectedStopId) ?? currentStops[0] ?? null;
  }, [currentStops, selectedStopId]);

  // Keep latest callbacks accessible without churning map rebuild effects
  const callbacksRef = useRef({ onSelectStop, onSelectDay, mapMode });
  useEffect(() => {
    callbacksRef.current = { onSelectStop, onSelectDay, mapMode };
  }, [onSelectStop, onSelectDay, mapMode]);

  const dataRef = useRef({
    trip,
    activeDayIndex,
    markerGroups,
    dayRoutes,
    selectedStopId,
    currency,
  });
  useEffect(() => {
    dataRef.current = {
      trip,
      activeDayIndex,
      markerGroups,
      dayRoutes,
      selectedStopId,
      currency,
    };
  }, [trip, activeDayIndex, markerGroups, dayRoutes, selectedStopId, currency]);

  const destroyEngines = useCallback(() => {
    if (watchdogRef.current) {
      clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
    mapLibreStyleReadyRef.current = false;
    mapLibreMarkersRef.current.forEach((m) => m.remove());
    mapLibreMarkersRef.current = [];
    mapLibrePinEntriesRef.current = [];
    if (mapLibrePopupRef.current) {
      mapLibrePopupRef.current.remove();
      mapLibrePopupRef.current = null;
    }
    if (mapLibreRef.current) {
      try {
        mapLibreRef.current.remove();
      } catch {
        // Ignore teardown race
      }
      mapLibreRef.current = null;
    }
    leafletMarkersByStopRef.current = {};
    leafletPinEntriesRef.current = [];
    if (leafletMapRef.current) {
      try {
        leafletMapRef.current.remove();
      } catch {
        // Ignore teardown race
      }
      leafletMapRef.current = null;
    }
    leafletRouteLayerRef.current = null;
    leafletMarkerLayerRef.current = null;
  }, []);

  const closeOpenPopups = useCallback(() => {
    if (mapLibrePopupRef.current) {
      mapLibrePopupRef.current.remove();
      mapLibrePopupRef.current = null;
    }
    if (leafletMapRef.current) {
      try {
        leafletMapRef.current.closePopup();
      } catch {
        // Ignore if popup already closed
      }
    }
  }, []);

  const applySpiderfySeparation = useCallback(() => {
    if (
      engineKindRef.current === "maplibre" &&
      mapLibreRef.current &&
      mapLibrePinEntriesRef.current.length > 0
    ) {
      const map = mapLibreRef.current;
      separateOverlappingPins(mapLibrePinEntriesRef.current, (info) =>
        map.project([info.lng, info.lat]),
      );
    } else if (
      (engineKindRef.current === "leaflet" || engineKindRef.current === "blocked") &&
      leafletMapRef.current &&
      leafletPinEntriesRef.current.length > 0
    ) {
      const map = leafletMapRef.current;
      separateOverlappingPins(leafletPinEntriesRef.current, (info) =>
        map.latLngToContainerPoint([info.lat, info.lng]),
      );
    }
  }, []);

  const updateActivePinDom = useCallback((activeId: string) => {
    const container = containerRef.current;
    if (!container) return;
    const anchors = container.querySelectorAll<HTMLElement>(".vh-pin-anchor");
    anchors.forEach((anchor) => {
      const ids = (anchor.dataset.stopIds ?? "").split(",");
      const match = Boolean(activeId) && ids.includes(activeId);
      anchor.classList.toggle("is-active", match);
      anchor.querySelector(".vh-pin")?.classList.toggle("vh-pin-active", match);
      const markerEl = anchor.closest<HTMLElement>(".maplibregl-marker, .leaflet-marker-icon");
      if (markerEl) {
        markerEl.style.zIndex = match ? "900" : "";
      }
    });
  }, []);

  const handlePinActivated = useCallback((info: MarkerEntryInfo) => {
    if (callbacksRef.current.mapMode === "trip") {
      setMapMode("day");
      callbacksRef.current.onSelectDay(info.dayIndex);
    } else if (info.dayIndex !== dataRef.current.activeDayIndex) {
      callbacksRef.current.onSelectDay(info.dayIndex);
    }
    callbacksRef.current.onSelectStop(info.primaryStopId);
  }, []);

  const syncDataToEngine = useCallback(
    (shouldFit: boolean) => {
      const {
        trip: curTrip,
        markerGroups: groups,
        dayRoutes: routes,
        selectedStopId: selId,
        currency: curCurr,
      } = dataRef.current;

      const engine = engineKindRef.current;
      const ml = window.maplibregl as MapLibreNamespace | undefined;
      const L = window.L as LeafletNamespace | undefined;

      // Build GeoJSON features for routes
      const features = routes
        .filter((r) => r.route.coords.length >= 2)
        .map((r) => ({
          type: "Feature",
          properties: {
            color: r.color,
            source: r.route.source,
          },
          geometry: {
            type: "LineString",
            coordinates: r.route.coords,
          },
        }));

      const geojson = {
        type: "FeatureCollection",
        features,
      };

      if (engine === "maplibre" && mapLibreRef.current && ml && mapLibreStyleReadyRef.current) {
        const map = mapLibreRef.current;
        const existingSrc = map.getSource("vh-routes");
        if (existingSrc) {
          existingSrc.setData(geojson);
        } else {
          map.addSource("vh-routes", { type: "geojson", data: geojson });
          map.addLayer({
            id: "vh-route-casing",
            type: "line",
            source: "vh-routes",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": "#FFFDF9",
              "line-width": 6,
              "line-opacity": 0.85,
            },
          });
          map.addLayer({
            id: "vh-route-solid",
            type: "line",
            source: "vh-routes",
            filter: ["==", ["get", "source"], "osrm"],
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": ["get", "color"],
              "line-width": 3.5,
            },
          });
          map.addLayer({
            id: "vh-route-dashed",
            type: "line",
            source: "vh-routes",
            filter: ["!=", ["get", "source"], "osrm"],
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": ["get", "color"],
              "line-width": 3.2,
              "line-dasharray": [2.2, 2.2],
            },
          });
        }

        mapLibreMarkersRef.current.forEach((m) => m.remove());
        mapLibreMarkersRef.current = [];
        mapLibrePinEntriesRef.current = [];

        for (const info of groups) {
          const isActive = Boolean(selId) && info.stopIds.includes(selId);
          const entry = createPinEntry(info, isActive);
          entry.pinEl.addEventListener("click", (ev) => {
            ev.stopPropagation();
            handlePinActivated(info);
            if (mapLibrePopupRef.current) {
              mapLibrePopupRef.current.remove();
            }
            mapLibrePopupRef.current = new ml.Popup({
              offset: 18,
              closeButton: true,
              closeOnClick: true,
            })
              .setLngLat([info.lng, info.lat])
              .setHTML(buildPopupHtml(info, curCurr))
              .addTo(map);
          });
          const marker = new ml.Marker({ element: entry.anchorEl, anchor: "center" })
            .setLngLat([info.lng, info.lat])
            .addTo(map);
          mapLibreMarkersRef.current.push(marker);
          mapLibrePinEntriesRef.current.push(entry);
        }

        if (shouldFit) {
          if (groups.length === 0) {
            const center = getTripCityCenter(curTrip);
            map.easeTo({ center: [center.lng, center.lat], zoom: center.zoom, duration: 400 });
          } else {
            const { spanKm, avgLat, avgLng } = computeGroupSpanKm(groups);
            if (groups.length === 1 || spanKm < 0.25) {
              map.easeTo({
                center: [avgLng, avgLat],
                zoom: 13.8,
                duration: 550,
              });
            } else {
              let minLng = Infinity;
              let maxLng = -Infinity;
              let minLat = Infinity;
              let maxLat = -Infinity;
              for (const g of groups) {
                minLng = Math.min(minLng, g.lng);
                maxLng = Math.max(maxLng, g.lng);
                minLat = Math.min(minLat, g.lat);
                maxLat = Math.max(maxLat, g.lat);
              }
              map.fitBounds(
                [
                  [minLng, minLat],
                  [maxLng, maxLat],
                ],
                { padding: { top: 64, bottom: 72, left: 48, right: 48 }, maxZoom: 14.5, duration: 550 },
              );
            }
          }
        }
        applySpiderfySeparation();
        return;
      }

      if (
        (engine === "leaflet" || engine === "blocked") &&
        leafletMapRef.current &&
        L &&
        leafletRouteLayerRef.current &&
        leafletMarkerLayerRef.current
      ) {
        const map = leafletMapRef.current;
        const rLayer = leafletRouteLayerRef.current;
        const mLayer = leafletMarkerLayerRef.current;

        rLayer.clearLayers();
        mLayer.clearLayers();
        leafletMarkersByStopRef.current = {};
        leafletPinEntriesRef.current = [];

        for (const r of routes) {
          if (r.route.coords.length < 2) continue;
          const latlngs = r.route.coords.map(
            ([lng, lat]): [number, number] => [lat, lng],
          );
          L.polyline(latlngs, {
            color: "#FFFDF9",
            weight: 6,
            opacity: 0.85,
            lineCap: "round",
            lineJoin: "round",
          }).addTo(rLayer);

          L.polyline(latlngs, {
            color: r.color,
            weight: 3.5,
            opacity: 0.92,
            dashArray: r.route.source === "osrm" ? undefined : "6 6",
            lineCap: "round",
            lineJoin: "round",
          }).addTo(rLayer);
        }

        for (const info of groups) {
          const isActive = Boolean(selId) && info.stopIds.includes(selId);
          const entry = createPinEntry(info, isActive);

          const icon = L.divIcon({
            className: "vh-leaflet-icon-reset",
            html: entry.anchorEl,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
            popupAnchor: [0, -14],
          });

          const marker = L.marker([info.lat, info.lng], { icon })
            .bindPopup(buildPopupHtml(info, curCurr), { maxWidth: 260 })
            .on("click", () => {
              handlePinActivated(info);
            })
            .addTo(mLayer);

          leafletPinEntriesRef.current.push(entry);
          for (const sid of info.stopIds) {
            leafletMarkersByStopRef.current[sid] = marker;
          }
        }

        if (shouldFit) {
          if (groups.length === 0) {
            const center = getTripCityCenter(curTrip);
            map.setView([center.lat, center.lng], Math.round(center.zoom));
          } else {
            const { spanKm, avgLat, avgLng } = computeGroupSpanKm(groups);
            if (groups.length === 1 || spanKm < 0.25) {
              map.setView([avgLat, avgLng], 14);
            } else {
              const bounds: Array<[number, number]> = groups.map((g) => [g.lat, g.lng]);
              map.fitBounds(bounds, {
                paddingTopLeft: [44, 62],
                paddingBottomRight: [44, 72],
                maxZoom: 14.5,
              });
            }
          }
        }
        applySpiderfySeparation();
      }
    },
    [applySpiderfySeparation, handlePinActivated],
  );

  const mountLeafletFallback = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;
    if (container.clientWidth === 0 || container.clientHeight === 0) return;

    destroyEngines();
    fallbackStartedRef.current = true;
    const ok = await ensureLeafletLoaded();
    const L = window.L as LeafletNamespace | undefined;
    if (!ok || !L || !containerRef.current) {
      engineKindRef.current = "blocked";
      setEngineKind("blocked");
      return;
    }

    const center = getTripCityCenter(dataRef.current.trip);
    const map = L.map(containerRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView([center.lat, center.lng], Math.round(center.zoom));

    leafletTileErrCountRef.current = 0;
    const tileLayer = L.tileLayer(ARCGIS_TILE_URL, {
      maxZoom: 19,
      attribution: "Tiles &copy; Esri",
    });

    tileLayer.on("tileerror", () => {
      leafletTileErrCountRef.current += 1;
      if (leafletTileErrCountRef.current >= 4 && engineKindRef.current !== "blocked") {
        engineKindRef.current = "blocked";
        setEngineKind("blocked");
      }
    });

    tileLayer.addTo(map);
    map.on("zoomend", applySpiderfySeparation);
    leafletMapRef.current = map;
    leafletRouteLayerRef.current = L.layerGroup().addTo(map);
    leafletMarkerLayerRef.current = L.layerGroup().addTo(map);
    engineKindRef.current = "leaflet";
    setEngineKind("leaflet");

    syncDataToEngine(true);
  }, [applySpiderfySeparation, destroyEngines, syncDataToEngine]);

  const mountPrimaryEngine = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;
    if (container.clientWidth === 0 || container.clientHeight === 0) return;
    if (mapLibreRef.current || leafletMapRef.current) return;

    fallbackStartedRef.current = false;
    setEngineKind("loading");
    engineKindRef.current = "loading";

    const mlLoaded = await ensureMapLibreLoaded();
    const ml = window.maplibregl as MapLibreNamespace | undefined;
    if (!mlLoaded || !ml || !hasWebGL2() || !containerRef.current) {
      await mountLeafletFallback();
      return;
    }

    const mode = getDomThemeMode();
    mapLibreThemeRef.current = mode;
    const center = getTripCityCenter(dataRef.current.trip);

    try {
      const map = new ml.Map({
        container: containerRef.current,
        style: MAP_STYLES[mode],
        center: [center.lng, center.lat],
        zoom: center.zoom,
        attributionControl: { compact: true },
      });

      map.addControl(new ml.NavigationControl({ showCompass: false }), "bottom-right");
      mapLibreRef.current = map;

      watchdogRef.current = setTimeout(() => {
        if (!mapLibreStyleReadyRef.current && !fallbackStartedRef.current) {
          void mountLeafletFallback();
        }
      }, 4500);

      map.on("style.load", () => {
        if (watchdogRef.current) {
          clearTimeout(watchdogRef.current);
          watchdogRef.current = null;
        }
        mapLibreStyleReadyRef.current = true;
        engineKindRef.current = "maplibre";
        setEngineKind("maplibre");
        const shouldFit = !skipNextFitRef.current;
        skipNextFitRef.current = false;
        syncDataToEngine(shouldFit);
      });

      map.on("zoomend", applySpiderfySeparation);

      map.on("error", (ev) => {
        const errObj = ev as { error?: { message?: string } } | undefined;
        const msg = String(errObj?.error?.message ?? "").toLowerCase();
        if (
          !mapLibreStyleReadyRef.current ||
          /worker|security|origin|webgl|style|cors|failed to fetch|network/i.test(msg)
        ) {
          if (!fallbackStartedRef.current) {
            void mountLeafletFallback();
          }
        }
      });
    } catch {
      await mountLeafletFallback();
    }
  }, [applySpiderfySeparation, mountLeafletFallback, syncDataToEngine]);

  // Observe container dimensions (mobile tab transitions from display:none -> visible)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let wasZeroSized = el.clientWidth === 0 || el.clientHeight === 0;
    void mountPrimaryEngine();

    if (typeof ResizeObserver === "undefined") {
      return () => {
        destroyEngines();
      };
    }

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width === 0 || rect.height === 0) {
        wasZeroSized = true;
        return;
      }

      const becameVisible = wasZeroSized;
      wasZeroSized = false;

      if (!mapLibreRef.current && !leafletMapRef.current) {
        void mountPrimaryEngine();
        return;
      }

      if (mapLibreRef.current) {
        mapLibreRef.current.resize();
        if (becameVisible) syncDataToEngine(true);
        else applySpiderfySeparation();
      } else if (leafletMapRef.current) {
        leafletMapRef.current.invalidateSize(false);
        if (becameVisible) syncDataToEngine(true);
        else applySpiderfySeparation();
      }
    });

    observer.observe(el);
    return () => {
      observer.disconnect();
      destroyEngines();
    };
  }, [applySpiderfySeparation, destroyEngines, mountPrimaryEngine, syncDataToEngine]);

  // Observe Warm Linen / Midnight Pine theme attribute transitions
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      const next = getDomThemeMode();
      setThemeMode(next);
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (
      engineKindRef.current === "maplibre" &&
      mapLibreRef.current &&
      mapLibreThemeRef.current !== themeMode
    ) {
      mapLibreThemeRef.current = themeMode;
      mapLibreStyleReadyRef.current = false;
      skipNextFitRef.current = true;
      mapLibreRef.current.setStyle(MAP_STYLES[themeMode]);
    }
  }, [themeMode]);

  // Re-sync pins & route geometry when trip, day, mode, or OSRM route cache updates
  useEffect(() => {
    const shouldFit =
      prevTripIdRef.current !== trip.id ||
      prevDayIdxRef.current !== activeDayIndex ||
      prevModeRef.current !== mapMode;
    prevTripIdRef.current = trip.id;
    prevDayIdxRef.current = activeDayIndex;
    prevModeRef.current = mapMode;

    syncDataToEngine(shouldFit);
  }, [trip, activeDayIndex, mapMode, routeCache, currency, syncDataToEngine]);

  // Sync pin active styling when selectedStopId updates; close open popups when an unmapped stop is focused
  useEffect(() => {
    updateActivePinDom(selectedStopId);
    const hasMappedPin = markerGroups.some((g) => g.stopIds.includes(selectedStopId));
    if (!hasMappedPin) {
      closeOpenPopups();
    }
  }, [selectedStopId, markerGroups, updateActivePinDom, closeOpenPopups]);

  // Fly to focused stop & open popup when user explicitly clicks a timeline stop card
  useEffect(() => {
    if (focusNonce === lastFocusNonceRef.current) return;
    lastFocusNonceRef.current = focusNonce;

    const targetGroup = markerGroups.find((g) => g.stopIds.includes(selectedStopId));
    if (!targetGroup) {
      closeOpenPopups();
      return;
    }

    const ml = window.maplibregl as MapLibreNamespace | undefined;
    if (engineKindRef.current === "maplibre" && mapLibreRef.current && ml) {
      const map = mapLibreRef.current;
      map.flyTo({
        center: [targetGroup.lng, targetGroup.lat],
        zoom: Math.max(map.getZoom(), 13.5),
        duration: 500,
      });
      closeOpenPopups();
      mapLibrePopupRef.current = new ml.Popup({
        offset: 18,
        closeButton: true,
        closeOnClick: true,
      })
        .setLngLat([targetGroup.lng, targetGroup.lat])
        .setHTML(buildPopupHtml(targetGroup, currency))
        .addTo(map);
      return;
    }

    if (
      (engineKindRef.current === "leaflet" || engineKindRef.current === "blocked") &&
      leafletMapRef.current
    ) {
      const map = leafletMapRef.current;
      map.flyTo([targetGroup.lat, targetGroup.lng], Math.max(map.getZoom(), 14), {
        duration: 0.45,
      });
      const marker = leafletMarkersByStopRef.current[targetGroup.primaryStopId];
      marker?.openPopup();
    }
  }, [focusNonce, selectedStopId, markerGroups, currency, closeOpenPopups]);

  const engineLabel =
    engineKind === "maplibre"
      ? "OpenFreeMap"
      : engineKind === "leaflet"
        ? "Leaflet · Street Map"
        : engineKind === "blocked"
          ? "GPS plot only · tiles blocked"
          : "Loading route map…";

  const showOptimizeBtn = mapMode === "day" && currentStops.length >= 4;

  return (
    <div className="card-tactile rounded-3xl overflow-hidden tb-map-card">
      <div className="tb-map-header">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`tb-status-dot ${
                engineKind === "blocked"
                  ? "tb-dot-sample"
                  : engineKind === "loading"
                    ? "tb-dot-loading"
                    : "tb-dot-ready"
              }`}
              aria-hidden="true"
            />
            <span className="font-bold text-sm text-primary truncate">
              {mapMode === "trip"
                ? `Full ${trip.days.length}-Day Route`
                : `Day ${currentDay?.day ?? 1} Route Map`}
            </span>
          </div>
          <div
            id="map-engine-label"
            className="text-11 font-mono-num text-muted mt-0.5 truncate"
          >
            {trip.destination} · {engineLabel}
          </div>
        </div>
        <span className="text-xs font-mono-num text-muted shrink-0">
          {currentStops.length} {currentStops.length === 1 ? "stop" : "stops"}
        </span>
      </div>

      <div className="vh-map-shell">
        <div ref={containerRef} className="vh-map-canvas" />

        {/* Top-left: This Day / Full Trip toggle */}
        <div
          className="vh-map-overlay-tl map-glass rounded-xl p-1 inline-flex items-center gap-1"
          role="group"
          aria-label="Map Scope"
        >
          <button
            type="button"
            onClick={() => setMapMode("day")}
            className={`px-2.5 py-1.5 rounded-lg text-11 font-bold border-0 transition ${
              mapMode === "day"
                ? "btn-primary"
                : "bg-transparent text-secondary hover:text-primary"
            }`}
          >
            This Day
          </button>
          <button
            type="button"
            onClick={() => setMapMode("trip")}
            className={`px-2.5 py-1.5 rounded-lg text-11 font-bold border-0 transition ${
              mapMode === "trip"
                ? "btn-primary"
                : "bg-transparent text-secondary hover:text-primary"
            }`}
          >
            Full Trip
          </button>
        </div>

        {/* Top-right: Google Maps Navigate handoff */}
        {gmapsDayUrl && (
          <a
            href={gmapsDayUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="vh-map-overlay-tr map-glass px-3 py-1.5 rounded-xl text-11 font-bold text-primary hover:text-accent inline-flex items-center gap-1.5 no-underline transition"
          >
            <NavArrowIcon className="w-3.5 h-3.5 text-accent" />
            <span>Navigate</span>
            <ExternalLinkIcon className="w-3 h-3 text-muted" />
          </a>
        )}

        {/* Bottom-left: Road / Est summary, unmapped count, Optimize button */}
        <div id="map-route-summary" className="vh-map-overlay-bl">
          <div className="map-glass rounded-xl px-3 py-1.5 inline-flex flex-wrap items-center gap-2 text-11">
            {mapMode === "day" ? (
              <>
                <span className="font-mono-num font-bold text-primary">
                  {activeDayRoute.source === "osrm" ? "Road" : "Est."}{" "}
                  {activeDayRoute.distanceKm} km
                </span>
                <span className="text-muted">·</span>
                <span className="font-mono-num text-secondary">
                  {formatDurationShort(activeDayRoute.durationMinutes)}
                </span>
              </>
            ) : (
              <span className="font-mono-num font-bold text-primary">
                {trip.days.length} days plotted
              </span>
            )}

            {unmappedCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-soft font-mono-num font-bold text-10">
                {unmappedCount} unmapped
              </span>
            )}

            {showOptimizeBtn && (
              <button
                type="button"
                onClick={() => onOptimizeDay(activeDayIndex)}
                className="px-2 py-0.5 rounded-lg bg-accent-soft border-0 font-bold text-11 inline-flex items-center gap-1 hover:opacity-90 transition"
                title="Reorder intermediate stops along shortest path"
              >
                <RouteCompassIcon className="w-3 h-3" />
                <span>Optimize</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {activeStop && (
        <div className="tb-map-footer">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono-num text-muted">
              <span className="truncate">
                {activeStop.time} · {activeStop.resolvedName || activeStop.neighborhood}
              </span>
              {!hasValidCoords(activeStop) && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-soft text-10 font-bold shrink-0">
                  No GPS pin yet for this stop
                </span>
              )}
            </div>
            <div className="font-bold text-sm text-primary truncate">
              {activeStop.title}
            </div>
          </div>
          <span className="font-mono-num font-bold text-sm text-accent shrink-0">
            {activeStop.costInr === null
              ? "Cost N/A"
              : activeStop.costInr === 0
                ? "₹0 / Free"
                : formatMoney(activeStop.costInr, currency)}
          </span>
        </div>
      )}
    </div>
  );
}

export default RouteMap;
