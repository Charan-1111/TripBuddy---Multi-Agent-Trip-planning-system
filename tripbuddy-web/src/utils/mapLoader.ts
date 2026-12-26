"use client";

export const MAPLIBRE_CSS_URL =
  "https://cdn.jsdelivr.net/npm/maplibre-gl@6.17.0/dist/maplibre-gl.css";
export const MAPLIBRE_ESM_URL =
  "https://cdn.jsdelivr.net/npm/maplibre-gl@6.17.0/dist/maplibre-gl.mjs";
export const LEAFLET_CSS_URL =
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
export const LEAFLET_JS_URL =
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

export const MAP_STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
} as const;

export const ARCGIS_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";

declare global {
  interface Window {
    maplibregl?: unknown;
    L?: unknown;
    __vhMapLibreLoaded?: boolean;
    __vhMapLibreError?: string;
  }
}

function ensureStylesheet(id: string, href: string): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = href;
  document.head.appendChild(link);
}

let mapLibrePromise: Promise<boolean> | null = null;
let leafletPromise: Promise<boolean> | null = null;

export function ensureMapLibreLoaded(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  ensureStylesheet("vh-maplibre-css", MAPLIBRE_CSS_URL);

  if (window.maplibregl) {
    return Promise.resolve(true);
  }
  if (window.__vhMapLibreError) {
    return Promise.resolve(false);
  }
  if (mapLibrePromise) return mapLibrePromise;

  mapLibrePromise = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.removeEventListener("vh-maplibre-ready", onReady);
      window.removeEventListener("vh-maplibre-failed", onFailed);
      resolve(ok);
    };

    const onReady = () => finish(Boolean(window.maplibregl));
    const onFailed = () => finish(false);

    window.addEventListener("vh-maplibre-ready", onReady);
    window.addEventListener("vh-maplibre-failed", onFailed);

    if (!document.getElementById("vh-maplibre-loader")) {
      const script = document.createElement("script");
      script.id = "vh-maplibre-loader";
      script.type = "module";
      script.textContent = `
        try {
          const ml = await import(${JSON.stringify(MAPLIBRE_ESM_URL)});
          window.maplibregl = ml.default || ml;
          window.__vhMapLibreLoaded = true;
          window.dispatchEvent(new Event("vh-maplibre-ready"));
        } catch (err) {
          window.__vhMapLibreError = String(err && err.message ? err.message : err);
          window.dispatchEvent(new Event("vh-maplibre-failed"));
        }
      `;
      document.head.appendChild(script);
    }

    setTimeout(() => {
      finish(Boolean(window.maplibregl));
    }, 6000);
  });

  return mapLibrePromise;
}

export function ensureLeafletLoaded(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  ensureStylesheet("vh-leaflet-css", LEAFLET_CSS_URL);

  if (window.L) {
    return Promise.resolve(true);
  }
  if (leafletPromise) return leafletPromise;

  leafletPromise = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const existing = document.getElementById("vh-leaflet-js") as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => finish(Boolean(window.L)), { once: true });
      existing.addEventListener("error", () => finish(false), { once: true });
      setTimeout(() => finish(Boolean(window.L)), 6000);
      return;
    }

    const script = document.createElement("script");
    script.id = "vh-leaflet-js";
    script.src = LEAFLET_JS_URL;
    script.async = true;
    script.onload = () => finish(Boolean(window.L));
    script.onerror = () => finish(false);
    document.head.appendChild(script);

    setTimeout(() => finish(Boolean(window.L)), 6000);
  });

  return leafletPromise;
}

export function hasWebGL2(): boolean {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGL2RenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("experimental-webgl2")),
    );
  } catch {
    return false;
  }
}
