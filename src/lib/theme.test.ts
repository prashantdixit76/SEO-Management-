import { afterEach, describe, expect, it, vi } from "vitest";
import { applyDocumentTheme, getCachedTheme, resolveTheme, setCachedTheme } from "./theme";

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
  vi.restoreAllMocks();
});

describe("Theme preferences", () => {
  it("resolves light, dark and system preferences accurately", () => {
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");

    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    expect(resolveTheme("system")).toBe("dark");

    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));
    expect(resolveTheme("system")).toBe("light");
  });

  it("applies dark class to documentElement based on preference", () => {
    applyDocumentTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    applyDocumentTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    applyDocumentTheme("system");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("defaults cached theme to system and persists separate crm/owner UI hints", () => {
    expect(getCachedTheme("crm")).toBe("system");
    expect(getCachedTheme("owner")).toBe("system");

    setCachedTheme("crm", "dark");
    setCachedTheme("owner", "light");

    expect(getCachedTheme("crm")).toBe("dark");
    expect(getCachedTheme("owner")).toBe("light");
  });
});
