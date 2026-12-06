export type ThemePreference = "light" | "dark" | "system";

export const themeOptions: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System Default" },
];

const THEME_CACHE_KEYS = {
  crm: "nwp-crm-theme",
  owner: "nwp-owner-theme",
} as const;

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function resolveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference === "light" || preference === "dark") return preference;
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

export function applyDocumentTheme(preference: ThemePreference) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", resolveTheme(preference) === "dark");
}

export function subscribeSystemTheme(preference: ThemePreference, onChange: () => void) {
  if (
    preference !== "system" ||
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = () => onChange();
  media.addEventListener("change", handler);
  return () => media.removeEventListener("change", handler);
}

export function getCachedTheme(surface: "crm" | "owner"): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(THEME_CACHE_KEYS[surface]);
    return isThemePreference(raw) ? raw : "system";
  } catch {
    return "system";
  }
}

export function setCachedTheme(surface: "crm" | "owner", preference: ThemePreference) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_CACHE_KEYS[surface], preference);
  } catch {
    /* ignore storage errors */
  }
}
