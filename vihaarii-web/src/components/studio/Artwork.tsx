import type { ArtworkVariant, CurrencyCode, StopItem } from "./types";
import { formatMoney } from "./data";

export function TripBuddyLogoSvg({
  className = "w-8 h-8",
  planeMotion = "hover",
}: {
  className?: string;
  planeMotion?: "hover" | "live" | "static";
}) {
  const planeClass =
    planeMotion === "live"
      ? "logo-plane-live"
      : planeMotion === "hover"
        ? "logo-plane"
        : undefined;

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="28" cy="37" r="21.5" fill="#11382B" />
      <circle cx="33" cy="32" r="6.8" fill="#EA6542" />
      <path d="M7.5 43.5L20 27.5L29.5 37.5L38 30.5L48.5 43.5Z" fill="#0F766E" />
      <path
        d="M20 27.5L23.4 31.8L20.8 31.1L18.2 32.5L16.8 31.5Z"
        fill="#F6F2EB"
      />
      <path
        d="M38 30.5L40.9 34.1L38.4 33.4L36.1 34.5L35.1 32.9Z"
        fill="#F6F2EB"
      />
      <path d="M14.5 43.5L27.5 35L39 43.5Z" fill="#0B261D" />
      <path d="M48.5 43.5A21.5 21.5 0 0 1 7.5 43.5Z" fill="#0F766E" />
      <line
        x1="7.5"
        y1="43.5"
        x2="48.5"
        y2="43.5"
        stroke="#F6F2EB"
        strokeWidth="1.2"
        strokeOpacity="0.55"
      />
      <path
        d="M14.5 48.2Q21.2 46 28 48.2T41.5 48.2"
        stroke="#F6F2EB"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      <path
        d="M21 53Q28 51.4 35 53"
        stroke="#F6F2EB"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
      <path
        d="M13.5 28Q26 19.5 39.5 18.6"
        stroke="#F6F2EB"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3.5 3.5"
        strokeOpacity="0.92"
      />
      <path
        d="M41.5 18.1L43.6 17.1"
        stroke="#EA6542"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <g className={planeClass}>
        <g transform="translate(50.5 12.2) rotate(52) scale(0.95)">
          <path
            d="M0 -9C1.4 -9 2 -7.4 2 -5.5L2 -2.2L9.5 2.4L9.5 4.4L2 2L2 6.2L4.8 8.2L4.8 9.8L0 8.4L-4.8 9.8L-4.8 8.2L-2 6.2L-2 2L-9.5 4.4L-9.5 2.4L-2 -2.2L-2 -5.5C-2 -7.4 -1.4 -9 0 -9Z"
            fill="#EA6542"
          />
        </g>
      </g>
    </svg>
  );
}

export function HeroBackdropSvg() {
  return (
    <svg
      viewBox="0 0 1440 360"
      preserveAspectRatio="none"
      className="tb-hero-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="heroSky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#11382B" />
          <stop offset="65%" stopColor="#174334" />
          <stop offset="100%" stopColor="#5E2D20" />
        </linearGradient>
      </defs>
      <rect width="1440" height="360" fill="url(#heroSky)" />
      <path
        d="M-40 90 Q320 20 680 110 T1480 60"
        fill="none"
        stroke="#F6F2EB"
        strokeOpacity="0.16"
        strokeWidth="1.8"
        className="hero-arc-flow"
      />
      <path
        d="M-40 145 Q380 80 760 165 T1480 120"
        fill="none"
        stroke="#F48361"
        strokeOpacity="0.22"
        strokeWidth="1.6"
        className="hero-arc-flow"
        style={{ animationDuration: "4.6s" }}
      />
      <circle cx="1180" cy="115" r="78" fill="#EA6542" className="sun-breathe" />
      <circle cx="1180" cy="115" r="46" fill="#F48361" opacity="0.34" />
      <circle cx="980" cy="145" r="3.5" fill="#F48361" opacity="0.65" />
      <circle cx="680" cy="172" r="3" fill="#F6F2EB" opacity="0.5" />
      <g className="sky-plane-drift" transform="translate(880, 120)">
        <path d="M26 2L0 12L9 16L10 25L15 20L22 25L26 2Z" fill="#F6F2EB" opacity="0.72" />
        <path d="M0 12L9 16L14 12L0 12Z" fill="#EA6542" opacity="0.9" />
      </g>
      <path
        d="M0 290 Q240 210 520 265 T1040 230 T1440 260 L1440 360 L0 360 Z"
        fill="#194B3A"
        opacity="0.45"
      />
      <path
        d="M0 320 Q360 260 760 305 T1440 285 L1440 360 L0 360 Z"
        fill="#0B1612"
        opacity="0.48"
      />
    </svg>
  );
}

export function DestinationBannerSvg({
  variant,
  className = "w-full h-full",
}: {
  variant: ArtworkVariant;
  className?: string;
}) {
  if (variant === "temple") {
    return (
      <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="gT-14273D" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#14273D" />
            <stop offset="100%" stopColor="#9B3D26" />
          </linearGradient>
        </defs>
        <rect width="400" height="180" fill="url(#gT-14273D)" />
        <circle cx="315" cy="52" r="28" fill="#F5B041" opacity="0.88" />
        <path d="M0 140 Q90 95 190 130 T400 115 L400 180 L0 180 Z" fill="#0E1B2A" opacity="0.45" />
        <path
          d="M140 135 L140 85 M200 135 L200 85 M125 90 Q170 78 215 90 M133 102 L207 102"
          stroke="#FBF8F3"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
          opacity="0.9"
        />
        <path d="M0 155 Q120 135 260 155 T400 148 L400 180 L0 180 Z" fill="#0B1622" opacity="0.65" />
      </svg>
    );
  }
  if (variant === "mountain") {
    return (
      <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="gM-14273D" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14273D" />
            <stop offset="100%" stopColor="#2B5876" />
          </linearGradient>
        </defs>
        <rect width="400" height="180" fill="url(#gM-14273D)" />
        <circle cx="85" cy="48" r="22" fill="#F3ECE1" opacity="0.85" />
        <polygon points="30,180 145,55 260,180" fill="#102133" opacity="0.6" />
        <polygon points="155,180 280,40 400,180" fill="#0B1826" opacity="0.78" />
        <polygon points="280,40 250,74 268,70 280,82 292,70 310,74" fill="#FBF8F3" opacity="0.85" />
      </svg>
    );
  }
  if (variant === "palace") {
    return (
      <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="gP-14273D" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#14273D" />
            <stop offset="100%" stopColor="#C97D24" />
          </linearGradient>
        </defs>
        <rect width="400" height="180" fill="url(#gP-14273D)" />
        <circle cx="290" cy="54" r="30" fill="#F5D08A" opacity="0.82" />
        <path
          d="M90 135 L90 95 Q115 65 140 95 L140 135 M140 135 L140 85 Q175 50 210 85 L210 135 M210 135 L210 95 Q235 65 260 95 L260 135"
          fill="#14273D"
          opacity="0.78"
        />
        <rect x="0" y="135" width="400" height="45" fill="#1F7A70" opacity="0.45" />
        <path d="M40 152 H160 M210 160 H340" stroke="#FBF8F3" strokeWidth="2" opacity="0.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="gC-14273D" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#14273D" />
          <stop offset="100%" stopColor="#1F7A70" />
        </linearGradient>
      </defs>
      <rect width="400" height="180" fill="url(#gC-14273D)" />
      <circle cx="305" cy="58" r="28" fill="#F5B041" opacity="0.9" />
      <path d="M0 120 Q100 105 200 122 T400 115 L400 180 L0 180 Z" fill="#1F7A70" opacity="0.55" />
      <path d="M0 144 Q120 130 240 146 T400 140 L400 180 L0 180 Z" fill="#14273D" opacity="0.72" />
      <path
        d="M72 145 Q78 100 94 76 M94 76 Q75 72 62 84 M94 76 Q112 72 124 85 M94 76 Q88 58 76 56"
        stroke="#0E1726"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function InteractiveRouteMap({
  dayNumber,
  destination,
  stops,
  selectedStopId,
  onSelectStop,
  currency,
}: {
  dayNumber: number;
  destination: string;
  stops: StopItem[];
  selectedStopId: string;
  onSelectStop: (id: string) => void;
  currency: CurrencyCode;
}) {
  const activeStop = stops.find((s) => s.id === selectedStopId) ?? stops[0];

  return (
    <div className="card-tactile rounded-3xl overflow-hidden tb-map-card">
      <div className="tb-map-header">
        <span className="font-bold text-sm text-primary">
          Day {dayNumber} Interactive Route Map
        </span>
        <span className="text-xs font-mono-num text-muted">
          {stops.length} {stops.length === 1 ? "stop" : "stops"} · {destination}
        </span>
      </div>

      <div className="tb-map-canvas">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="tb-map-svg" aria-hidden="true">
          <rect width="100" height="100" fill="var(--map-land)" />
          {/* Grid lines */}
          {[12, 24, 36, 48, 60, 72, 84].map((pos) => (
            <g key={pos}>
              <line x1={pos} y1="0" x2={pos} y2="100" stroke="var(--map-grid)" strokeWidth="0.35" />
              <line x1="0" y1={pos} x2="100" y2={pos} stroke="var(--map-grid)" strokeWidth="0.35" />
            </g>
          ))}
          {/* Water strip along left edge */}
          <path d="M0 0 L15 0 Q19 35 16 65 T15 100 L0 100 Z" fill="var(--map-water)" />
          <path
            d="M15 0 Q19 35 16 65 T15 100"
            fill="none"
            stroke="var(--accent-teal)"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          {/* Arterial roads */}
          <path d="M24 38 Q56 48 86 35" fill="none" stroke="var(--map-road)" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M48 14 Q45 55 40 90" fill="none" stroke="var(--map-road)" strokeWidth="1.1" strokeLinecap="round" />

          {/* Animated dashed route connecting stops */}
          {stops.length > 1 && (
            <path
              d={stops
                .map((s, idx) => `${idx === 0 ? "M" : "L"} ${s.x} ${s.y}`)
                .join(" ")}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="route-dash"
            />
          )}
        </svg>

        {/* Travel-time midpoint badges */}
        {stops.map((stop, idx) => {
          if (idx === stops.length - 1) return null;
          const next = stops[idx + 1];
          const midX = (stop.x + next.x) / 2;
          const midY = (stop.y + next.y) / 2;
          const mins = stop.travelMinutesToNext;
          if (!mins) return null;
          return (
            <span
              key={`time-${stop.id}`}
              className="tb-map-time-pill font-mono-num"
              style={{ left: `${midX}%`, top: `${midY}%` }}
            >
              {mins}m
            </span>
          );
        })}

        {/* Numbered stop pins */}
        {stops.map((stop, idx) => {
          const isActive = activeStop?.id === stop.id;
          return (
            <button
              key={stop.id}
              type="button"
              onClick={() => onSelectStop(stop.id)}
              className={`tb-map-pin font-mono-num ${isActive ? "is-active pin-active" : ""}`}
              style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
              aria-label={`Select stop ${idx + 1}: ${stop.title}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {activeStop && (
        <div className="tb-map-footer">
          <div className="min-w-0">
            <div className="text-xs font-mono-num text-muted">
              {activeStop.time} · {activeStop.neighborhood}
            </div>
            <div className="font-bold text-sm text-primary truncate">{activeStop.title}</div>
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

/* Crisp 24x24 Lucide-style icons matching sample */
export function SunIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

export function MoonIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export function SparkleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z" />
    </svg>
  );
}

export function PinIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export function PlaneIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
    </svg>
  );
}

export function StayIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 4v16" />
      <path d="M2 8h18a2 2 0 0 1 2 2v10" />
      <path d="M2 17h20" />
      <path d="M6 8v9" />
    </svg>
  );
}

export function UsersIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function ReceiptIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
      <path d="M12 17.5v-11" />
    </svg>
  );
}

export function CheckIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function TrashIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  );
}

export function SearchIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

export function CloseIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function FeedbackIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <path d="M8 9h8" />
      <path d="M8 13h5" />
    </svg>
  );
}

export function IssueBugIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

export function CompassIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

export function MapIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
      <line x1="9" x2="9" y1="3" y2="18" />
      <line x1="15" x2="15" y1="6" y2="21" />
    </svg>
  );
}

export function BriefcaseIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="14" x="2" y="7" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}

export function UserIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function ShieldIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    </svg>
  );
}

export function EditIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </svg>
  );
}

export function MailIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

export function PhoneIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

export function GlobeIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  );
}

export function ChevronRightIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function LogOutIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" x2="9" y1="12" y2="12" />
    </svg>
  );
}

export function LogInIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" x2="3" y1="12" y2="12" />
    </svg>
  );
}

export function UserPlusIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" x2="19" y1="8" y2="14" />
      <line x1="22" x2="16" y1="11" y2="11" />
    </svg>
  );
}

export function CopyIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

export function BedAnchorIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 4v16" />
      <path d="M2 8h18a2 2 0 0 1 2 2v10" />
      <path d="M2 17h20" />
      <path d="M6 8v9" />
    </svg>
  );
}

export function CarIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
      <circle cx="7" cy="17" r="2" />
      <path d="M9 17h6" />
      <circle cx="17" cy="17" r="2" />
    </svg>
  );
}

export function WalkIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="13" cy="4.5" r="1.5" />
      <path d="m7 21 3-4 2-4-3-2 2-3.5 3.5 2 2.5 2.5" />
      <path d="m13 13 3.5 3.5V21" />
    </svg>
  );
}

export function NavArrowIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="3 11 22 2 13 21 11 13 3 11" />
    </svg>
  );
}

export function RouteCompassIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="19" r="3" />
      <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
      <circle cx="18" cy="5" r="3" />
    </svg>
  );
}

export function ExternalLinkIcon({ className = "w-3 h-3" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" x2="21" y1="14" y2="3" />
    </svg>
  );
}
