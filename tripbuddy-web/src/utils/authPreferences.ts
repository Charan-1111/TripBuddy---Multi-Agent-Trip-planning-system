import type {
  AccountProfileExtras,
  CurrencyCode,
  TravelStyle,
} from "../components/studio/types";
import { ACCOUNT_HOME_CITIES, getCurrencyConfig } from "../components/studio/data";

export type AuthPace = "Relaxed" | "Balanced" | "Packed";
export type AuthBudgetStyle = "Budget" | "Balanced" | "Luxury";
export type AuthPreviewDest = "manali" | "goa" | "kyoto";

export const RESERVED_USER_IDS = new Set([
  "admin",
  "administrator",
  "root",
  "support",
  "vihaarii",
  "tripbuddy",
  "api",
  "help",
  "staff",
  "system",
  "moderator",
  "guest",
]);

export const SIGNUP_INTEREST_OPTIONS = [
  "Beaches",
  "Mountains",
  "Local Food",
  "Sightseeing",
  "Boutique Stays",
  "Nature",
  "Shopping",
  "Nightlife",
  "Road Trips",
] as const;

export const SIGNUP_PACE_OPTIONS: readonly AuthPace[] = [
  "Relaxed",
  "Balanced",
  "Packed",
];

export const SIGNUP_BUDGET_STYLES: readonly AuthBudgetStyle[] = [
  "Budget",
  "Balanced",
  "Luxury",
];

export const BUDGET_BY_STYLE: Record<AuthBudgetStyle, number> = {
  Budget: 25000,
  Balanced: 45000,
  Luxury: 120000,
};

export interface AuthDestPreviewConfig {
  id: AuthPreviewDest;
  label: string;
  airportCode: string;
  dayMeta: string;
  routeMeta: string;
  routePathLabel: string;
  stops: Array<{ x: number; y: number; badge: string; isHotel?: boolean }>;
}

export const AUTH_DEST_PREVIEWS: Record<AuthPreviewDest, AuthDestPreviewConfig> = {
  manali: {
    id: "manali",
    label: "Manali",
    airportCode: "KUU",
    dayMeta: "Day 2 · 3 stops",
    routeMeta: "Road 4.8 km · 16 min",
    routePathLabel: "Simsa Village → Mall Road → Old Manali",
    stops: [
      { x: 58, y: 102, badge: "H", isHotel: true },
      { x: 146, y: 68, badge: "2" },
      { x: 222, y: 34, badge: "3" },
    ],
  },
  goa: {
    id: "goa",
    label: "Goa",
    airportCode: "GOX",
    dayMeta: "Day 1 · 3 stops",
    routeMeta: "Coast 42 km · 1h 20m",
    routePathLabel: "Chapora → Anjuna → Agonda Cove",
    stops: [
      { x: 48, y: 34, badge: "1" },
      { x: 128, y: 64, badge: "H", isHotel: true },
      { x: 228, y: 104, badge: "3" },
    ],
  },
  kyoto: {
    id: "kyoto",
    label: "Kyoto",
    airportCode: "KIX",
    dayMeta: "Day 3 · 3 stops",
    routeMeta: "JR 14.2 km · 38 min",
    routePathLabel: "Arashiyama → Kiyomizu → Fushimi",
    stops: [
      { x: 52, y: 40, badge: "1" },
      { x: 162, y: 54, badge: "H", isHotel: true },
      { x: 214, y: 102, badge: "3" },
    ],
  },
};

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function checkUserIdOptional(
  raw: string,
  takenIds: string[] = [],
): { valid: boolean; normalized: string; message?: string } {
  const trimmed = raw.trim().replace(/^@+/, "").toLowerCase();
  if (!trimmed) {
    return { valid: true, normalized: "" };
  }
  if (trimmed.length < 3 || trimmed.length > 24) {
    return {
      valid: false,
      normalized: trimmed,
      message: "User ID must be 3–24 characters.",
    };
  }
  if (!/^[a-z0-9][a-z0-9._]*$/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      message: "Use letters, numbers, dots, or underscores.",
    };
  }
  if (RESERVED_USER_IDS.has(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      message: `@${trimmed} is reserved.`,
    };
  }
  const takenSet = new Set(takenIds.map((t) => t.replace(/^@+/, "").toLowerCase()));
  if (takenSet.has(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      message: `@${trimmed} is already taken.`,
    };
  }
  return { valid: true, normalized: trimmed };
}

export function checkMobileOptional(
  raw: string,
): { valid: boolean; normalized: string; message?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: "" };
  }
  const compact = trimmed.replace(/[\s\-()]/g, "");
  const digits = compact.replace(/^\+/, "");
  if (!/^\d{7,15}$/.test(digits)) {
    return {
      valid: false,
      normalized: compact,
      message: "Enter 7–15 digits (optional country code).",
    };
  }
  return { valid: true, normalized: compact };
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  rules: {
    length8: boolean;
    upper: boolean;
    number: boolean;
    symbol: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const rules = {
    length8: password.length >= 8,
    upper: /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
  const passedCount = Object.values(rules).filter(Boolean).length;
  const score = Math.min(4, passedCount) as 0 | 1 | 2 | 3 | 4;
  const labels = ["Enter password", "Weak", "Fair", "Good", "Strong"];
  return {
    score,
    label: labels[score],
    rules,
  };
}

export function formatCompactBudget(
  amountInr: number,
  currency: CurrencyCode,
): string {
  const cfg = getCurrencyConfig(currency);
  const converted = Math.round(amountInr / cfg.inrPerUnit);
  const prefix = cfg.spaceAfterSymbol ? `${cfg.symbol} ` : cfg.symbol;

  if (currency === "INR") {
    if (converted >= 100000) {
      const lakhs = converted / 100000;
      const text = Number.isInteger(lakhs) ? String(lakhs) : lakhs.toFixed(1).replace(/\.0$/, "");
      return `~${prefix}${text}L`;
    }
    if (converted >= 1000) {
      return `~${prefix}${Math.round(converted / 1000)}k`;
    }
    return `~${prefix}${converted}`;
  }

  if (converted >= 1000000) {
    return `~${prefix}${(converted / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (converted >= 10000) {
    return `~${prefix}${Math.round(converted / 1000)}k`;
  }
  return `~${prefix}${converted.toLocaleString(cfg.locale)}`;
}

export function deriveHandleFromEmailOrId(email: string, userId?: string): string {
  const cleanId = (userId ?? "").trim().replace(/^@+/, "");
  if (cleanId) return `@${cleanId}`;
  const slug = email
    .trim()
    .split("@")[0]
    ?.toLowerCase()
    .replace(/[^a-z0-9._]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
  return `@${slug || "explorer"}`;
}

export function sanitizeAccountExtras<T extends object>(
  input: T,
): Omit<T, "password"> {
  const copy = { ...input } as T & { password?: unknown };
  delete copy.password;
  return copy;
}

export function syncPreferencesToBuilderPatch(
  extras: Pick<AccountProfileExtras, "budgetStyle" | "homeCity" | "travelStyle">,
  currency: CurrencyCode,
): {
  origin?: string;
  budget: string;
  currency: CurrencyCode;
  travelStyle: TravelStyle;
} {
  const budgetStyle: AuthBudgetStyle = extras.budgetStyle ?? "Balanced";
  const cfg = getCurrencyConfig(currency);
  const targetInr = BUDGET_BY_STYLE[budgetStyle];
  const convertedBudget = String(Math.round(targetInr / cfg.inrPerUnit));

  const cityObj = ACCOUNT_HOME_CITIES.find((c) => c.code === extras.homeCity);
  const originCity = cityObj ? cityObj.label.replace(/\s*\([^)]*\)$/, "") : undefined;

  const mappedStyle: TravelStyle =
    budgetStyle === "Budget"
      ? "BUDGET"
      : budgetStyle === "Luxury"
        ? "LUXURY"
        : "STANDARD";

  return {
    ...(originCity ? { origin: originCity } : {}),
    budget: convertedBudget,
    currency,
    travelStyle: mappedStyle,
  };
}
